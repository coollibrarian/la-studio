import { dialog, ipcMain } from 'electron'
import { existsSync, readdirSync, renameSync, statSync } from 'fs'
import { basename, dirname, extname, join } from 'path'
import type {
  IpcResponse,
  RenameExecutionResult,
  RenamePair,
  RenamePresetRecord,
  RenamerFileEntry
} from '../../shared/types'
import { getDatabase, persistDatabase } from '../db/database'

const INVALID_WIN_FILENAME = /[<>:"/\\|?*]/

function buildFileEntry(fullPath: string): RenamerFileEntry | null {
  try {
    const stat = statSync(fullPath)
    if (!stat.isFile()) return null
    const originalName = basename(fullPath)
    const extension = extname(originalName)
    const baseName = extension ? originalName.slice(0, -extension.length) : originalName
    return {
      fullPath,
      directory: dirname(fullPath),
      originalName,
      baseName,
      extension,
      sizeBytes: stat.size
    }
  } catch {
    return null
  }
}

export function registerRenamerIpc(): void {
  ipcMain.handle('renamer:pick-files', async (): Promise<IpcResponse<RenamerFileEntry[]>> => {
    try {
      const result = await dialog.showOpenDialog({
        title: 'Pilih File untuk Diubah Namanya',
        properties: ['openFile', 'multiSelections']
      })

      if (result.canceled || result.filePaths.length === 0) {
        return { success: false, data: null, message: 'Pemilihan file dibatalkan.' }
      }

      const entries = result.filePaths
        .map(buildFileEntry)
        .filter((entry): entry is RenamerFileEntry => entry !== null)
        .sort((a, b) => a.originalName.localeCompare(b.originalName, 'id', { numeric: true }))

      return {
        success: true,
        data: entries,
        message: `${entries.length} file dipilih.`
      }
    } catch (error) {
      return {
        success: false,
        data: null,
        message: error instanceof Error ? error.message : 'Gagal memilih file.'
      }
    }
  })

  ipcMain.handle('renamer:pick-folder', async (): Promise<IpcResponse<RenamerFileEntry[]>> => {
    try {
      const result = await dialog.showOpenDialog({
        title: 'Pilih Folder Berisi File',
        properties: ['openDirectory']
      })

      if (result.canceled || result.filePaths.length === 0) {
        return { success: false, data: null, message: 'Pemilihan folder dibatalkan.' }
      }

      const folderPath = result.filePaths[0]
      const names = readdirSync(folderPath)
      const entries = names
        .filter((name) => !name.startsWith('.'))
        .map((name) => buildFileEntry(join(folderPath, name)))
        .filter((entry): entry is RenamerFileEntry => entry !== null)
        .sort((a, b) => a.originalName.localeCompare(b.originalName, 'id', { numeric: true }))

      if (entries.length === 0) {
        return {
          success: false,
          data: null,
          message: 'Tidak ditemukan file di dalam folder tersebut.'
        }
      }

      return {
        success: true,
        data: entries,
        message: `${entries.length} file dimuat dari folder.`
      }
    } catch (error) {
      return {
        success: false,
        data: null,
        message: error instanceof Error ? error.message : 'Gagal membaca isi folder.'
      }
    }
  })

  ipcMain.handle(
    'renamer:execute',
    async (_event, pairs: RenamePair[]): Promise<IpcResponse<RenameExecutionResult>> => {
      try {
        const actionable = pairs.filter((p) => p.oldPath !== p.newPath)
        if (actionable.length === 0) {
          return {
            success: false,
            data: null,
            message: 'Tidak ada perubahan nama file untuk diterapkan.'
          }
        }

        const oldSet = new Set(actionable.map((p) => p.oldPath.toLowerCase()))
        const newSet = new Set<string>()

        for (const pair of actionable) {
          if (!existsSync(pair.oldPath)) {
            return {
              success: false,
              data: null,
              message: `File sumber tidak ditemukan: ${basename(pair.oldPath)}`
            }
          }

          const targetName = basename(pair.newPath)
          if (!targetName.trim() || INVALID_WIN_FILENAME.test(targetName)) {
            return {
              success: false,
              data: null,
              message: `Nama file baru tidak valid: "${targetName}"`
            }
          }

          const lowerNew = pair.newPath.toLowerCase()
          if (newSet.has(lowerNew)) {
            return {
              success: false,
              data: null,
              message: `Terdeteksi nama file tujuan duplikat: "${targetName}"`
            }
          }
          newSet.add(lowerNew)

          // Never overwrite an unrelated existing file outside the current batch
          if (existsSync(pair.newPath) && !oldSet.has(lowerNew)) {
            return {
              success: false,
              data: null,
              message: `File tujuan sudah ada di folder: "${targetName}"`
            }
          }
        }

        // Two-phase safe rename via temporary names with automatic rollback on failure
        const stamp = Date.now()
        const tempSteps: Array<{ tempPath: string; finalPath: string; originalPath: string }> = []
        const completedSteps: Array<{ originalPath: string; finalPath: string }> = []

        try {
          for (let i = 0; i < actionable.length; i += 1) {
            const item = actionable[i]
            const tempPath = join(
              dirname(item.oldPath),
              `__lastudio_tmp_${stamp}_${i}${extname(item.oldPath)}`
            )
            renameSync(item.oldPath, tempPath)
            tempSteps.push({ tempPath, finalPath: item.newPath, originalPath: item.oldPath })
          }

          for (const step of tempSteps) {
            renameSync(step.tempPath, step.finalPath)
            completedSteps.push({ originalPath: step.originalPath, finalPath: step.finalPath })
          }
        } catch (renameError) {
          // Best-effort rollback so no files are left stuck with temporary names
          for (let i = completedSteps.length - 1; i >= 0; i -= 1) {
            const done = completedSteps[i]
            try {
              if (existsSync(done.finalPath)) {
                renameSync(done.finalPath, done.originalPath)
              }
            } catch {
              // continue rolling back remaining files
            }
          }
          for (let i = tempSteps.length - 1; i >= 0; i -= 1) {
            const tmp = tempSteps[i]
            try {
              if (existsSync(tmp.tempPath)) {
                renameSync(tmp.tempPath, tmp.originalPath)
              }
            } catch {
              // continue rolling back remaining files
            }
          }
          throw renameError
        }

        const renamedPairs: RenamePair[] = completedSteps.map((s) => ({
          oldPath: s.originalPath,
          newPath: s.finalPath
        }))

        return {
          success: true,
          data: { renamedPairs, count: renamedPairs.length },
          message: `Berhasil mengubah nama ${renamedPairs.length} file.`
        }
      } catch (error) {
        return {
          success: false,
          data: null,
          message:
            error instanceof Error
              ? `Gagal mengubah nama file: ${error.message}`
              : 'Gagal mengubah nama file.'
        }
      }
    }
  )

  ipcMain.handle(
    'renamer:presets:list',
    async (): Promise<IpcResponse<RenamePresetRecord[]>> => {
      try {
        const db = getDatabase()
        const presets: RenamePresetRecord[] = []
        const stmt = db.prepare('SELECT * FROM rename_presets ORDER BY id DESC')
        try {
          while (stmt.step()) {
            const row = stmt.getAsObject()
            presets.push({
              id: Number(row.id ?? 0),
              label: String(row.label ?? ''),
              pattern: String(row.pattern ?? ''),
              customCode: String(row.custom_code ?? ''),
              createdAt: String(row.created_at ?? ''),
              updatedAt: String(row.updated_at ?? '')
            })
          }
        } finally {
          stmt.free()
        }
        return { success: true, data: presets, message: 'Preset pola rename dimuat.' }
      } catch (error) {
        return {
          success: false,
          data: null,
          message: error instanceof Error ? error.message : 'Gagal memuat preset pola rename.'
        }
      }
    }
  )

  ipcMain.handle(
    'renamer:presets:upsert',
    async (
      _event,
      payload: { label: string; pattern: string; customCode: string }
    ): Promise<IpcResponse<RenamePresetRecord>> => {
      try {
        const label = payload.label.trim()
        const pattern = payload.pattern.trim()
        const customCode = payload.customCode.trim()
        if (!label || !pattern) {
          return { success: false, data: null, message: 'Nama preset dan pola wajib diisi.' }
        }

        const db = getDatabase()
        db.run(
          `INSERT INTO rename_presets (label, pattern, custom_code, created_at, updated_at)
           VALUES (?, ?, ?, datetime('now'), datetime('now'))
           ON CONFLICT(label) DO UPDATE SET
             pattern = excluded.pattern,
             custom_code = excluded.custom_code,
             updated_at = datetime('now')`,
          [label, pattern, customCode]
        )
        persistDatabase()

        const stmt = db.prepare('SELECT * FROM rename_presets WHERE label = ?')
        stmt.bind([label])
        try {
          if (stmt.step()) {
            const row = stmt.getAsObject()
            return {
              success: true,
              data: {
                id: Number(row.id ?? 0),
                label: String(row.label ?? ''),
                pattern: String(row.pattern ?? ''),
                customCode: String(row.custom_code ?? ''),
                createdAt: String(row.created_at ?? ''),
                updatedAt: String(row.updated_at ?? '')
              },
              message: `Preset "${label}" berhasil disimpan ke database.`
            }
          }
          throw new Error('Gagal membaca preset yang disimpan.')
        } finally {
          stmt.free()
        }
      } catch (error) {
        return {
          success: false,
          data: null,
          message: error instanceof Error ? error.message : 'Gagal menyimpan preset pola rename.'
        }
      }
    }
  )

  ipcMain.handle(
    'renamer:presets:delete',
    async (_event, id: number): Promise<IpcResponse<null>> => {
      try {
        const db = getDatabase()
        db.run('DELETE FROM rename_presets WHERE id = ?', [id])
        persistDatabase()
        return { success: true, data: null, message: 'Preset pola rename dihapus.' }
      } catch (error) {
        return {
          success: false,
          data: null,
          message: error instanceof Error ? error.message : 'Gagal menghapus preset pola rename.'
        }
      }
    }
  )
}

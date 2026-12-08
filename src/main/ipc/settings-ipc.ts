import { dialog, ipcMain } from 'electron'
import { readFileSync } from 'fs'
import { basename } from 'path'
import {
  createNewWorkspace,
  deleteWorkspaceById,
  exportDatabaseBackup,
  getAppSettings,
  getDatabaseInfo,
  getWorkspacesState,
  inspectBackupDatabase,
  restoreDatabaseFromFile,
  saveAppSettings,
  switchWorkspaceById
} from '../db/database'
import { parseCsvText } from '../utils/csv-parser'
import type {
  AppSettings,
  DatabaseBackupResult,
  DatabaseInfo,
  DatabaseRestorePreview,
  DatabaseRestoreResult,
  IpcResponse,
  ParsedCsvFile,
  WorkspacesState
} from '../../shared/types'

export function registerSettingsIpc(): void {
  ipcMain.handle('settings:get', async (): Promise<IpcResponse<AppSettings>> => {
    try {
      const settings = getAppSettings()
      return { success: true, data: settings, message: 'Pengaturan berhasil dimuat.' }
    } catch (error) {
      return {
        success: false,
        data: null,
        message: error instanceof Error ? error.message : 'Gagal memuat pengaturan.'
      }
    }
  })

  ipcMain.handle(
    'settings:update',
    async (_event, partial: Partial<AppSettings>): Promise<IpcResponse<AppSettings>> => {
      try {
        const updated = saveAppSettings(partial)
        return { success: true, data: updated, message: 'Pengaturan berhasil disimpan.' }
      } catch (error) {
        return {
          success: false,
          data: null,
          message: error instanceof Error ? error.message : 'Gagal menyimpan pengaturan.'
        }
      }
    }
  )

  ipcMain.handle('system:db-info', async (): Promise<IpcResponse<DatabaseInfo>> => {
    try {
      const info = getDatabaseInfo()
      return { success: true, data: info, message: 'Info database berhasil dimuat.' }
    } catch (error) {
      return {
        success: false,
        data: null,
        message: error instanceof Error ? error.message : 'Gagal membaca info database.'
      }
    }
  })

  ipcMain.handle('system:db-backup', async (): Promise<IpcResponse<DatabaseBackupResult>> => {
    try {
      const dateStamp = new Date().toISOString().slice(0, 10)
      const saveResult = await dialog.showSaveDialog({
        title: 'Simpan Backup Database LA Studio',
        defaultPath: `la-studio-backup-${dateStamp}.sqlite`,
        filters: [{ name: 'SQLite Database', extensions: ['sqlite', 'db'] }]
      })

      if (saveResult.canceled || !saveResult.filePath) {
        return { success: false, data: null, message: 'Backup dibatalkan.' }
      }

      const result = exportDatabaseBackup(saveResult.filePath)
      return {
        success: true,
        data: result,
        message: `Backup database berhasil disimpan (${result.booksCount} buku, ${result.archivesCount} arsip).`
      }
    } catch (error) {
      return {
        success: false,
        data: null,
        message: error instanceof Error ? error.message : 'Gagal membuat backup database.'
      }
    }
  })

  ipcMain.handle(
    'system:db-pick-restore',
    async (): Promise<IpcResponse<DatabaseRestorePreview>> => {
      try {
        const openResult = await dialog.showOpenDialog({
          title: 'Pilih File Backup Database (.sqlite)',
          properties: ['openFile'],
          filters: [{ name: 'SQLite Database', extensions: ['sqlite', 'db', 'bak'] }]
        })

        if (openResult.canceled || openResult.filePaths.length === 0) {
          return { success: false, data: null, message: 'Pemilihan file dibatalkan.' }
        }

        const preview = inspectBackupDatabase(openResult.filePaths[0])
        return {
          success: true,
          data: preview,
          message: 'File backup valid dan siap dipulihkan.'
        }
      } catch (error) {
        return {
          success: false,
          data: null,
          message: error instanceof Error ? error.message : 'Gagal memvalidasi file backup.'
        }
      }
    }
  )

  ipcMain.handle(
    'system:db-restore',
    async (_event, filePath: string): Promise<IpcResponse<DatabaseRestoreResult>> => {
      try {
        const result = restoreDatabaseFromFile(filePath)
        return {
          success: true,
          data: result,
          message: `Database berhasil dipulihkan (${result.booksCount} buku, ${result.archivesCount} arsip).`
        }
      } catch (error) {
        return {
          success: false,
          data: null,
          message: error instanceof Error ? error.message : 'Gagal memulihkan database.'
        }
      }
    }
  )

  ipcMain.handle('system:pick-csv', async (): Promise<IpcResponse<ParsedCsvFile>> => {
    try {
      const openResult = await dialog.showOpenDialog({
        title: 'Pilih File CSV untuk Diimpor',
        properties: ['openFile'],
        filters: [
          { name: 'CSV File', extensions: ['csv'] },
          { name: 'Text / CSV', extensions: ['csv', 'txt'] }
        ]
      })

      if (openResult.canceled || openResult.filePaths.length === 0) {
        return { success: false, data: null, message: 'Pemilihan file dibatalkan.' }
      }

      const filePath = openResult.filePaths[0]
      const rawText = readFileSync(filePath, 'utf-8')
      const parsed = parseCsvText(rawText)

      if (parsed.headers.length === 0 || parsed.rows.length === 0) {
        return {
          success: false,
          data: null,
          message: 'File CSV kosong atau tidak memiliki baris data di bawah header.'
        }
      }

      return {
        success: true,
        data: {
          filePath,
          fileName: basename(filePath),
          delimiter: parsed.delimiter,
          headers: parsed.headers,
          rows: parsed.rows
        },
        message: `Berhasil membaca ${parsed.rows.length} baris dari ${basename(filePath)}.`
      }
    } catch (error) {
      return {
        success: false,
        data: null,
        message: error instanceof Error ? error.message : 'Gagal membaca file CSV.'
      }
    }
  })

  // ---- Multi-Workspace ----
  ipcMain.handle('workspaces:list', async (): Promise<IpcResponse<WorkspacesState>> => {
    try {
      return {
        success: true,
        data: getWorkspacesState(),
        message: 'Daftar workspace dimuat.'
      }
    } catch (error) {
      return {
        success: false,
        data: null,
        message: error instanceof Error ? error.message : 'Gagal memuat daftar workspace.'
      }
    }
  })

  ipcMain.handle(
    'workspaces:create',
    async (
      _event,
      payload: { name: string; description?: string }
    ): Promise<IpcResponse<WorkspacesState>> => {
      try {
        const next = createNewWorkspace(payload.name, payload.description ?? '')
        return {
          success: true,
          data: next,
          message: `Workspace "${payload.name.trim()}" berhasil dibuat dan diaktifkan.`
        }
      } catch (error) {
        return {
          success: false,
          data: null,
          message: error instanceof Error ? error.message : 'Gagal membuat workspace baru.'
        }
      }
    }
  )

  ipcMain.handle(
    'workspaces:switch',
    async (_event, workspaceId: string): Promise<IpcResponse<WorkspacesState>> => {
      try {
        const next = switchWorkspaceById(workspaceId)
        const active = next.workspaces.find((w) => w.id === next.activeWorkspaceId)
        return {
          success: true,
          data: next,
          message: `Berpindah ke workspace "${active?.name ?? workspaceId}".`
        }
      } catch (error) {
        return {
          success: false,
          data: null,
          message: error instanceof Error ? error.message : 'Gagal berpindah workspace.'
        }
      }
    }
  )

  ipcMain.handle(
    'workspaces:delete',
    async (_event, workspaceId: string): Promise<IpcResponse<WorkspacesState>> => {
      try {
        const next = deleteWorkspaceById(workspaceId)
        return {
          success: true,
          data: next,
          message: 'Workspace berhasil dihapus.'
        }
      } catch (error) {
        return {
          success: false,
          data: null,
          message: error instanceof Error ? error.message : 'Gagal menghapus workspace.'
        }
      }
    }
  )
}

import { dialog, ipcMain } from 'electron'
import { existsSync, readFileSync, statSync, unlinkSync, writeFileSync } from 'fs'
import { basename, join } from 'path'
import type {
  ArchiveInput,
  ArchiveRecord,
  AuditEntityType,
  AuditLogEntry,
  BookInput,
  BookRecord,
  DdcDictionaryInput,
  ExportResult,
  IpcResponse,
  JraDictionaryInput,
  RenamePresetRecord,
  SharedFolderSyncStatus,
  SyncConflictSample,
  SyncConflictStrategy,
  SyncMergePreview,
  SyncMergeResult,
  SyncPackageMeta
} from '../../shared/types'
import { listArchives } from '../db/archives-repo'
import { clearAuditLogs, listAuditLogs, recordAuditLog } from '../db/audit-repo'
import { listBooks } from '../db/books-repo'
import {
  getAppSettings,
  getDatabase,
  getWorkspacesState,
  persistDatabase
} from '../db/database'
import { listDdcDictionary, listJraDictionary } from '../db/dictionary-repo'

const SHARED_SYNC_FILE_NAME = 'la-studio-team.lastudio-sync'
const SHARED_LOCK_FILE_NAME = 'la-studio-sync.lock'
const LOCK_STALE_MS = 60_000

interface SyncPackagePayload {
  meta: SyncPackageMeta
  books: BookInput[]
  archives: ArchiveInput[]
  ddcDictionary: DdcDictionaryInput[]
  jraDictionary: JraDictionaryInput[]
  renamePresets: Array<{ label: string; pattern: string; customCode: string }>
}

function getSettingValue(key: string): string {
  const db = getDatabase()
  const stmt = db.prepare('SELECT value FROM app_settings WHERE key = ?')
  stmt.bind([key])
  try {
    if (stmt.step()) {
      return String(stmt.getAsObject().value ?? '')
    }
    return ''
  } finally {
    stmt.free()
  }
}

function setSettingValue(key: string, value: string): void {
  const db = getDatabase()
  db.run(
    `INSERT INTO app_settings (key, value, updated_at)
     VALUES (?, ?, datetime('now'))
     ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')`,
    [key, value]
  )
  persistDatabase()
}

function listRenamePresetsRaw(): Array<{ label: string; pattern: string; customCode: string }> {
  const db = getDatabase()
  const stmt = db.prepare('SELECT label, pattern, custom_code FROM rename_presets ORDER BY id ASC')
  const items: Array<{ label: string; pattern: string; customCode: string }> = []
  try {
    while (stmt.step()) {
      const r = stmt.getAsObject() as Partial<RenamePresetRecord> & { custom_code?: string }
      items.push({
        label: String(r.label ?? ''),
        pattern: String(r.pattern ?? ''),
        customCode: String(r.custom_code ?? '')
      })
    }
  } finally {
    stmt.free()
  }
  return items
}

function buildSyncPackage(): SyncPackagePayload {
  const settings = getAppSettings()
  const wsState = getWorkspacesState()
  const activeWs = wsState.workspaces.find((w) => w.id === wsState.activeWorkspaceId)

  const books: BookInput[] = listBooks().map((b) => ({
    isbn: b.isbn,
    title: b.title,
    author: b.author,
    publisher: b.publisher,
    publishYear: b.publishYear,
    ddcClass: b.ddcClass,
    callNumber: b.callNumber,
    barcode: b.barcode,
    copies: b.copies,
    notes: b.notes,
    customMetadata: b.customMetadata
  }))

  const archives: ArchiveInput[] = listArchives().map((a) => ({
    archiveCode: a.archiveCode,
    classificationCode: a.classificationCode,
    description: a.description,
    year: a.year,
    itemCount: a.itemCount,
    developmentLevel: a.developmentLevel,
    boxNumber: a.boxNumber,
    folderNumber: a.folderNumber,
    rackLocation: a.rackLocation,
    retentionActive: a.retentionActive,
    retentionInactive: a.retentionInactive,
    finalAction: a.finalAction,
    notes: a.notes
  }))

  const ddcDictionary: DdcDictionaryInput[] = listDdcDictionary().map((d) => ({
    code: d.code,
    label: d.label,
    examples: d.examples
  }))

  const jraDictionary: JraDictionaryInput[] = listJraDictionary().map((j) => ({
    classificationCode: j.classificationCode,
    seriesName: j.seriesName,
    retentionActive: j.retentionActive,
    retentionInactive: j.retentionInactive,
    finalAction: j.finalAction,
    notes: j.notes
  }))

  return {
    meta: {
      schemaVersion: 2,
      exportedAt: new Date().toISOString(),
      exportedBy: settings.profile.fullName.trim() || 'LA Studio User',
      institutionName: settings.institutionName || settings.profile.institutionName || '',
      workspaceName: activeWs?.name || 'Workspace Utama'
    },
    books,
    archives,
    ddcDictionary,
    jraDictionary,
    renamePresets: listRenamePresetsRaw()
  }
}

function parseSyncFile(filePath: string): SyncPackagePayload {
  const raw = readFileSync(filePath, 'utf-8')
  const parsed = JSON.parse(raw) as Partial<SyncPackagePayload>
  if (!parsed || !parsed.meta || !Array.isArray(parsed.books) || !Array.isArray(parsed.archives)) {
    throw new Error('Format file .lastudio-sync tidak valid atau rusak.')
  }
  return {
    meta: {
      schemaVersion: Number(parsed.meta.schemaVersion ?? 2),
      exportedAt: String(parsed.meta.exportedAt ?? ''),
      exportedBy: String(parsed.meta.exportedBy ?? 'Unknown'),
      institutionName: String(parsed.meta.institutionName ?? ''),
      workspaceName: String(parsed.meta.workspaceName ?? '')
    },
    books: parsed.books,
    archives: parsed.archives,
    ddcDictionary: Array.isArray(parsed.ddcDictionary) ? parsed.ddcDictionary : [],
    jraDictionary: Array.isArray(parsed.jraDictionary) ? parsed.jraDictionary : [],
    renamePresets: Array.isArray(parsed.renamePresets) ? parsed.renamePresets : []
  }
}

function normalizeBookKey(b: { isbn?: string; barcode?: string; title: string; author?: string }): string {
  const isbn = (b.isbn ?? '').replace(/[^0-9Xx]/g, '').toLowerCase()
  if (isbn.length >= 10) return `isbn:${isbn}`
  const barcode = (b.barcode ?? '').trim().toLowerCase()
  if (barcode) return `bc:${barcode}`
  return `ta:${b.title.trim().toLowerCase()}|${(b.author ?? '').trim().toLowerCase()}`
}

function normalizeArchiveKey(a: {
  archiveCode?: string
  classificationCode?: string
  description: string
  year: number
}): string {
  const code = (a.archiveCode ?? '').trim().toLowerCase()
  if (code) return `code:${code}`
  return `cdy:${(a.classificationCode ?? '').trim().toLowerCase()}|${a.description
    .trim()
    .toLowerCase()
    .slice(0, 80)}|${a.year}`
}

function inspectSyncMerge(filePath: string): SyncMergePreview {
  const pkg = parseSyncFile(filePath)
  const localBooks = listBooks()
  const localArchives = listArchives()
  const localDdcCodes = new Set(listDdcDictionary().map((d) => d.code.toUpperCase()))
  const localJraCodes = new Set(listJraDictionary().map((j) => j.classificationCode.toUpperCase()))
  const localPresetLabels = new Set(listRenamePresetsRaw().map((p) => p.label.toLowerCase()))

  const localBookMap = new Map<string, BookRecord>()
  for (const b of localBooks) localBookMap.set(normalizeBookKey(b), b)

  const localArchiveMap = new Map<string, ArchiveRecord>()
  for (const a of localArchives) localArchiveMap.set(normalizeArchiveKey(a), a)

  let newBooksCount = 0
  let conflictBooksCount = 0
  const sampleBookConflicts: SyncConflictSample[] = []

  for (const inc of pkg.books) {
    const key = normalizeBookKey(inc)
    const existing = localBookMap.get(key)
    if (existing) {
      conflictBooksCount += 1
      if (sampleBookConflicts.length < 5) {
        sampleBookConflicts.push({
          key,
          label: inc.title,
          localSummary: `${existing.callNumber || existing.ddcClass || '—'} • ${existing.copies} eks`,
          incomingSummary: `${inc.callNumber || inc.ddcClass || '—'} • ${inc.copies} eks`
        })
      }
    } else {
      newBooksCount += 1
    }
  }

  let newArchivesCount = 0
  let conflictArchivesCount = 0
  const sampleArchiveConflicts: SyncConflictSample[] = []

  for (const inc of pkg.archives) {
    const key = normalizeArchiveKey(inc)
    const existing = localArchiveMap.get(key)
    if (existing) {
      conflictArchivesCount += 1
      if (sampleArchiveConflicts.length < 5) {
        sampleArchiveConflicts.push({
          key,
          label: `${inc.archiveCode || inc.classificationCode || 'ARS'} — ${inc.description.slice(0, 60)}`,
          localSummary: `${existing.year} • Boks ${existing.boxNumber || '—'}`,
          incomingSummary: `${inc.year} • Boks ${inc.boxNumber || '—'}`
        })
      }
    } else {
      newArchivesCount += 1
    }
  }

  const newDdcCount = pkg.ddcDictionary.filter(
    (d) => !localDdcCodes.has(d.code.trim().toUpperCase())
  ).length
  const newJraCount = pkg.jraDictionary.filter(
    (j) => !localJraCodes.has(j.classificationCode.trim().toUpperCase())
  ).length
  const newPresetsCount = pkg.renamePresets.filter(
    (p) => !localPresetLabels.has(p.label.trim().toLowerCase())
  ).length

  return {
    filePath,
    fileName: basename(filePath),
    meta: pkg.meta,
    totalIncomingBooks: pkg.books.length,
    newBooksCount,
    conflictBooksCount,
    sampleBookConflicts,
    totalIncomingArchives: pkg.archives.length,
    newArchivesCount,
    conflictArchivesCount,
    sampleArchiveConflicts,
    newDdcCount,
    newJraCount,
    newPresetsCount
  }
}

function applySyncMerge(filePath: string, strategy: SyncConflictStrategy): SyncMergeResult {
  const pkg = parseSyncFile(filePath)
  const db = getDatabase()

  const localBookMap = new Map<string, BookRecord>()
  for (const b of listBooks()) localBookMap.set(normalizeBookKey(b), b)

  const localArchiveMap = new Map<string, ArchiveRecord>()
  for (const a of listArchives()) localArchiveMap.set(normalizeArchiveKey(a), a)

  let booksInserted = 0
  let booksUpdated = 0
  let booksSkipped = 0
  let archivesInserted = 0
  let archivesUpdated = 0
  let archivesSkipped = 0
  let ddcInserted = 0
  let jraInserted = 0
  let presetsInserted = 0

  db.run('BEGIN TRANSACTION')
  try {
    for (const b of pkg.books) {
      if (!b.title?.trim()) continue
      const key = normalizeBookKey(b)
      const existing = localBookMap.get(key)
      const metaJson = JSON.stringify(Array.isArray(b.customMetadata) ? b.customMetadata : [])

      if (existing && strategy === 'skip-existing') {
        booksSkipped += 1
        continue
      }
      if (existing && strategy === 'overwrite-existing') {
        db.run(
          `UPDATE books SET
            isbn = ?, title = ?, author = ?, publisher = ?, publish_year = ?,
            ddc_class = ?, call_number = ?, barcode = ?, copies = ?, notes = ?,
            custom_metadata = ?, updated_at = datetime('now')
           WHERE id = ?`,
          [
            b.isbn ?? '',
            b.title.trim(),
            b.author ?? '',
            b.publisher ?? '',
            b.publishYear ?? '',
            b.ddcClass ?? '',
            b.callNumber ?? '',
            b.barcode ?? '',
            Math.max(1, Number(b.copies) || 1),
            b.notes ?? '',
            metaJson,
            existing.id
          ]
        )
        booksUpdated += 1
        continue
      }

      db.run(
        `INSERT INTO books (
          isbn, title, author, publisher, publish_year, ddc_class, call_number,
          barcode, copies, notes, custom_metadata
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          b.isbn ?? '',
          b.title.trim(),
          b.author ?? '',
          b.publisher ?? '',
          b.publishYear ?? '',
          b.ddcClass ?? '',
          b.callNumber ?? '',
          b.barcode ?? '',
          Math.max(1, Number(b.copies) || 1),
          b.notes ?? '',
          metaJson
        ]
      )
      booksInserted += 1
    }

    for (const a of pkg.archives) {
      if (!a.description?.trim()) continue
      const key = normalizeArchiveKey(a)
      const existing = localArchiveMap.get(key)

      if (existing && strategy === 'skip-existing') {
        archivesSkipped += 1
        continue
      }
      if (existing && strategy === 'overwrite-existing') {
        db.run(
          `UPDATE archives SET
            archive_code = ?, classification_code = ?, description = ?, year = ?,
            item_count = ?, development_level = ?, box_number = ?, folder_number = ?,
            rack_location = ?, retention_active = ?, retention_inactive = ?,
            final_action = ?, notes = ?, updated_at = datetime('now')
           WHERE id = ?`,
          [
            a.archiveCode ?? '',
            a.classificationCode ?? '',
            a.description.trim(),
            Number(a.year) || new Date().getFullYear(),
            Math.max(1, Number(a.itemCount) || 1),
            a.developmentLevel ?? 'Asli',
            a.boxNumber ?? '',
            a.folderNumber ?? '',
            a.rackLocation ?? '',
            Math.max(0, Number(a.retentionActive) || 0),
            Math.max(0, Number(a.retentionInactive) || 0),
            a.finalAction ?? 'Musnah',
            a.notes ?? '',
            existing.id
          ]
        )
        archivesUpdated += 1
        continue
      }

      db.run(
        `INSERT INTO archives (
          archive_code, classification_code, description, year, item_count,
          development_level, box_number, folder_number, rack_location,
          retention_active, retention_inactive, final_action, notes
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          a.archiveCode ?? '',
          a.classificationCode ?? '',
          a.description.trim(),
          Number(a.year) || new Date().getFullYear(),
          Math.max(1, Number(a.itemCount) || 1),
          a.developmentLevel ?? 'Asli',
          a.boxNumber ?? '',
          a.folderNumber ?? '',
          a.rackLocation ?? '',
          Math.max(0, Number(a.retentionActive) || 0),
          Math.max(0, Number(a.retentionInactive) || 0),
          a.finalAction ?? 'Musnah',
          a.notes ?? ''
        ]
      )
      archivesInserted += 1
    }

    for (const d of pkg.ddcDictionary) {
      if (!d.code?.trim() || !d.label?.trim()) continue
      db.run(
        `INSERT OR IGNORE INTO ddc_dictionary (code, label, examples) VALUES (?, ?, ?)`,
        [d.code.trim(), d.label.trim(), d.examples ?? '']
      )
      if (db.getRowsModified() > 0) ddcInserted += 1
    }

    for (const j of pkg.jraDictionary) {
      if (!j.classificationCode?.trim() || !j.seriesName?.trim()) continue
      db.run(
        `INSERT OR IGNORE INTO jra_dictionary (
          classification_code, series_name, retention_active, retention_inactive, final_action, notes
        ) VALUES (?, ?, ?, ?, ?, ?)`,
        [
          j.classificationCode.trim(),
          j.seriesName.trim(),
          Math.max(0, Number(j.retentionActive) || 0),
          Math.max(0, Number(j.retentionInactive) || 0),
          j.finalAction ?? 'Musnah',
          j.notes ?? ''
        ]
      )
      if (db.getRowsModified() > 0) jraInserted += 1
    }

    for (const p of pkg.renamePresets) {
      if (!p.label?.trim() || !p.pattern?.trim()) continue
      db.run(
        `INSERT OR IGNORE INTO rename_presets (label, pattern, custom_code) VALUES (?, ?, ?)`,
        [p.label.trim(), p.pattern.trim(), p.customCode ?? '']
      )
      if (db.getRowsModified() > 0) presetsInserted += 1
    }

    db.run('COMMIT')
  } catch (err) {
    db.run('ROLLBACK')
    throw err
  }

  persistDatabase()

  return {
    booksInserted,
    booksUpdated,
    booksSkipped,
    archivesInserted,
    archivesUpdated,
    archivesSkipped,
    ddcInserted,
    jraInserted,
    presetsInserted
  }
}

function readSharedFolderStatus(): SharedFolderSyncStatus {
  const folderPath = getSettingValue('sharedSyncFolderPath')
  const lastSyncedAt = getSettingValue('lastSharedSyncAt')
  if (!folderPath) {
    return {
      folderPath: '',
      folderExists: false,
      syncFileExists: false,
      syncFileModifiedAt: '',
      lastSyncedAt,
      isLocked: false,
      lockOwner: ''
    }
  }

  const folderExists = existsSync(folderPath)
  const syncPath = join(folderPath, SHARED_SYNC_FILE_NAME)
  const lockPath = join(folderPath, SHARED_LOCK_FILE_NAME)
  const syncFileExists = folderExists && existsSync(syncPath)
  const syncFileModifiedAt = syncFileExists ? statSync(syncPath).mtime.toISOString() : ''

  let isLocked = false
  let lockOwner = ''
  if (folderExists && existsSync(lockPath)) {
    try {
      const lockStat = statSync(lockPath)
      if (Date.now() - lockStat.mtimeMs < LOCK_STALE_MS) {
        isLocked = true
        lockOwner = readFileSync(lockPath, 'utf-8').trim() || 'Another user'
      } else {
        unlinkSync(lockPath)
      }
    } catch {
      // ignore stale lock cleanup error
    }
  }

  return {
    folderPath,
    folderExists,
    syncFileExists,
    syncFileModifiedAt,
    lastSyncedAt,
    isLocked,
    lockOwner
  }
}

function escapeCsvCell(value: string | number): string {
  const str = String(value ?? '')
  if (/[",\r\n]/.test(str)) return `"${str.replace(/"/g, '""')}"`
  return str
}

export function registerTeamSyncIpc(): void {
  ipcMain.handle(
    'team-sync:export',
    async (): Promise<IpcResponse<{ filePath: string; booksCount: number; archivesCount: number }>> => {
      try {
        const pkg = buildSyncPackage()
        const dateStamp = new Date().toISOString().slice(0, 10)
        const saveRes = await dialog.showSaveDialog({
          title: 'Ekspor Paket Sinkronisasi Tim (.lastudio-sync)',
          defaultPath: `la-studio-team-${dateStamp}.lastudio-sync`,
          filters: [{ name: 'LA Studio Sync Package', extensions: ['lastudio-sync'] }]
        })
        if (saveRes.canceled || !saveRes.filePath) {
          return { success: false, data: null, message: 'Ekspor paket sinkronisasi dibatalkan.' }
        }

        writeFileSync(saveRes.filePath, JSON.stringify(pkg, null, 2), 'utf-8')
        recordAuditLog(
          'SYNC_EXPORT',
          'sync',
          `Exported ${pkg.books.length} books & ${pkg.archives.length} archives`,
          saveRes.filePath
        )

        return {
          success: true,
          data: {
            filePath: saveRes.filePath,
            booksCount: pkg.books.length,
            archivesCount: pkg.archives.length
          },
          message: `Paket sinkronisasi berhasil diekspor (${pkg.books.length} buku, ${pkg.archives.length} arsip).`
        }
      } catch (error) {
        return {
          success: false,
          data: null,
          message: error instanceof Error ? error.message : 'Gagal mengekspor paket sinkronisasi.'
        }
      }
    }
  )

  ipcMain.handle('team-sync:pick-preview', async (): Promise<IpcResponse<SyncMergePreview>> => {
    try {
      const openRes = await dialog.showOpenDialog({
        title: 'Pilih Paket Sinkronisasi Tim (.lastudio-sync)',
        properties: ['openFile'],
        filters: [{ name: 'LA Studio Sync Package', extensions: ['lastudio-sync', 'json'] }]
      })
      if (openRes.canceled || openRes.filePaths.length === 0) {
        return { success: false, data: null, message: 'Pemilihan file dibatalkan.' }
      }
      const preview = inspectSyncMerge(openRes.filePaths[0])
      return { success: true, data: preview, message: 'Pratinjau sinkronisasi siap.' }
    } catch (error) {
      return {
        success: false,
        data: null,
        message: error instanceof Error ? error.message : 'Gagal membaca paket sinkronisasi.'
      }
    }
  })

  ipcMain.handle(
    'team-sync:apply-merge',
    async (
      _event,
      payload: { filePath: string; strategy: SyncConflictStrategy }
    ): Promise<IpcResponse<SyncMergeResult>> => {
      try {
        const result = applySyncMerge(payload.filePath, payload.strategy)
        recordAuditLog(
          'SYNC_IMPORT',
          'sync',
          `Merged ${basename(payload.filePath)} (${payload.strategy})`,
          `Books: +${result.booksInserted} / ~${result.booksUpdated}; Archives: +${result.archivesInserted} / ~${result.archivesUpdated}`
        )
        return {
          success: true,
          data: result,
          message: `Sinkronisasi selesai: +${result.booksInserted} buku baru, ~${result.booksUpdated} buku diperbarui, +${result.archivesInserted} arsip baru, ~${result.archivesUpdated} arsip diperbarui.`
        }
      } catch (error) {
        return {
          success: false,
          data: null,
          message: error instanceof Error ? error.message : 'Gagal menggabungkan data sinkronisasi.'
        }
      }
    }
  )

  ipcMain.handle(
    'team-sync:shared-status',
    async (): Promise<IpcResponse<SharedFolderSyncStatus>> => {
      try {
        return { success: true, data: readSharedFolderStatus(), message: 'OK' }
      } catch (error) {
        return {
          success: false,
          data: null,
          message: error instanceof Error ? error.message : 'Gagal membaca status folder bersama.'
        }
      }
    }
  )

  ipcMain.handle(
    'team-sync:shared-pick-folder',
    async (): Promise<IpcResponse<SharedFolderSyncStatus>> => {
      try {
        const res = await dialog.showOpenDialog({
          title: 'Pilih Folder Bersama (LAN / NAS / Google Drive / OneDrive)',
          properties: ['openDirectory', 'createDirectory']
        })
        if (res.canceled || res.filePaths.length === 0) {
          return { success: false, data: null, message: 'Pemilihan folder dibatalkan.' }
        }
        setSettingValue('sharedSyncFolderPath', res.filePaths[0])
        recordAuditLog('SHARED_FOLDER_SET', 'sync', `Set shared folder: ${res.filePaths[0]}`)
        return {
          success: true,
          data: readSharedFolderStatus(),
          message: 'Folder bersama berhasil dihubungkan.'
        }
      } catch (error) {
        return {
          success: false,
          data: null,
          message: error instanceof Error ? error.message : 'Gagal memilih folder bersama.'
        }
      }
    }
  )

  ipcMain.handle('team-sync:shared-clear-folder', async (): Promise<IpcResponse<SharedFolderSyncStatus>> => {
    try {
      setSettingValue('sharedSyncFolderPath', '')
      return { success: true, data: readSharedFolderStatus(), message: 'Koneksi folder bersama dilepas.' }
    } catch (error) {
      return {
        success: false,
        data: null,
        message: error instanceof Error ? error.message : 'Gagal melepas folder bersama.'
      }
    }
  })

  ipcMain.handle(
    'team-sync:shared-push',
    async (): Promise<IpcResponse<SharedFolderSyncStatus>> => {
      const status = readSharedFolderStatus()
      if (!status.folderPath || !status.folderExists) {
        return { success: false, data: null, message: 'Folder bersama belum dipilih atau tidak dapat diakses.' }
      }
      if (status.isLocked) {
        return {
          success: false,
          data: null,
          message: `Folder sedang dipakai sinkronisasi oleh "${status.lockOwner}". Coba lagi beberapa detik lagi.`
        }
      }

      const lockPath = join(status.folderPath, SHARED_LOCK_FILE_NAME)
      const syncPath = join(status.folderPath, SHARED_SYNC_FILE_NAME)
      try {
        const settings = getAppSettings()
        const actor = settings.profile.fullName.trim() || 'LA Studio User'
        writeFileSync(lockPath, actor, 'utf-8')

        const pkg = buildSyncPackage()
        writeFileSync(syncPath, JSON.stringify(pkg, null, 2), 'utf-8')

        const nowIso = new Date().toISOString()
        setSettingValue('lastSharedSyncAt', nowIso)
        recordAuditLog(
          'SHARED_FOLDER_PUSH',
          'sync',
          `Pushed ${pkg.books.length} books & ${pkg.archives.length} archives to shared folder`,
          syncPath
        )

        return {
          success: true,
          data: readSharedFolderStatus(),
          message: `Data berhasil dikirim ke folder bersama (${pkg.books.length} buku, ${pkg.archives.length} arsip).`
        }
      } catch (error) {
        return {
          success: false,
          data: null,
          message: error instanceof Error ? error.message : 'Gagal mengirim data ke folder bersama.'
        }
      } finally {
        try {
          if (existsSync(lockPath)) unlinkSync(lockPath)
        } catch {
          // ignore
        }
      }
    }
  )

  ipcMain.handle(
    'team-sync:shared-pull-preview',
    async (): Promise<IpcResponse<SyncMergePreview>> => {
      try {
        const status = readSharedFolderStatus()
        if (!status.folderPath || !status.syncFileExists) {
          return {
            success: false,
            data: null,
            message: 'Belum ada file sinkronisasi di folder bersama. Jalankan Push terlebih dahulu dari salah satu perangkat.'
          }
        }
        const syncPath = join(status.folderPath, SHARED_SYNC_FILE_NAME)
        const preview = inspectSyncMerge(syncPath)
        return { success: true, data: preview, message: 'Pratinjau data dari folder bersama siap.' }
      } catch (error) {
        return {
          success: false,
          data: null,
          message: error instanceof Error ? error.message : 'Gagal membaca file dari folder bersama.'
        }
      }
    }
  )

  ipcMain.handle(
    'audit:list',
    async (
      _event,
      entityType?: AuditEntityType | 'all'
    ): Promise<IpcResponse<AuditLogEntry[]>> => {
      try {
        return { success: true, data: listAuditLogs(entityType ?? 'all', 250), message: 'OK' }
      } catch (error) {
        return {
          success: false,
          data: null,
          message: error instanceof Error ? error.message : 'Gagal memuat riwayat aktivitas.'
        }
      }
    }
  )

  ipcMain.handle('audit:clear', async (): Promise<IpcResponse<null>> => {
    try {
      clearAuditLogs()
      return { success: true, data: null, message: 'Riwayat aktivitas dibersihkan.' }
    } catch (error) {
      return {
        success: false,
        data: null,
        message: error instanceof Error ? error.message : 'Gagal membersihkan riwayat aktivitas.'
      }
    }
  })

  ipcMain.handle('audit:export-csv', async (): Promise<IpcResponse<ExportResult>> => {
    try {
      const logs = listAuditLogs('all', 500)
      if (logs.length === 0) {
        return { success: false, data: null, message: 'Belum ada riwayat aktivitas untuk diekspor.' }
      }
      const dateStamp = new Date().toISOString().slice(0, 10)
      const saveRes = await dialog.showSaveDialog({
        title: 'Ekspor Audit Log (CSV)',
        defaultPath: `la-studio-audit-log-${dateStamp}.csv`,
        filters: [{ name: 'CSV File', extensions: ['csv'] }]
      })
      if (saveRes.canceled || !saveRes.filePath) {
        return { success: false, data: null, message: 'Ekspor dibatalkan.' }
      }

      const headers = ['Waktu', 'Aksi', 'Kategori', 'Petugas', 'Ringkasan', 'Detail']
      const rows = logs.map((l) =>
        [l.createdAt, l.action, l.entityType, l.actorName, l.entitySummary, l.details]
          .map(escapeCsvCell)
          .join(',')
      )
      writeFileSync(saveRes.filePath, '\uFEFF' + [headers.join(','), ...rows].join('\r\n'), 'utf-8')
      return {
        success: true,
        data: { filePath: saveRes.filePath, rowCount: logs.length },
        message: `Berhasil mengekspor ${logs.length} baris Audit Log.`
      }
    } catch (error) {
      return {
        success: false,
        data: null,
        message: error instanceof Error ? error.message : 'Gagal mengekspor Audit Log.'
      }
    }
  })
}

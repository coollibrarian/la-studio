import type {
  ArchiveAttachment,
  ArchiveDevelopmentLevel,
  ArchiveFinalAction,
  ArchiveInput,
  ArchiveRecord,
  BulkImportResult
} from '../../shared/types'
import { getDatabase, persistDatabase } from './database'

function toDevelopmentLevel(raw: unknown): ArchiveDevelopmentLevel {
  if (
    raw === 'Asli' ||
    raw === 'Copy' ||
    raw === 'Salinan' ||
    raw === 'Tembusan' ||
    raw === 'Asli & Copy'
  ) {
    return raw
  }
  return 'Asli'
}

function toFinalAction(raw: unknown): ArchiveFinalAction {
  if (raw === 'Musnah' || raw === 'Permanen' || raw === 'Dinilai Kembali') {
    return raw
  }
  return 'Musnah'
}

function mapRowToArchive(row: Record<string, unknown>): ArchiveRecord {
  return {
    id: Number(row.id ?? 0),
    archiveCode: String(row.archive_code ?? ''),
    classificationCode: String(row.classification_code ?? ''),
    description: String(row.description ?? ''),
    year: Number(row.year ?? new Date().getFullYear()),
    itemCount: Number(row.item_count ?? 1),
    developmentLevel: toDevelopmentLevel(row.development_level),
    boxNumber: String(row.box_number ?? ''),
    folderNumber: String(row.folder_number ?? ''),
    rackLocation: String(row.rack_location ?? ''),
    retentionActive: Number(row.retention_active ?? 2),
    retentionInactive: Number(row.retention_inactive ?? 3),
    finalAction: toFinalAction(row.final_action),
    notes: String(row.notes ?? ''),
    createdAt: String(row.created_at ?? ''),
    updatedAt: String(row.updated_at ?? '')
  }
}

export function listArchives(searchQuery = ''): ArchiveRecord[] {
  const db = getDatabase()
  const trimmed = searchQuery.trim()
  const results: ArchiveRecord[] = []

  const stmt = trimmed
    ? db.prepare(
        `SELECT * FROM archives
         WHERE description LIKE ? OR classification_code LIKE ? OR archive_code LIKE ? OR box_number LIKE ? OR rack_location LIKE ?
         ORDER BY id DESC`
      )
    : db.prepare('SELECT * FROM archives ORDER BY id DESC')

  if (trimmed) {
    const pattern = `%${trimmed}%`
    stmt.bind([pattern, pattern, pattern, pattern, pattern])
  }

  try {
    while (stmt.step()) {
      results.push(mapRowToArchive(stmt.getAsObject()))
    }
    return results
  } finally {
    stmt.free()
  }
}

export function getArchiveById(id: number): ArchiveRecord | null {
  const db = getDatabase()
  const stmt = db.prepare('SELECT * FROM archives WHERE id = ?')
  stmt.bind([id])
  try {
    if (stmt.step()) {
      return mapRowToArchive(stmt.getAsObject())
    }
    return null
  } finally {
    stmt.free()
  }
}

export function createArchive(input: ArchiveInput): ArchiveRecord {
  const db = getDatabase()
  db.run(
    `INSERT INTO archives (
      archive_code, classification_code, description, year, item_count,
      development_level, box_number, folder_number, rack_location,
      retention_active, retention_inactive, final_action, notes,
      created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))`,
    [
      input.archiveCode.trim(),
      input.classificationCode.trim(),
      input.description.trim(),
      Math.floor(input.year || new Date().getFullYear()),
      Math.max(1, Math.floor(input.itemCount || 1)),
      input.developmentLevel,
      input.boxNumber.trim(),
      input.folderNumber.trim(),
      input.rackLocation.trim(),
      Math.max(0, Math.floor(input.retentionActive ?? 0)),
      Math.max(0, Math.floor(input.retentionInactive ?? 0)),
      input.finalAction,
      input.notes.trim()
    ]
  )

  const idStmt = db.prepare('SELECT last_insert_rowid() as id')
  let newId = 0
  try {
    if (idStmt.step()) {
      newId = Number(idStmt.getAsObject().id ?? 0)
    }
  } finally {
    idStmt.free()
  }

  persistDatabase()

  const created = getArchiveById(newId)
  if (!created) {
    throw new Error('Gagal membaca berkas arsip yang baru disimpan.')
  }
  return created
}

export function updateArchive(id: number, input: ArchiveInput): ArchiveRecord {
  const db = getDatabase()
  db.run(
    `UPDATE archives SET
      archive_code = ?,
      classification_code = ?,
      description = ?,
      year = ?,
      item_count = ?,
      development_level = ?,
      box_number = ?,
      folder_number = ?,
      rack_location = ?,
      retention_active = ?,
      retention_inactive = ?,
      final_action = ?,
      notes = ?,
      updated_at = datetime('now')
     WHERE id = ?`,
    [
      input.archiveCode.trim(),
      input.classificationCode.trim(),
      input.description.trim(),
      Math.floor(input.year || new Date().getFullYear()),
      Math.max(1, Math.floor(input.itemCount || 1)),
      input.developmentLevel,
      input.boxNumber.trim(),
      input.folderNumber.trim(),
      input.rackLocation.trim(),
      Math.max(0, Math.floor(input.retentionActive ?? 0)),
      Math.max(0, Math.floor(input.retentionInactive ?? 0)),
      input.finalAction,
      input.notes.trim(),
      id
    ]
  )

  persistDatabase()

  const updated = getArchiveById(id)
  if (!updated) {
    throw new Error('Data arsip tidak ditemukan.')
  }
  return updated
}

export function deleteArchive(id: number): void {
  const db = getDatabase()
  db.run('DELETE FROM archive_attachments WHERE archive_id = ?', [id])
  db.run('DELETE FROM archives WHERE id = ?', [id])
  persistDatabase()
}

function mapAttachmentRow(row: Record<string, unknown>): ArchiveAttachment {
  return {
    id: Number(row.id ?? 0),
    archiveId: Number(row.archive_id ?? 0),
    filePath: String(row.file_path ?? ''),
    fileName: String(row.file_name ?? ''),
    sizeBytes: Number(row.size_bytes ?? 0),
    createdAt: String(row.created_at ?? '')
  }
}

export function listArchiveAttachments(archiveId: number): ArchiveAttachment[] {
  const db = getDatabase()
  const results: ArchiveAttachment[] = []
  const stmt = db.prepare('SELECT * FROM archive_attachments WHERE archive_id = ? ORDER BY id ASC')
  stmt.bind([archiveId])
  try {
    while (stmt.step()) {
      results.push(mapAttachmentRow(stmt.getAsObject()))
    }
    return results
  } finally {
    stmt.free()
  }
}

export function listAllArchiveAttachments(): Record<number, ArchiveAttachment[]> {
  const db = getDatabase()
  const grouped: Record<number, ArchiveAttachment[]> = {}
  const stmt = db.prepare('SELECT * FROM archive_attachments ORDER BY id ASC')
  try {
    while (stmt.step()) {
      const item = mapAttachmentRow(stmt.getAsObject())
      if (!grouped[item.archiveId]) grouped[item.archiveId] = []
      grouped[item.archiveId].push(item)
    }
    return grouped
  } finally {
    stmt.free()
  }
}

export function addArchiveAttachments(
  archiveId: number,
  files: Array<{ filePath: string; fileName: string; sizeBytes: number }>
): ArchiveAttachment[] {
  const db = getDatabase()
  db.run('BEGIN TRANSACTION')
  try {
    const stmt = db.prepare(
      `INSERT INTO archive_attachments (archive_id, file_path, file_name, size_bytes, created_at)
       VALUES (?, ?, ?, ?, datetime('now'))`
    )
    try {
      for (const f of files) {
        stmt.run([archiveId, f.filePath, f.fileName, Math.max(0, Math.floor(f.sizeBytes || 0))])
      }
    } finally {
      stmt.free()
    }
    db.run('COMMIT')
  } catch (error) {
    db.run('ROLLBACK')
    throw error
  }
  persistDatabase()
  return listArchiveAttachments(archiveId)
}

export function deleteArchiveAttachment(attachmentId: number): void {
  const db = getDatabase()
  db.run('DELETE FROM archive_attachments WHERE id = ?', [attachmentId])
  persistDatabase()
}

function normalizeArchiveCodeKey(code: string): string {
  return code.trim().toUpperCase()
}

export function bulkCreateArchives(
  inputs: ArchiveInput[],
  skipDuplicates = true
): BulkImportResult {
  const db = getDatabase()
  const existingCodes = new Set<string>()

  if (skipDuplicates) {
    const stmt = db.prepare(
      "SELECT archive_code FROM archives WHERE archive_code IS NOT NULL AND TRIM(archive_code) != ''"
    )
    try {
      while (stmt.step()) {
        const row = stmt.getAsObject()
        const norm = normalizeArchiveCodeKey(String(row.archive_code ?? ''))
        if (norm) existingCodes.add(norm)
      }
    } finally {
      stmt.free()
    }
  }

  let importedCount = 0
  let skippedDuplicates = 0
  let invalidCount = 0

  db.run('BEGIN TRANSACTION')
  try {
    const insertStmt = db.prepare(
      `INSERT INTO archives (
        archive_code, classification_code, description, year, item_count,
        development_level, box_number, folder_number, rack_location,
        retention_active, retention_inactive, final_action, notes,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))`
    )

    try {
      for (const input of inputs) {
        const description = input.description.trim()
        if (!description) {
          invalidCount += 1
          continue
        }

        const archiveCode = input.archiveCode.trim()
        const normCode = normalizeArchiveCodeKey(archiveCode)
        if (skipDuplicates && normCode && existingCodes.has(normCode)) {
          skippedDuplicates += 1
          continue
        }

        insertStmt.run([
          archiveCode,
          input.classificationCode.trim(),
          description,
          Math.floor(input.year || new Date().getFullYear()),
          Math.max(1, Math.floor(input.itemCount || 1)),
          toDevelopmentLevel(input.developmentLevel),
          input.boxNumber.trim(),
          input.folderNumber.trim(),
          input.rackLocation.trim(),
          Math.max(0, Math.floor(input.retentionActive ?? 0)),
          Math.max(0, Math.floor(input.retentionInactive ?? 0)),
          toFinalAction(input.finalAction),
          input.notes.trim()
        ])

        if (normCode) {
          existingCodes.add(normCode)
        }
        importedCount += 1
      }
    } finally {
      insertStmt.free()
    }

    db.run('COMMIT')
  } catch (error) {
    db.run('ROLLBACK')
    throw error
  }

  persistDatabase()
  return { importedCount, skippedDuplicates, invalidCount }
}

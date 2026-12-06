import type {
  ArchiveDevelopmentLevel,
  ArchiveFinalAction,
  ArchiveInput,
  ArchiveRecord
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
  db.run('DELETE FROM archives WHERE id = ?', [id])
  persistDatabase()
}

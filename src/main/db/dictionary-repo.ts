import type {
  ArchiveFinalAction,
  BulkImportResult,
  DdcDictionaryEntry,
  DdcDictionaryInput,
  JraDictionaryEntry,
  JraDictionaryInput
} from '../../shared/types'
import { getDatabase, persistDatabase } from './database'

function normalizeFinalAction(raw: unknown): ArchiveFinalAction {
  const str = String(raw ?? '')
    .trim()
    .toLowerCase()
  if (str.includes('permanen') || str.includes('serah')) return 'Permanen'
  if (str.includes('nilai') || str.includes('kembali')) return 'Dinilai Kembali'
  return 'Musnah'
}

function mapDdcRow(row: Record<string, unknown>): DdcDictionaryEntry {
  return {
    id: Number(row.id ?? 0),
    code: String(row.code ?? ''),
    label: String(row.label ?? ''),
    examples: String(row.examples ?? ''),
    createdAt: String(row.created_at ?? ''),
    updatedAt: String(row.updated_at ?? '')
  }
}

function mapJraRow(row: Record<string, unknown>): JraDictionaryEntry {
  return {
    id: Number(row.id ?? 0),
    classificationCode: String(row.classification_code ?? ''),
    seriesName: String(row.series_name ?? ''),
    retentionActive: Number(row.retention_active ?? 2),
    retentionInactive: Number(row.retention_inactive ?? 3),
    finalAction: normalizeFinalAction(row.final_action),
    notes: String(row.notes ?? ''),
    createdAt: String(row.created_at ?? ''),
    updatedAt: String(row.updated_at ?? '')
  }
}

export function listDdcDictionary(): DdcDictionaryEntry[] {
  const db = getDatabase()
  const results: DdcDictionaryEntry[] = []
  const stmt = db.prepare('SELECT * FROM ddc_dictionary ORDER BY code ASC')
  try {
    while (stmt.step()) {
      results.push(mapDdcRow(stmt.getAsObject()))
    }
    return results
  } finally {
    stmt.free()
  }
}

export function upsertDdcEntry(input: DdcDictionaryInput): DdcDictionaryEntry {
  const db = getDatabase()
  const code = input.code.trim()
  const label = input.label.trim()
  const examples = input.examples.trim()

  if (!code || !label) {
    throw new Error('Kode DDC dan nama kelas wajib diisi.')
  }

  db.run(
    `INSERT INTO ddc_dictionary (code, label, examples, created_at, updated_at)
     VALUES (?, ?, ?, datetime('now'), datetime('now'))
     ON CONFLICT(code) DO UPDATE SET
       label = excluded.label,
       examples = excluded.examples,
       updated_at = datetime('now')`,
    [code, label, examples]
  )

  persistDatabase()

  const stmt = db.prepare('SELECT * FROM ddc_dictionary WHERE code = ?')
  stmt.bind([code])
  try {
    if (stmt.step()) {
      return mapDdcRow(stmt.getAsObject())
    }
    throw new Error('Gagal membaca entri DDC yang disimpan.')
  } finally {
    stmt.free()
  }
}

export function deleteDdcEntry(id: number): void {
  const db = getDatabase()
  db.run('DELETE FROM ddc_dictionary WHERE id = ?', [id])
  persistDatabase()
}

export function clearDdcDictionary(): void {
  const db = getDatabase()
  db.run('DELETE FROM ddc_dictionary')
  persistDatabase()
}

export function bulkUpsertDdcEntries(inputs: DdcDictionaryInput[]): BulkImportResult {
  const db = getDatabase()
  let importedCount = 0
  let invalidCount = 0

  db.run('BEGIN TRANSACTION')
  try {
    const stmt = db.prepare(
      `INSERT INTO ddc_dictionary (code, label, examples, created_at, updated_at)
       VALUES (?, ?, ?, datetime('now'), datetime('now'))
       ON CONFLICT(code) DO UPDATE SET
         label = excluded.label,
         examples = excluded.examples,
         updated_at = datetime('now')`
    )
    try {
      for (const item of inputs) {
        const code = item.code.trim()
        const label = item.label.trim()
        if (!code || !label) {
          invalidCount += 1
          continue
        }
        stmt.run([code, label, item.examples.trim()])
        importedCount += 1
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
  return { importedCount, skippedDuplicates: 0, invalidCount }
}

export function listJraDictionary(): JraDictionaryEntry[] {
  const db = getDatabase()
  const results: JraDictionaryEntry[] = []
  const stmt = db.prepare('SELECT * FROM jra_dictionary ORDER BY classification_code ASC')
  try {
    while (stmt.step()) {
      results.push(mapJraRow(stmt.getAsObject()))
    }
    return results
  } finally {
    stmt.free()
  }
}

export function upsertJraEntry(input: JraDictionaryInput): JraDictionaryEntry {
  const db = getDatabase()
  const classificationCode = input.classificationCode.trim()
  const seriesName = input.seriesName.trim()

  if (!classificationCode || !seriesName) {
    throw new Error('Kode klasifikasi dan nama seri arsip wajib diisi.')
  }

  db.run(
    `INSERT INTO jra_dictionary (
       classification_code, series_name, retention_active, retention_inactive, final_action, notes,
       created_at, updated_at
     ) VALUES (?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
     ON CONFLICT(classification_code) DO UPDATE SET
       series_name = excluded.series_name,
       retention_active = excluded.retention_active,
       retention_inactive = excluded.retention_inactive,
       final_action = excluded.final_action,
       notes = excluded.notes,
       updated_at = datetime('now')`,
    [
      classificationCode,
      seriesName,
      Math.max(0, Math.floor(input.retentionActive ?? 0)),
      Math.max(0, Math.floor(input.retentionInactive ?? 0)),
      normalizeFinalAction(input.finalAction),
      input.notes.trim()
    ]
  )

  persistDatabase()

  const stmt = db.prepare('SELECT * FROM jra_dictionary WHERE classification_code = ?')
  stmt.bind([classificationCode])
  try {
    if (stmt.step()) {
      return mapJraRow(stmt.getAsObject())
    }
    throw new Error('Gagal membaca entri JRA yang disimpan.')
  } finally {
    stmt.free()
  }
}

export function deleteJraEntry(id: number): void {
  const db = getDatabase()
  db.run('DELETE FROM jra_dictionary WHERE id = ?', [id])
  persistDatabase()
}

export function clearJraDictionary(): void {
  const db = getDatabase()
  db.run('DELETE FROM jra_dictionary')
  persistDatabase()
}

export function bulkUpsertJraEntries(inputs: JraDictionaryInput[]): BulkImportResult {
  const db = getDatabase()
  let importedCount = 0
  let invalidCount = 0

  db.run('BEGIN TRANSACTION')
  try {
    const stmt = db.prepare(
      `INSERT INTO jra_dictionary (
         classification_code, series_name, retention_active, retention_inactive, final_action, notes,
         created_at, updated_at
       ) VALUES (?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
       ON CONFLICT(classification_code) DO UPDATE SET
         series_name = excluded.series_name,
         retention_active = excluded.retention_active,
         retention_inactive = excluded.retention_inactive,
         final_action = excluded.final_action,
         notes = excluded.notes,
         updated_at = datetime('now')`
    )
    try {
      for (const item of inputs) {
        const classificationCode = item.classificationCode.trim()
        const seriesName = item.seriesName.trim()
        if (!classificationCode || !seriesName) {
          invalidCount += 1
          continue
        }
        stmt.run([
          classificationCode,
          seriesName,
          Math.max(0, Math.floor(item.retentionActive ?? 0)),
          Math.max(0, Math.floor(item.retentionInactive ?? 0)),
          normalizeFinalAction(item.finalAction),
          item.notes.trim()
        ])
        importedCount += 1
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
  return { importedCount, skippedDuplicates: 0, invalidCount }
}

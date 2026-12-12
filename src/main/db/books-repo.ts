import {
  EMPTY_CARTOGRAPHIC_META,
  type BatchBookSaveResult,
  type BatchDuplicateMode,
  type BookAccessStatus,
  type BookGmd,
  type BookInput,
  type BookRecord,
  type BulkImportResult,
  type CartographicMeta,
  type CustomMetadataField
} from '../../shared/types'
import { getDatabase, persistDatabase } from './database'

function parseCustomMetadata(raw: unknown): CustomMetadataField[] {
  if (typeof raw !== 'string' || !raw.trim()) return []
  try {
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed
      .filter(
        (item): item is CustomMetadataField =>
          typeof item === 'object' &&
          item !== null &&
          typeof (item as CustomMetadataField).key === 'string' &&
          typeof (item as CustomMetadataField).value === 'string'
      )
      .map((item) => ({ key: item.key.trim(), value: item.value.trim() }))
      .filter((item) => item.key.length > 0)
  } catch {
    return []
  }
}

function serializeCustomMetadata(fields: CustomMetadataField[]): string {
  const cleaned = (fields ?? [])
    .map((item) => ({ key: item.key.trim(), value: item.value.trim() }))
    .filter((item) => item.key.length > 0)
  return JSON.stringify(cleaned)
}

function parseCartographicMeta(raw: unknown): CartographicMeta {
  if (typeof raw !== 'string' || !raw.trim()) return { ...EMPTY_CARTOGRAPHIC_META }
  try {
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null) return { ...EMPTY_CARTOGRAPHIC_META }
    const obj = parsed as Partial<CartographicMeta>
    return {
      sheetNumber: typeof obj.sheetNumber === 'string' ? obj.sheetNumber.trim() : '',
      scale: typeof obj.scale === 'string' ? obj.scale.trim() : '',
      projection: typeof obj.projection === 'string' ? obj.projection.trim() : '',
      region: typeof obj.region === 'string' ? obj.region.trim() : '',
      storageLocation: typeof obj.storageLocation === 'string' ? obj.storageLocation.trim() : ''
    }
  } catch {
    return { ...EMPTY_CARTOGRAPHIC_META }
  }
}

function serializeCartographicMeta(meta?: CartographicMeta): string {
  if (!meta) return '{}'
  return JSON.stringify({
    sheetNumber: (meta.sheetNumber ?? '').trim(),
    scale: (meta.scale ?? '').trim(),
    projection: (meta.projection ?? '').trim(),
    region: (meta.region ?? '').trim(),
    storageLocation: (meta.storageLocation ?? '').trim()
  })
}

const VALID_GMDS: BookGmd[] = [
  'Text',
  'Cartographic Material',
  'Technical Report',
  'Electronic Resource',
  'Serial'
]

const VALID_ACCESS: BookAccessStatus[] = ['Umum', 'Baca di Tempat', 'Terbatas']

function normalizeGmd(raw: unknown): BookGmd {
  return typeof raw === 'string' && (VALID_GMDS as string[]).includes(raw)
    ? (raw as BookGmd)
    : 'Text'
}

function normalizeAccessStatus(raw: unknown): BookAccessStatus {
  return typeof raw === 'string' && (VALID_ACCESS as string[]).includes(raw)
    ? (raw as BookAccessStatus)
    : 'Umum'
}

function mapRowToBook(row: Record<string, unknown>): BookRecord {
  return {
    id: Number(row.id ?? 0),
    isbn: String(row.isbn ?? ''),
    title: String(row.title ?? ''),
    author: String(row.author ?? ''),
    publisher: String(row.publisher ?? ''),
    publishYear: String(row.publish_year ?? ''),
    ddcClass: String(row.ddc_class ?? ''),
    callNumber: String(row.call_number ?? ''),
    barcode: String(row.barcode ?? ''),
    copies: Number(row.copies ?? 1),
    notes: String(row.notes ?? ''),
    subjects: String(row.subjects ?? ''),
    gmd: normalizeGmd(row.gmd),
    accessStatus: normalizeAccessStatus(row.access_status),
    cartographicMeta: parseCartographicMeta(row.cartographic_meta),
    customMetadata: parseCustomMetadata(row.custom_metadata),
    createdAt: String(row.created_at ?? ''),
    updatedAt: String(row.updated_at ?? '')
  }
}

export function listBooks(searchQuery = ''): BookRecord[] {
  const db = getDatabase()
  const trimmed = searchQuery.trim()
  const results: BookRecord[] = []

  const stmt = trimmed
    ? db.prepare(
        `SELECT * FROM books
         WHERE title LIKE ? OR author LIKE ? OR isbn LIKE ? OR call_number LIKE ? OR barcode LIKE ? OR subjects LIKE ? OR gmd LIKE ? OR cartographic_meta LIKE ? OR custom_metadata LIKE ?
         ORDER BY id DESC`
      )
    : db.prepare('SELECT * FROM books ORDER BY id DESC')

  if (trimmed) {
    const pattern = `%${trimmed}%`
    stmt.bind([pattern, pattern, pattern, pattern, pattern, pattern, pattern, pattern, pattern])
  }

  try {
    while (stmt.step()) {
      results.push(mapRowToBook(stmt.getAsObject()))
    }
    return results
  } finally {
    stmt.free()
  }
}

export function createBook(input: BookInput): BookRecord {
  const db = getDatabase()
  db.run(
    `INSERT INTO books (
      isbn, title, author, publisher, publish_year,
      ddc_class, call_number, barcode, copies, notes,
      subjects, gmd, access_status, cartographic_meta, custom_metadata,
      created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))`,
    [
      input.isbn.trim(),
      input.title.trim(),
      input.author.trim(),
      input.publisher.trim(),
      input.publishYear.trim(),
      input.ddcClass.trim(),
      input.callNumber.trim(),
      input.barcode.trim(),
      Math.max(1, Math.floor(input.copies || 1)),
      input.notes.trim(),
      (input.subjects ?? '').trim(),
      normalizeGmd(input.gmd),
      normalizeAccessStatus(input.accessStatus),
      serializeCartographicMeta(input.cartographicMeta),
      serializeCustomMetadata(input.customMetadata)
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

  const created = getBookById(newId)
  if (!created) {
    throw new Error('Gagal membaca data buku yang baru disimpan.')
  }
  return created
}

export function getBookById(id: number): BookRecord | null {
  const db = getDatabase()
  const stmt = db.prepare('SELECT * FROM books WHERE id = ?')
  stmt.bind([id])
  try {
    if (stmt.step()) {
      return mapRowToBook(stmt.getAsObject())
    }
    return null
  } finally {
    stmt.free()
  }
}

export function updateBook(id: number, input: BookInput): BookRecord {
  const db = getDatabase()
  db.run(
    `UPDATE books SET
      isbn = ?,
      title = ?,
      author = ?,
      publisher = ?,
      publish_year = ?,
      ddc_class = ?,
      call_number = ?,
      barcode = ?,
      copies = ?,
      notes = ?,
      subjects = ?,
      gmd = ?,
      access_status = ?,
      cartographic_meta = ?,
      custom_metadata = ?,
      updated_at = datetime('now')
     WHERE id = ?`,
    [
      input.isbn.trim(),
      input.title.trim(),
      input.author.trim(),
      input.publisher.trim(),
      input.publishYear.trim(),
      input.ddcClass.trim(),
      input.callNumber.trim(),
      input.barcode.trim(),
      Math.max(1, Math.floor(input.copies || 1)),
      input.notes.trim(),
      (input.subjects ?? '').trim(),
      normalizeGmd(input.gmd),
      normalizeAccessStatus(input.accessStatus),
      serializeCartographicMeta(input.cartographicMeta),
      serializeCustomMetadata(input.customMetadata),
      id
    ]
  )

  persistDatabase()

  const updated = getBookById(id)
  if (!updated) {
    throw new Error('Data buku tidak ditemukan.')
  }
  return updated
}

export function deleteBook(id: number): void {
  const db = getDatabase()
  db.run('DELETE FROM books WHERE id = ?', [id])
  persistDatabase()
}

function normalizeIsbnKey(isbn: string): string {
  return isbn.replace(/[^0-9A-Za-z]/g, '').toUpperCase()
}

export function bulkCreateBooks(
  inputs: BookInput[],
  skipDuplicates = true
): BulkImportResult {
  const db = getDatabase()
  const existingIsbns = new Set<string>()

  if (skipDuplicates) {
    const stmt = db.prepare("SELECT isbn FROM books WHERE isbn IS NOT NULL AND TRIM(isbn) != ''")
    try {
      while (stmt.step()) {
        const row = stmt.getAsObject()
        const norm = normalizeIsbnKey(String(row.isbn ?? ''))
        if (norm) existingIsbns.add(norm)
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
      `INSERT INTO books (
        isbn, title, author, publisher, publish_year,
        ddc_class, call_number, barcode, copies, notes, custom_metadata,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))`
    )

    try {
      for (const input of inputs) {
        const title = input.title.trim()
        if (!title) {
          invalidCount += 1
          continue
        }

        const isbn = input.isbn.trim()
        const normIsbn = normalizeIsbnKey(isbn)
        if (skipDuplicates && normIsbn && existingIsbns.has(normIsbn)) {
          skippedDuplicates += 1
          continue
        }

        insertStmt.run([
          isbn,
          title,
          input.author.trim(),
          input.publisher.trim(),
          input.publishYear.trim(),
          input.ddcClass.trim(),
          input.callNumber.trim(),
          input.barcode.trim(),
          Math.max(1, Math.floor(input.copies || 1)),
          input.notes.trim(),
          serializeCustomMetadata(input.customMetadata)
        ])

        if (normIsbn) {
          existingIsbns.add(normIsbn)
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

export function getExistingIsbnSet(): Set<string> {
  const db = getDatabase()
  const existing = new Set<string>()
  const stmt = db.prepare("SELECT isbn FROM books WHERE isbn IS NOT NULL AND TRIM(isbn) != ''")
  try {
    while (stmt.step()) {
      const row = stmt.getAsObject()
      const norm = normalizeIsbnKey(String(row.isbn ?? ''))
      if (norm) existing.add(norm)
    }
  } finally {
    stmt.free()
  }
  return existing
}

export function bulkSaveBatchBooks(
  inputs: BookInput[],
  duplicateMode: BatchDuplicateMode = 'increment-copies'
): BatchBookSaveResult {
  const db = getDatabase()
  const existingByIsbn = new Map<string, number>()

  if (duplicateMode !== 'allow') {
    const stmt = db.prepare("SELECT id, isbn FROM books WHERE isbn IS NOT NULL AND TRIM(isbn) != ''")
    try {
      while (stmt.step()) {
        const row = stmt.getAsObject()
        const norm = normalizeIsbnKey(String(row.isbn ?? ''))
        if (norm) existingByIsbn.set(norm, Number(row.id ?? 0))
      }
    } finally {
      stmt.free()
    }
  }

  let insertedCount = 0
  let incrementedCount = 0
  let skippedCount = 0
  let invalidCount = 0

  db.run('BEGIN TRANSACTION')
  try {
    const insertStmt = db.prepare(
      `INSERT INTO books (
        isbn, title, author, publisher, publish_year,
        ddc_class, call_number, barcode, copies, notes, custom_metadata,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))`
    )
    const incrementStmt = db.prepare(
      `UPDATE books SET copies = copies + ?, updated_at = datetime('now') WHERE id = ?`
    )

    try {
      for (const input of inputs) {
        const title = input.title.trim()
        if (!title) {
          invalidCount += 1
          continue
        }

        const isbn = input.isbn.trim()
        const normIsbn = normalizeIsbnKey(isbn)
        const addCopies = Math.max(1, Math.floor(input.copies || 1))

        if (normIsbn && duplicateMode !== 'allow' && existingByIsbn.has(normIsbn)) {
          if (duplicateMode === 'increment-copies') {
            const existingId = existingByIsbn.get(normIsbn)!
            incrementStmt.run([addCopies, existingId])
            incrementedCount += 1
          } else {
            skippedCount += 1
          }
          continue
        }

        insertStmt.run([
          isbn,
          title,
          input.author.trim(),
          input.publisher.trim(),
          input.publishYear.trim(),
          input.ddcClass.trim(),
          input.callNumber.trim(),
          input.barcode.trim(),
          addCopies,
          input.notes.trim(),
          serializeCustomMetadata(input.customMetadata)
        ])

        if (normIsbn && duplicateMode !== 'allow') {
          const idStmt = db.prepare('SELECT last_insert_rowid() as id')
          try {
            if (idStmt.step()) {
              existingByIsbn.set(normIsbn, Number(idStmt.getAsObject().id ?? 0))
            }
          } finally {
            idStmt.free()
          }
        }
        insertedCount += 1
      }
    } finally {
      insertStmt.free()
      incrementStmt.free()
    }

    db.run('COMMIT')
  } catch (error) {
    db.run('ROLLBACK')
    throw error
  }

  persistDatabase()
  return { insertedCount, incrementedCount, skippedCount, invalidCount }
}

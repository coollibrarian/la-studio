import type { BookInput, BookRecord, CustomMetadataField } from '../../shared/types'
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
         WHERE title LIKE ? OR author LIKE ? OR isbn LIKE ? OR call_number LIKE ? OR barcode LIKE ? OR custom_metadata LIKE ?
         ORDER BY id DESC`
      )
    : db.prepare('SELECT * FROM books ORDER BY id DESC')

  if (trimmed) {
    const pattern = `%${trimmed}%`
    stmt.bind([pattern, pattern, pattern, pattern, pattern, pattern])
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
      ddc_class, call_number, barcode, copies, notes, custom_metadata,
      created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))`,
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

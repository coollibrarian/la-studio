import type {
  StockOpnameItem,
  StockOpnameItemStatus,
  StockOpnameScanResult,
  StockOpnameSession,
  StockOpnameSessionStatus
} from '../../shared/types'
import { getDatabase, persistDatabase } from './database'

function toItemStatus(raw: unknown): StockOpnameItemStatus {
  if (raw === 'found' || raw === 'missing' || raw === 'damaged' || raw === 'unregistered') {
    return raw
  }
  return 'missing'
}

function toSessionStatus(raw: unknown): StockOpnameSessionStatus {
  return raw === 'completed' ? 'completed' : 'active'
}

function mapItemRow(row: Record<string, unknown>): StockOpnameItem {
  return {
    id: Number(row.id ?? 0),
    sessionId: Number(row.session_id ?? 0),
    bookId: row.book_id === null || row.book_id === undefined ? null : Number(row.book_id),
    barcode: String(row.barcode ?? ''),
    titleSnapshot: String(row.title_snapshot ?? ''),
    callNumberSnapshot: String(row.call_number_snapshot ?? ''),
    status: toItemStatus(row.status),
    scannedAt: String(row.scanned_at ?? ''),
    notes: String(row.notes ?? '')
  }
}

export function listStockOpnameSessions(): StockOpnameSession[] {
  const db = getDatabase()
  const results: StockOpnameSession[] = []
  const stmt = db.prepare(`
    SELECT
      s.id, s.name, s.notes, s.status, s.created_at, s.updated_at,
      COUNT(CASE WHEN i.status != 'unregistered' THEN 1 END) AS total_books,
      COUNT(CASE WHEN i.status = 'found' THEN 1 END) AS found_count,
      COUNT(CASE WHEN i.status = 'missing' THEN 1 END) AS missing_count,
      COUNT(CASE WHEN i.status = 'damaged' THEN 1 END) AS damaged_count,
      COUNT(CASE WHEN i.status = 'unregistered' THEN 1 END) AS unregistered_count
    FROM stock_opname_sessions s
    LEFT JOIN stock_opname_items i ON i.session_id = s.id
    GROUP BY s.id
    ORDER BY s.id DESC
  `)

  try {
    while (stmt.step()) {
      const row = stmt.getAsObject()
      results.push({
        id: Number(row.id ?? 0),
        name: String(row.name ?? ''),
        notes: String(row.notes ?? ''),
        status: toSessionStatus(row.status),
        totalBooks: Number(row.total_books ?? 0),
        foundCount: Number(row.found_count ?? 0),
        missingCount: Number(row.missing_count ?? 0),
        damagedCount: Number(row.damaged_count ?? 0),
        unregisteredCount: Number(row.unregistered_count ?? 0),
        createdAt: String(row.created_at ?? ''),
        updatedAt: String(row.updated_at ?? '')
      })
    }
    return results
  } finally {
    stmt.free()
  }
}

export function createStockOpnameSession(name: string, notes = ''): StockOpnameSession {
  const db = getDatabase()
  const trimmedName = name.trim()
  if (!trimmedName) {
    throw new Error('Nama sesi stock opname wajib diisi.')
  }

  let sessionId = 0
  db.run('BEGIN TRANSACTION')
  try {
    db.run(
      `INSERT INTO stock_opname_sessions (name, notes, status, created_at, updated_at)
       VALUES (?, ?, 'active', datetime('now'), datetime('now'))`,
      [trimmedName, notes.trim()]
    )

    const idStmt = db.prepare('SELECT last_insert_rowid() as id')
    try {
      if (idStmt.step()) {
        sessionId = Number(idStmt.getAsObject().id ?? 0)
      }
    } finally {
      idStmt.free()
    }

    // Snapshot all catalog books into this session as 'missing' initially
    const booksStmt = db.prepare('SELECT id, barcode, title, call_number FROM books ORDER BY id ASC')
    const insertItemStmt = db.prepare(
      `INSERT INTO stock_opname_items (
         session_id, book_id, barcode, title_snapshot, call_number_snapshot, status, scanned_at, notes
       ) VALUES (?, ?, ?, ?, ?, 'missing', '', '')`
    )
    try {
      while (booksStmt.step()) {
        const b = booksStmt.getAsObject()
        const bookId = Number(b.id ?? 0)
        const barcode =
          String(b.barcode ?? '').trim() || `B${String(bookId).padStart(5, '0')}`
        insertItemStmt.run([
          sessionId,
          bookId,
          barcode,
          String(b.title ?? ''),
          String(b.call_number ?? '')
        ])
      }
    } finally {
      booksStmt.free()
      insertItemStmt.free()
    }

    db.run('COMMIT')
  } catch (error) {
    db.run('ROLLBACK')
    throw error
  }

  persistDatabase()
  const created = listStockOpnameSessions().find((s) => s.id === sessionId)
  if (!created) {
    throw new Error('Gagal membuat sesi stock opname.')
  }
  return created
}

export function listStockOpnameItems(sessionId: number): StockOpnameItem[] {
  const db = getDatabase()
  const results: StockOpnameItem[] = []
  const stmt = db.prepare(
    `SELECT * FROM stock_opname_items
     WHERE session_id = ?
     ORDER BY CASE WHEN scanned_at != '' THEN 0 ELSE 1 END, scanned_at DESC, id ASC`
  )
  stmt.bind([sessionId])
  try {
    while (stmt.step()) {
      results.push(mapItemRow(stmt.getAsObject()))
    }
    return results
  } finally {
    stmt.free()
  }
}

export function scanStockOpnameBarcode(
  sessionId: number,
  rawBarcode: string,
  markDamaged = false
): StockOpnameScanResult {
  const db = getDatabase()
  const code = rawBarcode.trim()
  if (!code) {
    throw new Error('Kode barcode tidak boleh kosong.')
  }

  const upperCode = code.toUpperCase()
  const findStmt = db.prepare(
    `SELECT * FROM stock_opname_items
     WHERE session_id = ? AND UPPER(TRIM(barcode)) = ?
     LIMIT 1`
  )
  findStmt.bind([sessionId, upperCode])

  let existing: StockOpnameItem | null = null
  try {
    if (findStmt.step()) {
      existing = mapItemRow(findStmt.getAsObject())
    }
  } finally {
    findStmt.free()
  }

  // Fallback: match by ISBN of a book in this session
  if (!existing) {
    const cleanIsbn = upperCode.replace(/[^0-9X]/g, '')
    if (cleanIsbn.length >= 10) {
      const isbnStmt = db.prepare(
        `SELECT i.* FROM stock_opname_items i
         JOIN books b ON b.id = i.book_id
         WHERE i.session_id = ? AND REPLACE(REPLACE(UPPER(TRIM(b.isbn)), '-', ''), ' ', '') = ?
         LIMIT 1`
      )
      isbnStmt.bind([sessionId, cleanIsbn])
      try {
        if (isbnStmt.step()) {
          existing = mapItemRow(isbnStmt.getAsObject())
        }
      } finally {
        isbnStmt.free()
      }
    }
  }

  const nextStatus: StockOpnameItemStatus = markDamaged ? 'damaged' : 'found'

  if (existing) {
    if (existing.status === 'found' || existing.status === 'damaged') {
      if (markDamaged && existing.status !== 'damaged') {
        db.run(
          `UPDATE stock_opname_items SET status = 'damaged', scanned_at = datetime('now') WHERE id = ?`,
          [existing.id]
        )
        db.run(`UPDATE stock_opname_sessions SET updated_at = datetime('now') WHERE id = ?`, [
          sessionId
        ])
        persistDatabase()
        return {
          outcome: 'found',
          item: { ...existing, status: 'damaged', scannedAt: new Date().toISOString() },
          message: `Ditandai RUSAK: ${existing.titleSnapshot || existing.barcode}`
        }
      }

      return {
        outcome: 'already-scanned',
        item: existing,
        message: `Sudah discan sebelumnya: ${existing.titleSnapshot || existing.barcode}`
      }
    }

    if (existing.status === 'unregistered') {
      return {
        outcome: 'already-scanned',
        item: existing,
        message: `Barcode "${existing.barcode}" sudah tercatat sebagai Tidak Terdaftar.`
      }
    }

    // Was 'missing' -> mark found/damaged
    db.run(
      `UPDATE stock_opname_items SET status = ?, scanned_at = datetime('now') WHERE id = ?`,
      [nextStatus, existing.id]
    )
    db.run(`UPDATE stock_opname_sessions SET updated_at = datetime('now') WHERE id = ?`, [
      sessionId
    ])
    persistDatabase()

    return {
      outcome: 'found',
      item: { ...existing, status: nextStatus, scannedAt: new Date().toISOString() },
      message:
        nextStatus === 'damaged'
          ? `Ditemukan (Rusak): ${existing.titleSnapshot || existing.barcode}`
          : `Ditemukan di Rak: ${existing.titleSnapshot || existing.barcode}`
    }
  }

  // Not in catalog -> record as unregistered
  db.run(
    `INSERT INTO stock_opname_items (
       session_id, book_id, barcode, title_snapshot, call_number_snapshot, status, scanned_at, notes
     ) VALUES (?, NULL, ?, '(Tidak terdaftar di katalog lokal)', '', 'unregistered', datetime('now'), '')`,
    [sessionId, code]
  )
  const idStmt = db.prepare('SELECT last_insert_rowid() as id')
  let newId = 0
  try {
    if (idStmt.step()) newId = Number(idStmt.getAsObject().id ?? 0)
  } finally {
    idStmt.free()
  }
  db.run(`UPDATE stock_opname_sessions SET updated_at = datetime('now') WHERE id = ?`, [sessionId])
  persistDatabase()

  const inserted: StockOpnameItem = {
    id: newId,
    sessionId,
    bookId: null,
    barcode: code,
    titleSnapshot: '(Tidak terdaftar di katalog lokal)',
    callNumberSnapshot: '',
    status: 'unregistered',
    scannedAt: new Date().toISOString(),
    notes: ''
  }

  return {
    outcome: 'unregistered',
    item: inserted,
    message: `Tidak terdaftar di katalog: ${code}`
  }
}

export function updateStockOpnameItemStatus(
  itemId: number,
  status: StockOpnameItemStatus,
  notes?: string
): void {
  const db = getDatabase()
  const scannedExpr = status === 'missing' ? "''" : "datetime('now')"
  if (typeof notes === 'string') {
    db.run(
      `UPDATE stock_opname_items SET status = ?, notes = ?, scanned_at = ${scannedExpr} WHERE id = ?`,
      [status, notes.trim(), itemId]
    )
  } else {
    db.run(`UPDATE stock_opname_items SET status = ?, scanned_at = ${scannedExpr} WHERE id = ?`, [
      status,
      itemId
    ])
  }
  persistDatabase()
}

export function updateStockOpnameSessionStatus(
  sessionId: number,
  status: StockOpnameSessionStatus
): void {
  const db = getDatabase()
  db.run(`UPDATE stock_opname_sessions SET status = ?, updated_at = datetime('now') WHERE id = ?`, [
    status,
    sessionId
  ])
  persistDatabase()
}

export function deleteStockOpnameSession(sessionId: number): void {
  const db = getDatabase()
  db.run('BEGIN TRANSACTION')
  try {
    db.run('DELETE FROM stock_opname_items WHERE session_id = ?', [sessionId])
    db.run('DELETE FROM stock_opname_sessions WHERE id = ?', [sessionId])
    db.run('COMMIT')
  } catch (error) {
    db.run('ROLLBACK')
    throw error
  }
  persistDatabase()
}

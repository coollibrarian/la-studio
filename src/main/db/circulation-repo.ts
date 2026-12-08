import type {
  LibraryLoanInput,
  LibraryLoanRecord,
  LibraryLoanStatus,
  LibraryMemberInput,
  LibraryMemberRecord,
  LibraryMemberStatus
} from '../../shared/types'
import { getDatabase, persistDatabase } from './database'

function mapMember(row: Record<string, unknown>): LibraryMemberRecord {
  const status: LibraryMemberStatus =
    String(row.status ?? 'active') === 'inactive' ? 'inactive' : 'active'
  return {
    id: Number(row.id),
    memberCode: String(row.member_code ?? ''),
    fullName: String(row.full_name ?? ''),
    memberType: String(row.member_type ?? ''),
    departmentOrClass: String(row.department_or_class ?? ''),
    phone: String(row.phone ?? ''),
    email: String(row.email ?? ''),
    status,
    notes: String(row.notes ?? ''),
    createdAt: String(row.created_at ?? ''),
    updatedAt: String(row.updated_at ?? '')
  }
}

function mapLoan(row: Record<string, unknown>): LibraryLoanRecord {
  const status: LibraryLoanStatus =
    String(row.status ?? 'borrowed') === 'returned' ? 'returned' : 'borrowed'
  return {
    id: Number(row.id),
    memberId: Number(row.member_id),
    memberCodeSnapshot: String(row.member_code_snapshot ?? ''),
    memberNameSnapshot: String(row.member_name_snapshot ?? ''),
    bookId: row.book_id !== null && row.book_id !== undefined ? Number(row.book_id) : null,
    bookTitleSnapshot: String(row.book_title_snapshot ?? ''),
    bookBarcodeSnapshot: String(row.book_barcode_snapshot ?? ''),
    loanDate: String(row.loan_date ?? ''),
    dueDate: String(row.due_date ?? ''),
    returnedAt: String(row.returned_at ?? ''),
    fineAmount: Number(row.fine_amount ?? 0),
    status,
    notes: String(row.notes ?? ''),
    createdAt: String(row.created_at ?? '')
  }
}

export function listLibraryMembers(searchQuery = ''): LibraryMemberRecord[] {
  const db = getDatabase()
  const q = searchQuery.trim().toLowerCase()
  const stmt = q
    ? db.prepare(`
        SELECT * FROM library_members
        WHERE lower(member_code) LIKE ? OR lower(full_name) LIKE ? OR lower(department_or_class) LIKE ?
        ORDER BY id DESC
      `)
    : db.prepare('SELECT * FROM library_members ORDER BY id DESC')

  if (q) {
    const like = `%${q}%`
    stmt.bind([like, like, like])
  }

  const rows: LibraryMemberRecord[] = []
  try {
    while (stmt.step()) rows.push(mapMember(stmt.getAsObject()))
  } finally {
    stmt.free()
  }
  return rows
}

export function createLibraryMember(input: LibraryMemberInput): LibraryMemberRecord {
  const db = getDatabase()
  db.run(
    `INSERT INTO library_members (
      member_code, full_name, member_type, department_or_class, phone, email, status, notes
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      input.memberCode.trim(),
      input.fullName.trim(),
      input.memberType.trim(),
      input.departmentOrClass.trim(),
      input.phone.trim(),
      input.email.trim(),
      input.status,
      input.notes.trim()
    ]
  )
  const idStmt = db.prepare('SELECT last_insert_rowid() AS id')
  let newId = 0
  try {
    if (idStmt.step()) newId = Number(idStmt.getAsObject().id)
  } finally {
    idStmt.free()
  }
  persistDatabase()

  const fetchStmt = db.prepare('SELECT * FROM library_members WHERE id = ?')
  fetchStmt.bind([newId])
  try {
    if (fetchStmt.step()) return mapMember(fetchStmt.getAsObject())
  } finally {
    fetchStmt.free()
  }
  throw new Error('Failed to load created member.')
}

export function updateLibraryMember(id: number, input: LibraryMemberInput): LibraryMemberRecord {
  const db = getDatabase()
  db.run(
    `UPDATE library_members SET
      member_code = ?, full_name = ?, member_type = ?, department_or_class = ?,
      phone = ?, email = ?, status = ?, notes = ?, updated_at = datetime('now')
     WHERE id = ?`,
    [
      input.memberCode.trim(),
      input.fullName.trim(),
      input.memberType.trim(),
      input.departmentOrClass.trim(),
      input.phone.trim(),
      input.email.trim(),
      input.status,
      input.notes.trim(),
      id
    ]
  )
  persistDatabase()

  const fetchStmt = db.prepare('SELECT * FROM library_members WHERE id = ?')
  fetchStmt.bind([id])
  try {
    if (fetchStmt.step()) return mapMember(fetchStmt.getAsObject())
  } finally {
    fetchStmt.free()
  }
  throw new Error('Member not found.')
}

export function deleteLibraryMember(id: number): void {
  const db = getDatabase()
  db.run('DELETE FROM library_members WHERE id = ?', [id])
  persistDatabase()
}

export function listLibraryLoans(): LibraryLoanRecord[] {
  const db = getDatabase()
  const stmt = db.prepare(`
    SELECT * FROM library_loans
    ORDER BY
      CASE WHEN status = 'borrowed' THEN 0 ELSE 1 END,
      due_date ASC,
      id DESC
  `)
  const rows: LibraryLoanRecord[] = []
  try {
    while (stmt.step()) rows.push(mapLoan(stmt.getAsObject()))
  } finally {
    stmt.free()
  }
  return rows
}

export function createLibraryLoan(input: LibraryLoanInput): LibraryLoanRecord {
  const db = getDatabase()

  const mStmt = db.prepare('SELECT member_code, full_name FROM library_members WHERE id = ?')
  mStmt.bind([input.memberId])
  let memberCodeSnapshot = ''
  let memberNameSnapshot = ''
  try {
    if (mStmt.step()) {
      const r = mStmt.getAsObject()
      memberCodeSnapshot = String(r.member_code ?? '')
      memberNameSnapshot = String(r.full_name ?? '')
    }
  } finally {
    mStmt.free()
  }

  db.run(
    `INSERT INTO library_loans (
      member_id, member_code_snapshot, member_name_snapshot,
      book_id, book_title_snapshot, book_barcode_snapshot,
      loan_date, due_date, returned_at, fine_amount, status, notes
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, '', 0, 'borrowed', ?)`,
    [
      input.memberId,
      memberCodeSnapshot,
      memberNameSnapshot,
      input.bookId,
      input.bookTitleSnapshot.trim(),
      input.bookBarcodeSnapshot.trim(),
      input.loanDate.trim(),
      input.dueDate.trim(),
      input.notes.trim()
    ]
  )

  const idStmt = db.prepare('SELECT last_insert_rowid() AS id')
  let newId = 0
  try {
    if (idStmt.step()) newId = Number(idStmt.getAsObject().id)
  } finally {
    idStmt.free()
  }
  persistDatabase()

  const fetchStmt = db.prepare('SELECT * FROM library_loans WHERE id = ?')
  fetchStmt.bind([newId])
  try {
    if (fetchStmt.step()) return mapLoan(fetchStmt.getAsObject())
  } finally {
    fetchStmt.free()
  }
  throw new Error('Failed to load created loan.')
}

export function markLibraryLoanReturned(id: number, fineAmount = 0): void {
  const db = getDatabase()
  const today = new Date().toISOString().slice(0, 10)
  db.run(
    "UPDATE library_loans SET status = 'returned', returned_at = ?, fine_amount = ? WHERE id = ?",
    [today, Math.max(0, Math.round(fineAmount)), id]
  )
  persistDatabase()
}

export function deleteLibraryLoan(id: number): void {
  const db = getDatabase()
  db.run('DELETE FROM library_loans WHERE id = ?', [id])
  persistDatabase()
}

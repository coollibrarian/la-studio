import type { ArchiveLoanInput, ArchiveLoanRecord, ArchiveLoanStatus } from '../../shared/types'
import { getDatabase, persistDatabase } from './database'

function mapRow(row: Record<string, unknown>): ArchiveLoanRecord {
  const rawStatus = String(row.status ?? 'borrowed')
  const status: ArchiveLoanStatus = rawStatus === 'returned' ? 'returned' : 'borrowed'
  return {
    id: Number(row.id),
    archiveId: Number(row.archive_id),
    archiveCodeSnapshot: String(row.archive_code_snapshot ?? ''),
    archiveDescSnapshot: String(row.archive_desc_snapshot ?? ''),
    boxLocationSnapshot: String(row.box_location_snapshot ?? ''),
    borrowerName: String(row.borrower_name ?? ''),
    borrowerUnit: String(row.borrower_unit ?? ''),
    borrowerContact: String(row.borrower_contact ?? ''),
    purpose: String(row.purpose ?? ''),
    loanDate: String(row.loan_date ?? ''),
    dueDate: String(row.due_date ?? ''),
    returnedAt: String(row.returned_at ?? ''),
    status,
    notes: String(row.notes ?? ''),
    createdAt: String(row.created_at ?? '')
  }
}

export function listArchiveLoans(): ArchiveLoanRecord[] {
  const db = getDatabase()
  const stmt = db.prepare(`
    SELECT * FROM archive_loans
    ORDER BY
      CASE WHEN status = 'borrowed' THEN 0 ELSE 1 END,
      due_date ASC,
      id DESC
  `)
  const rows: ArchiveLoanRecord[] = []
  try {
    while (stmt.step()) {
      rows.push(mapRow(stmt.getAsObject()))
    }
  } finally {
    stmt.free()
  }
  return rows
}

export function createArchiveLoan(input: ArchiveLoanInput): ArchiveLoanRecord {
  const db = getDatabase()

  // Snapshot archive info so Out-Card remains accurate even if archive is edited later
  const arcStmt = db.prepare(
    'SELECT archive_code, classification_code, description, rack_location, box_number, folder_number FROM archives WHERE id = ?'
  )
  arcStmt.bind([input.archiveId])
  let archiveCodeSnapshot = ''
  let archiveDescSnapshot = ''
  let boxLocationSnapshot = ''
  try {
    if (arcStmt.step()) {
      const r = arcStmt.getAsObject()
      archiveCodeSnapshot = [r.classification_code, r.archive_code]
        .map((v) => String(v ?? '').trim())
        .filter(Boolean)
        .join(' / ')
      archiveDescSnapshot = String(r.description ?? '')
      boxLocationSnapshot = [
        r.rack_location ? `Rak ${String(r.rack_location)}` : '',
        r.box_number ? `Boks ${String(r.box_number)}` : '',
        r.folder_number ? `Map ${String(r.folder_number)}` : ''
      ]
        .filter(Boolean)
        .join(' • ')
    }
  } finally {
    arcStmt.free()
  }

  db.run(
    `INSERT INTO archive_loans (
      archive_id, archive_code_snapshot, archive_desc_snapshot, box_location_snapshot,
      borrower_name, borrower_unit, borrower_contact, purpose,
      loan_date, due_date, returned_at, status, notes
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '', 'borrowed', ?)`,
    [
      input.archiveId,
      archiveCodeSnapshot,
      archiveDescSnapshot,
      boxLocationSnapshot,
      input.borrowerName.trim(),
      input.borrowerUnit.trim(),
      input.borrowerContact.trim(),
      input.purpose.trim(),
      input.loanDate.trim(),
      input.dueDate.trim(),
      input.notes.trim()
    ]
  )

  const idStmt = db.prepare('SELECT last_insert_rowid() AS id')
  let newId = 0
  try {
    if (idStmt.step()) {
      newId = Number(idStmt.getAsObject().id)
    }
  } finally {
    idStmt.free()
  }

  persistDatabase()

  const fetchStmt = db.prepare('SELECT * FROM archive_loans WHERE id = ?')
  fetchStmt.bind([newId])
  try {
    if (fetchStmt.step()) {
      return mapRow(fetchStmt.getAsObject())
    }
  } finally {
    fetchStmt.free()
  }
  throw new Error('Failed to load created archive loan.')
}

export function markArchiveLoanReturned(id: number): void {
  const db = getDatabase()
  const today = new Date().toISOString().slice(0, 10)
  db.run("UPDATE archive_loans SET status = 'returned', returned_at = ? WHERE id = ?", [today, id])
  persistDatabase()
}

export function deleteArchiveLoan(id: number): void {
  const db = getDatabase()
  db.run('DELETE FROM archive_loans WHERE id = ?', [id])
  persistDatabase()
}

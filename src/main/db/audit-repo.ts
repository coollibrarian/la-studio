import type { AuditEntityType, AuditLogEntry } from '../../shared/types'
import { getAppSettings, getDatabase, persistDatabase } from './database'

function mapRow(row: Record<string, unknown>): AuditLogEntry {
  const rawType = String(row.entity_type ?? 'system')
  const entityType: AuditEntityType =
    rawType === 'book' || rawType === 'archive' || rawType === 'sync' ? rawType : 'system'
  return {
    id: Number(row.id),
    action: String(row.action ?? ''),
    entityType,
    entitySummary: String(row.entity_summary ?? ''),
    actorName: String(row.actor_name ?? ''),
    details: String(row.details ?? ''),
    createdAt: String(row.created_at ?? '')
  }
}

export function recordAuditLog(
  action: string,
  entityType: AuditEntityType,
  entitySummary: string,
  details = ''
): void {
  try {
    const db = getDatabase()
    const settings = getAppSettings()
    const actorName = settings.profile.fullName.trim() || 'Local User'
    db.run(
      `INSERT INTO audit_logs (action, entity_type, entity_summary, actor_name, details)
       VALUES (?, ?, ?, ?, ?)`,
      [action, entityType, entitySummary.slice(0, 240), actorName, details.slice(0, 500)]
    )
    persistDatabase()
  } catch {
    // Audit logging must never break primary operations
  }
}

export function listAuditLogs(entityType?: AuditEntityType | 'all', limit = 200): AuditLogEntry[] {
  const db = getDatabase()
  const safeLimit = Math.min(500, Math.max(10, limit))
  const stmt =
    entityType && entityType !== 'all'
      ? db.prepare('SELECT * FROM audit_logs WHERE entity_type = ? ORDER BY id DESC LIMIT ?')
      : db.prepare('SELECT * FROM audit_logs ORDER BY id DESC LIMIT ?')

  if (entityType && entityType !== 'all') {
    stmt.bind([entityType, safeLimit])
  } else {
    stmt.bind([safeLimit])
  }

  const rows: AuditLogEntry[] = []
  try {
    while (stmt.step()) rows.push(mapRow(stmt.getAsObject()))
  } finally {
    stmt.free()
  }
  return rows
}

export function clearAuditLogs(): void {
  const db = getDatabase()
  db.run('DELETE FROM audit_logs')
  persistDatabase()
}

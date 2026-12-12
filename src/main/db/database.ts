import { app } from 'electron'
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  statSync,
  unlinkSync,
  writeFileSync
} from 'fs'
import { createRequire } from 'module'
import { basename, dirname, join } from 'path'
import initSqlJs, { type Database, type SqlJsStatic } from 'sql.js'
import {
  DEFAULT_APP_SETTINGS,
  DEFAULT_USER_PROFILE,
  type AppLanguage,
  type AppSettings,
  type DatabaseBackupResult,
  type DatabaseInfo,
  type DatabaseRestorePreview,
  type DatabaseRestoreResult,
  type ModuleId,
  type ThemeMode,
  type UserProfile,
  type WorkspaceInfo,
  type WorkspacesState
} from '../../shared/types'

const require = createRequire(import.meta.url)

let sqlJs: SqlJsStatic | null = null
let db: Database | null = null
let dbFilePath = ''
let userDataPath = ''
let workspacesIndexPath = ''

function buildDefaultWorkspacesState(): WorkspacesState {
  return {
    activeWorkspaceId: 'default',
    workspaces: [
      {
        id: 'default',
        name: 'Workspace Utama',
        description: 'Database utama LA Studio',
        dbFileName: 'la-studio.sqlite',
        createdAt: new Date().toISOString()
      }
    ]
  }
}

function readWorkspacesState(): WorkspacesState {
  if (!workspacesIndexPath || !existsSync(workspacesIndexPath)) {
    const initial = buildDefaultWorkspacesState()
    if (workspacesIndexPath) {
      writeFileSync(workspacesIndexPath, JSON.stringify(initial, null, 2), 'utf-8')
    }
    return initial
  }
  try {
    const raw = readFileSync(workspacesIndexPath, 'utf-8')
    const parsed = JSON.parse(raw) as Partial<WorkspacesState>
    if (
      parsed &&
      typeof parsed.activeWorkspaceId === 'string' &&
      Array.isArray(parsed.workspaces) &&
      parsed.workspaces.length > 0
    ) {
      const hasActive = parsed.workspaces.some((w) => w.id === parsed.activeWorkspaceId)
      return {
        activeWorkspaceId: hasActive ? parsed.activeWorkspaceId : parsed.workspaces[0].id,
        workspaces: parsed.workspaces
      }
    }
  } catch {
    // fallback to default
  }
  const fallback = buildDefaultWorkspacesState()
  writeFileSync(workspacesIndexPath, JSON.stringify(fallback, null, 2), 'utf-8')
  return fallback
}

function writeWorkspacesState(state: WorkspacesState): void {
  if (!workspacesIndexPath) return
  writeFileSync(workspacesIndexPath, JSON.stringify(state, null, 2), 'utf-8')
}

function resolveWorkspaceDbPath(ws: WorkspaceInfo): string {
  if (ws.id === 'default' || ws.dbFileName === 'la-studio.sqlite') {
    return join(userDataPath, 'la-studio.sqlite')
  }
  const wsDir = join(userDataPath, 'workspaces')
  if (!existsSync(wsDir)) {
    mkdirSync(wsDir, { recursive: true })
  }
  return join(wsDir, ws.dbFileName)
}

function openWorkspaceDatabase(targetPath: string): void {
  if (!sqlJs) {
    throw new Error('Mesin SQLite belum diinisialisasi.')
  }
  const parentDir = dirname(targetPath)
  if (!existsSync(parentDir)) {
    mkdirSync(parentDir, { recursive: true })
  }

  dbFilePath = targetPath
  if (existsSync(dbFilePath)) {
    const fileBuffer = readFileSync(dbFilePath)
    db = new sqlJs.Database(fileBuffer)
  } else {
    db = new sqlJs.Database()
  }

  runMigrations(db)
  persistDatabase()
}

export async function initDatabase(): Promise<void> {
  if (db) return

  const wasmPath = require.resolve('sql.js/dist/sql-wasm.wasm')
  sqlJs = await initSqlJs({
    locateFile: () => wasmPath
  })

  userDataPath = app.getPath('userData')
  workspacesIndexPath = join(userDataPath, 'workspaces.json')
  const state = readWorkspacesState()
  const activeWs =
    state.workspaces.find((w) => w.id === state.activeWorkspaceId) ?? state.workspaces[0]

  openWorkspaceDatabase(resolveWorkspaceDbPath(activeWs))
}

function runMigrations(database: Database): void {
  database.run(`
    CREATE TABLE IF NOT EXISTS app_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS books (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      isbn TEXT DEFAULT '',
      title TEXT NOT NULL,
      author TEXT DEFAULT '',
      publisher TEXT DEFAULT '',
      publish_year TEXT DEFAULT '',
      ddc_class TEXT DEFAULT '',
      call_number TEXT DEFAULT '',
      barcode TEXT DEFAULT '',
      copies INTEGER NOT NULL DEFAULT 1,
      notes TEXT DEFAULT '',
      subjects TEXT NOT NULL DEFAULT '',
      gmd TEXT NOT NULL DEFAULT 'Text',
      access_status TEXT NOT NULL DEFAULT 'Umum',
      cartographic_meta TEXT NOT NULL DEFAULT '{}',
      custom_metadata TEXT NOT NULL DEFAULT '[]',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS archives (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      archive_code TEXT DEFAULT '',
      classification_code TEXT DEFAULT '',
      description TEXT NOT NULL,
      year INTEGER NOT NULL,
      item_count INTEGER NOT NULL DEFAULT 1,
      development_level TEXT NOT NULL DEFAULT 'Asli',
      box_number TEXT DEFAULT '',
      folder_number TEXT DEFAULT '',
      rack_location TEXT DEFAULT '',
      retention_active INTEGER NOT NULL DEFAULT 2,
      retention_inactive INTEGER NOT NULL DEFAULT 3,
      final_action TEXT NOT NULL DEFAULT 'Musnah',
      notes TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS ddc_dictionary (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT NOT NULL UNIQUE,
      label TEXT NOT NULL,
      examples TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS jra_dictionary (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      classification_code TEXT NOT NULL UNIQUE,
      series_name TEXT NOT NULL,
      retention_active INTEGER NOT NULL DEFAULT 2,
      retention_inactive INTEGER NOT NULL DEFAULT 3,
      final_action TEXT NOT NULL DEFAULT 'Musnah',
      notes TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS stock_opname_sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      notes TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'active',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS stock_opname_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_id INTEGER NOT NULL,
      book_id INTEGER,
      barcode TEXT NOT NULL,
      title_snapshot TEXT DEFAULT '',
      call_number_snapshot TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'missing',
      scanned_at TEXT DEFAULT '',
      notes TEXT DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS archive_attachments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      archive_id INTEGER NOT NULL,
      file_path TEXT NOT NULL,
      file_name TEXT NOT NULL,
      size_bytes INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS rename_presets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      label TEXT NOT NULL UNIQUE,
      pattern TEXT NOT NULL,
      custom_code TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS archive_loans (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      archive_id INTEGER NOT NULL,
      archive_code_snapshot TEXT DEFAULT '',
      archive_desc_snapshot TEXT DEFAULT '',
      box_location_snapshot TEXT DEFAULT '',
      borrower_name TEXT NOT NULL,
      borrower_unit TEXT DEFAULT '',
      borrower_contact TEXT DEFAULT '',
      purpose TEXT DEFAULT '',
      loan_date TEXT NOT NULL,
      due_date TEXT NOT NULL,
      returned_at TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'borrowed',
      notes TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS library_members (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      member_code TEXT NOT NULL UNIQUE,
      full_name TEXT NOT NULL,
      member_type TEXT DEFAULT 'Umum',
      department_or_class TEXT DEFAULT '',
      phone TEXT DEFAULT '',
      email TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'active',
      notes TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS library_loans (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      member_id INTEGER NOT NULL,
      member_code_snapshot TEXT DEFAULT '',
      member_name_snapshot TEXT DEFAULT '',
      book_id INTEGER,
      book_title_snapshot TEXT NOT NULL,
      book_barcode_snapshot TEXT DEFAULT '',
      loan_date TEXT NOT NULL,
      due_date TEXT NOT NULL,
      returned_at TEXT DEFAULT '',
      fine_amount INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'borrowed',
      notes TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      action TEXT NOT NULL,
      entity_type TEXT NOT NULL DEFAULT 'system',
      entity_summary TEXT NOT NULL DEFAULT '',
      actor_name TEXT NOT NULL DEFAULT '',
      details TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `)

  // Safe migrations for existing local databases created prior to v2.2.0
  const colStmt = database.prepare('PRAGMA table_info(books)')
  const existingCols = new Set<string>()
  try {
    while (colStmt.step()) {
      const row = colStmt.getAsObject()
      if (typeof row.name === 'string') {
        existingCols.add(row.name)
      }
    }
  } finally {
    colStmt.free()
  }

  if (!existingCols.has('custom_metadata')) {
    database.run("ALTER TABLE books ADD COLUMN custom_metadata TEXT NOT NULL DEFAULT '[]'")
  }
  if (!existingCols.has('subjects')) {
    database.run("ALTER TABLE books ADD COLUMN subjects TEXT NOT NULL DEFAULT ''")
  }
  if (!existingCols.has('gmd')) {
    database.run("ALTER TABLE books ADD COLUMN gmd TEXT NOT NULL DEFAULT 'Text'")
  }
  if (!existingCols.has('access_status')) {
    database.run("ALTER TABLE books ADD COLUMN access_status TEXT NOT NULL DEFAULT 'Umum'")
  }
  if (!existingCols.has('cartographic_meta')) {
    database.run("ALTER TABLE books ADD COLUMN cartographic_meta TEXT NOT NULL DEFAULT '{}'")
  }
}

export function persistDatabase(): void {
  if (!db || !dbFilePath) return
  const exported = db.export()
  const tempPath = `${dbFilePath}.tmp`
  writeFileSync(tempPath, Buffer.from(exported))
  renameSync(tempPath, dbFilePath)
}

export function getDatabase(): Database {
  if (!db) {
    throw new Error('Database has not been initialized.')
  }
  return db
}

export function closeDatabase(): void {
  if (!db) return
  persistDatabase()
  db.close()
  db = null
}

function getSettingRow(key: string): string | null {
  const database = getDatabase()
  const stmt = database.prepare('SELECT value FROM app_settings WHERE key = ?')
  stmt.bind([key])
  try {
    if (stmt.step()) {
      const row = stmt.getAsObject()
      return typeof row.value === 'string' ? row.value : null
    }
    return null
  } finally {
    stmt.free()
  }
}

function upsertSettingRow(key: string, value: string): void {
  const database = getDatabase()
  database.run(
    `INSERT INTO app_settings (key, value, updated_at)
     VALUES (?, ?, datetime('now'))
     ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')`,
    [key, value]
  )
}

export function getAppSettings(): AppSettings {
  const rawOnboarding = getSettingRow('onboardingCompleted')
  const rawInstalledModules = getSettingRow('installedModules')
  const rawModules = getSettingRow('enabledModules')
  const rawCirculation = getSettingRow('circulationEnabled')
  const rawTheme = getSettingRow('theme')
  const rawLanguage = getSettingRow('language')
  const rawSidebar = getSettingRow('sidebarCollapsed')
  const rawInstitution = getSettingRow('institutionName')
  const rawProfile = getSettingRow('userProfile')

  const onboardingCompleted =
    rawOnboarding !== null ? rawOnboarding === 'true' : DEFAULT_APP_SETTINGS.onboardingCompleted

  let enabledModules: ModuleId[] = DEFAULT_APP_SETTINGS.enabledModules
  if (rawModules) {
    try {
      const parsed: unknown = JSON.parse(rawModules)
      if (Array.isArray(parsed)) {
        enabledModules = parsed.filter(
          (item): item is ModuleId => item === 'library' || item === 'archives'
        )
      }
    } catch {
      enabledModules = DEFAULT_APP_SETTINGS.enabledModules
    }
  }

  let installedModules: ModuleId[] = DEFAULT_APP_SETTINGS.installedModules
  if (rawInstalledModules) {
    try {
      const parsed: unknown = JSON.parse(rawInstalledModules)
      if (Array.isArray(parsed)) {
        installedModules = parsed.filter(
          (item): item is ModuleId => item === 'library' || item === 'archives'
        )
      }
    } catch {
      installedModules = DEFAULT_APP_SETTINGS.installedModules
    }
  } else if (onboardingCompleted && enabledModules.length > 0) {
    // Migration fallback for existing local databases created before installedModules existed
    installedModules = [...enabledModules]
  }

  // Only installed modules can be enabled
  enabledModules = enabledModules.filter((m) => installedModules.includes(m))

  const theme: ThemeMode =
    rawTheme === 'light' || rawTheme === 'dark' || rawTheme === 'system'
      ? rawTheme
      : DEFAULT_APP_SETTINGS.theme

  const language: AppLanguage =
    rawLanguage === 'id' || rawLanguage === 'en' ? rawLanguage : DEFAULT_APP_SETTINGS.language

  let profile: UserProfile = {
    ...DEFAULT_USER_PROFILE,
    institutionName: rawInstitution ?? ''
  }

  if (rawProfile) {
    try {
      const parsed: unknown = JSON.parse(rawProfile)
      if (typeof parsed === 'object' && parsed !== null) {
        const obj = parsed as Partial<UserProfile>
        profile = {
          ...DEFAULT_USER_PROFILE,
          ...obj,
          institutionName: obj.institutionName ?? rawInstitution ?? ''
        }
      }
    } catch {
      // keep default profile fallback
    }
  }

  const effectiveInstitution = profile.institutionName || rawInstitution || ''

  return {
    onboardingCompleted,
    installedModules,
    enabledModules,
    circulationEnabled:
      rawCirculation !== null
        ? rawCirculation === 'true'
        : DEFAULT_APP_SETTINGS.circulationEnabled,
    theme,
    language,
    sidebarCollapsed:
      rawSidebar !== null ? rawSidebar === 'true' : DEFAULT_APP_SETTINGS.sidebarCollapsed,
    institutionName: effectiveInstitution,
    profile: { ...profile, institutionName: effectiveInstitution }
  }
}

export function saveAppSettings(partial: Partial<AppSettings>): AppSettings {
  const current = getAppSettings()
  const mergedProfile: UserProfile = {
    ...current.profile,
    ...(partial.profile ?? {})
  }

  if (typeof partial.institutionName === 'string' && partial.profile === undefined) {
    mergedProfile.institutionName = partial.institutionName
  }

  const syncedInstitution = mergedProfile.institutionName.trim()
  mergedProfile.institutionName = syncedInstitution

  const nextInstalled = partial.installedModules ?? current.installedModules
  const nextEnabled = (partial.enabledModules ?? current.enabledModules).filter((m) =>
    nextInstalled.includes(m)
  )

  const next: AppSettings = {
    ...current,
    ...partial,
    installedModules: nextInstalled,
    enabledModules: nextEnabled,
    institutionName: syncedInstitution,
    profile: mergedProfile
  }

  upsertSettingRow('onboardingCompleted', String(next.onboardingCompleted))
  upsertSettingRow('installedModules', JSON.stringify(next.installedModules))
  upsertSettingRow('enabledModules', JSON.stringify(next.enabledModules))
  upsertSettingRow('circulationEnabled', String(next.circulationEnabled))
  upsertSettingRow('theme', next.theme)
  upsertSettingRow('language', next.language)
  upsertSettingRow('sidebarCollapsed', String(next.sidebarCollapsed))
  upsertSettingRow('institutionName', next.institutionName)
  upsertSettingRow('userProfile', JSON.stringify(next.profile))

  persistDatabase()
  return next
}

function getTableCount(tableName: 'books' | 'archives'): number {
  const database = getDatabase()
  const stmt = database.prepare(`SELECT COUNT(*) as total FROM ${tableName}`)
  try {
    if (stmt.step()) {
      const row = stmt.getAsObject()
      return typeof row.total === 'number' ? row.total : 0
    }
    return 0
  } finally {
    stmt.free()
  }
}

export function getDatabaseInfo(): DatabaseInfo {
  return {
    dbPath: dbFilePath,
    booksCount: getTableCount('books'),
    archivesCount: getTableCount('archives')
  }
}

function queryCountOnDatabase(database: Database, tableName: 'books' | 'archives'): number {
  const stmt = database.prepare(`SELECT COUNT(*) as total FROM ${tableName}`)
  try {
    if (stmt.step()) {
      const row = stmt.getAsObject()
      return typeof row.total === 'number' ? row.total : Number(row.total ?? 0)
    }
    return 0
  } finally {
    stmt.free()
  }
}

function validateBackupBuffer(buffer: Buffer): { booksCount: number; archivesCount: number } {
  if (!sqlJs) {
    throw new Error('Mesin SQLite belum siap.')
  }

  let tempDb: Database | null = null
  try {
    tempDb = new sqlJs.Database(buffer)

    const requiredTables = ['books', 'archives', 'app_settings']
    const foundTables = new Set<string>()
    const tableStmt = tempDb.prepare("SELECT name FROM sqlite_master WHERE type = 'table'")
    try {
      while (tableStmt.step()) {
        const row = tableStmt.getAsObject()
        if (typeof row.name === 'string') {
          foundTables.add(row.name)
        }
      }
    } finally {
      tableStmt.free()
    }

    const missing = requiredTables.filter((tbl) => !foundTables.has(tbl))
    if (missing.length > 0) {
      throw new Error(
        `File bukan database LA Studio yang valid (tabel tidak ditemukan: ${missing.join(', ')}).`
      )
    }

    const booksCount = queryCountOnDatabase(tempDb, 'books')
    const archivesCount = queryCountOnDatabase(tempDb, 'archives')
    return { booksCount, archivesCount }
  } catch (error) {
    if (error instanceof Error && error.message.includes('File bukan database LA Studio')) {
      throw error
    }
    throw new Error(
      'File backup tidak valid atau rusak. Pastikan Anda memilih file .sqlite hasil backup LA Studio.'
    )
  } finally {
    if (tempDb) {
      tempDb.close()
    }
  }
}

export function exportDatabaseBackup(targetPath: string): DatabaseBackupResult {
  if (!db || !dbFilePath) {
    throw new Error('Database belum siap untuk dibackup.')
  }
  persistDatabase()
  copyFileSync(dbFilePath, targetPath)
  const stat = statSync(targetPath)
  return {
    filePath: targetPath,
    sizeBytes: stat.size,
    booksCount: getTableCount('books'),
    archivesCount: getTableCount('archives')
  }
}

export function inspectBackupDatabase(backupPath: string): DatabaseRestorePreview {
  if (!existsSync(backupPath)) {
    throw new Error('File backup tidak ditemukan.')
  }
  const buffer = readFileSync(backupPath)
  const { booksCount, archivesCount } = validateBackupBuffer(buffer)
  const stat = statSync(backupPath)
  return {
    filePath: backupPath,
    fileName: basename(backupPath),
    sizeBytes: stat.size,
    booksCount,
    archivesCount
  }
}

export function restoreDatabaseFromFile(backupPath: string): DatabaseRestoreResult {
  if (!sqlJs || !dbFilePath) {
    throw new Error('Database belum diinisialisasi.')
  }
  if (!existsSync(backupPath)) {
    throw new Error('File backup tidak ditemukan.')
  }

  const buffer = readFileSync(backupPath)
  // Validate again before touching active database
  validateBackupBuffer(buffer)

  // Save current state and create .bak safety copy before replacing
  persistDatabase()
  const safetyBackupPath = `${dbFilePath}.bak`
  if (existsSync(dbFilePath)) {
    copyFileSync(dbFilePath, safetyBackupPath)
  }

  // Open restored database, run schema migrations for older versions, and swap active handle
  const nextDb = new sqlJs.Database(buffer)
  try {
    runMigrations(nextDb)
  } catch (error) {
    nextDb.close()
    throw error
  }

  if (db) {
    db.close()
  }
  db = nextDb
  persistDatabase()

  return {
    backupCopyPath: safetyBackupPath,
    booksCount: getTableCount('books'),
    archivesCount: getTableCount('archives')
  }
}

export function getWorkspacesState(): WorkspacesState {
  return readWorkspacesState()
}

export function switchWorkspaceById(workspaceId: string): WorkspacesState {
  const state = readWorkspacesState()
  const target = state.workspaces.find((w) => w.id === workspaceId)
  if (!target) {
    throw new Error('Workspace tidak ditemukan.')
  }

  if (state.activeWorkspaceId === target.id && db) {
    return state
  }

  // Persist and close current database cleanly before switching
  closeDatabase()

  const nextState: WorkspacesState = {
    ...state,
    activeWorkspaceId: target.id
  }
  writeWorkspacesState(nextState)
  openWorkspaceDatabase(resolveWorkspaceDbPath(target))
  return nextState
}

export function createNewWorkspace(name: string, description = ''): WorkspacesState {
  const trimmedName = name.trim()
  if (!trimmedName) {
    throw new Error('Nama workspace wajib diisi.')
  }

  const state = readWorkspacesState()
  const slug = trimmedName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 32)
  const shortId = Math.random().toString(36).slice(2, 7)
  const id = `ws-${slug || 'proyek'}-${shortId}`
  const dbFileName = `${id}.sqlite`

  // Carry over user's onboarding/module/theme/profile settings so they don't re-onboard
  const currentSettings = db ? getAppSettings() : DEFAULT_APP_SETTINGS

  const newWs: WorkspaceInfo = {
    id,
    name: trimmedName,
    description: description.trim(),
    dbFileName,
    createdAt: new Date().toISOString()
  }

  const nextState: WorkspacesState = {
    activeWorkspaceId: newWs.id,
    workspaces: [...state.workspaces, newWs]
  }

  closeDatabase()
  writeWorkspacesState(nextState)
  openWorkspaceDatabase(resolveWorkspaceDbPath(newWs))
  saveAppSettings({
    onboardingCompleted: currentSettings.onboardingCompleted,
    installedModules: currentSettings.installedModules,
    enabledModules: currentSettings.enabledModules,
    theme: currentSettings.theme,
    language: currentSettings.language,
    sidebarCollapsed: currentSettings.sidebarCollapsed,
    institutionName: currentSettings.institutionName,
    profile: currentSettings.profile
  })

  return nextState
}

export function deleteWorkspaceById(workspaceId: string): WorkspacesState {
  if (workspaceId === 'default') {
    throw new Error('Workspace Utama tidak dapat dihapus.')
  }
  const state = readWorkspacesState()
  const target = state.workspaces.find((w) => w.id === workspaceId)
  if (!target) {
    throw new Error('Workspace tidak ditemukan.')
  }

  const wasActive = state.activeWorkspaceId === workspaceId
  if (wasActive) {
    closeDatabase()
  }

  const targetPath = resolveWorkspaceDbPath(target)
  if (existsSync(targetPath)) {
    unlinkSync(targetPath)
  }

  const remaining = state.workspaces.filter((w) => w.id !== workspaceId)
  const nextActiveId = wasActive ? 'default' : state.activeWorkspaceId
  const nextState: WorkspacesState = {
    activeWorkspaceId: nextActiveId,
    workspaces: remaining
  }
  writeWorkspacesState(nextState)

  if (wasActive) {
    const fallbackWs = remaining.find((w) => w.id === nextActiveId) ?? remaining[0]
    openWorkspaceDatabase(resolveWorkspaceDbPath(fallbackWs))
  }

  return nextState
}

import { app } from 'electron'
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'fs'
import { createRequire } from 'module'
import { dirname, join } from 'path'
import initSqlJs, { type Database } from 'sql.js'
import {
  DEFAULT_APP_SETTINGS,
  DEFAULT_USER_PROFILE,
  type AppLanguage,
  type AppSettings,
  type DatabaseInfo,
  type ModuleId,
  type ThemeMode,
  type UserProfile
} from '../../shared/types'

const require = createRequire(import.meta.url)

let db: Database | null = null
let dbFilePath = ''

export async function initDatabase(): Promise<void> {
  if (db) return

  const wasmPath = require.resolve('sql.js/dist/sql-wasm.wasm')
  const SQL = await initSqlJs({
    locateFile: () => wasmPath
  })

  const userDataDir = app.getPath('userData')
  dbFilePath = join(userDataDir, 'la-studio.sqlite')

  const parentDir = dirname(dbFilePath)
  if (!existsSync(parentDir)) {
    mkdirSync(parentDir, { recursive: true })
  }

  if (existsSync(dbFilePath)) {
    const fileBuffer = readFileSync(dbFilePath)
    db = new SQL.Database(fileBuffer)
  } else {
    db = new SQL.Database()
  }

  runMigrations(db)
  persistDatabase()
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
  `)

  // Safe migration for existing local databases created before custom_metadata existed
  const colStmt = database.prepare('PRAGMA table_info(books)')
  let hasCustomMetadata = false
  try {
    while (colStmt.step()) {
      const row = colStmt.getAsObject()
      if (row.name === 'custom_metadata') {
        hasCustomMetadata = true
        break
      }
    }
  } finally {
    colStmt.free()
  }

  if (!hasCustomMetadata) {
    database.run("ALTER TABLE books ADD COLUMN custom_metadata TEXT NOT NULL DEFAULT '[]'")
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

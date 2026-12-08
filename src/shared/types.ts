export interface IpcResponse<T> {
  success: boolean
  data: T | null
  message: string
}

export type ModuleId = 'library' | 'archives'

export type ThemeMode = 'light' | 'dark' | 'system'

export type AppLanguage = 'id' | 'en'

export type RouteId =
  | 'hub'
  | 'library-catalog'
  | 'library-labels'
  | 'library-stock-opname'
  | 'archives-list'
  | 'archives-labels'
  | 'renamer'
  | 'pdf-toolkit'
  | 'profile'
  | 'modules'
  | 'settings'

export type InstitutionType =
  | 'Sekolah'
  | 'Universitas'
  | 'Instansi Pemerintah'
  | 'Perusahaan / Swasta'
  | 'Perpustakaan Umum / Komunitas'
  | 'Pribadi / Lainnya'

export interface UserProfile {
  fullName: string
  roleTitle: string
  employeeId: string
  email: string
  institutionName: string
  institutionType: InstitutionType
  unitName: string
  city: string
  avatarDataUrl: string
  institutionLogoDataUrl: string
}

export interface AppSettings {
  onboardingCompleted: boolean
  installedModules: ModuleId[]
  enabledModules: ModuleId[]
  theme: ThemeMode
  language: AppLanguage
  sidebarCollapsed: boolean
  institutionName: string
  profile: UserProfile
}

export interface ModuleDownloadResult {
  moduleId: ModuleId
  version: string
  installedAt: string
  sizeBytes: number
  settings: AppSettings
}

export interface DatabaseInfo {
  dbPath: string
  booksCount: number
  archivesCount: number
}

export interface DatabaseBackupResult {
  filePath: string
  sizeBytes: number
  booksCount: number
  archivesCount: number
}

export interface DatabaseRestorePreview {
  filePath: string
  fileName: string
  sizeBytes: number
  booksCount: number
  archivesCount: number
}

export interface DatabaseRestoreResult {
  backupCopyPath: string
  booksCount: number
  archivesCount: number
}

export interface CustomMetadataField {
  key: string
  value: string
}

export interface BookRecord {
  id: number
  isbn: string
  title: string
  author: string
  publisher: string
  publishYear: string
  ddcClass: string
  callNumber: string
  barcode: string
  copies: number
  notes: string
  customMetadata: CustomMetadataField[]
  createdAt: string
  updatedAt: string
}

export interface BookInput {
  isbn: string
  title: string
  author: string
  publisher: string
  publishYear: string
  ddcClass: string
  callNumber: string
  barcode: string
  copies: number
  notes: string
  customMetadata: CustomMetadataField[]
}

export interface IsbnLookupResult {
  isbn: string
  title: string
  author: string
  publisher: string
  publishYear: string
  source: 'Google Books' | 'OpenLibrary'
}

export type BookExportFormat = 'slims-csv' | 'excel-csv' | 'inlislite-csv' | 'marc21-mrk'

export type BatchDuplicateMode = 'increment-copies' | 'skip' | 'allow'

export interface BatchIsbnLookupItem {
  isbn: string
  found: boolean
  title: string
  author: string
  publisher: string
  publishYear: string
  source: 'Google Books' | 'OpenLibrary' | 'Manual'
  existsInCatalog: boolean
  message: string
}

export interface BatchIsbnProgress {
  completed: number
  total: number
  currentIsbn: string
  item: BatchIsbnLookupItem
}

export interface BatchBookSaveResult {
  insertedCount: number
  incrementedCount: number
  skippedCount: number
  invalidCount: number
}

export type StockOpnameSessionStatus = 'active' | 'completed'
export type StockOpnameItemStatus = 'found' | 'missing' | 'damaged' | 'unregistered'

export interface StockOpnameSession {
  id: number
  name: string
  notes: string
  status: StockOpnameSessionStatus
  totalBooks: number
  foundCount: number
  missingCount: number
  damagedCount: number
  unregisteredCount: number
  createdAt: string
  updatedAt: string
}

export interface StockOpnameItem {
  id: number
  sessionId: number
  bookId: number | null
  barcode: string
  titleSnapshot: string
  callNumberSnapshot: string
  status: StockOpnameItemStatus
  scannedAt: string
  notes: string
}

export interface StockOpnameScanResult {
  outcome: 'found' | 'already-scanned' | 'unregistered'
  item: StockOpnameItem
  message: string
}

export interface ArchiveAttachment {
  id: number
  archiveId: number
  filePath: string
  fileName: string
  sizeBytes: number
  createdAt: string
}

export interface RenamePresetRecord {
  id: number
  label: string
  pattern: string
  customCode: string
  createdAt: string
  updatedAt: string
}

export interface PdfFileEntry {
  filePath: string
  fileName: string
  sizeBytes: number
  pageCount: number
}

export interface ImageFileEntry {
  filePath: string
  fileName: string
  sizeBytes: number
  extension: string
}

export type PdfPageSizePreset = 'a4' | 'f4' | 'original'
export type PdfOrientation = 'portrait' | 'landscape'

export interface PdfOperationResult {
  outputPaths: string[]
  outputFiles: RenamerFileEntry[]
  totalPages: number
  originalBytes?: number
  outputBytes?: number
}

export interface WorkspaceInfo {
  id: string
  name: string
  description: string
  dbFileName: string
  createdAt: string
}

export interface WorkspacesState {
  activeWorkspaceId: string
  workspaces: WorkspaceInfo[]
}

export interface ExportResult {
  filePath: string
  rowCount: number
}

export interface ParsedCsvFile {
  filePath: string
  fileName: string
  delimiter: ',' | ';'
  headers: string[]
  rows: string[][]
}

export interface BulkImportResult {
  importedCount: number
  skippedDuplicates: number
  invalidCount: number
}

export interface DdcDictionaryEntry {
  id: number
  code: string
  label: string
  examples: string
  createdAt: string
  updatedAt: string
}

export interface DdcDictionaryInput {
  code: string
  label: string
  examples: string
}

export interface JraDictionaryEntry {
  id: number
  classificationCode: string
  seriesName: string
  retentionActive: number
  retentionInactive: number
  finalAction: ArchiveFinalAction
  notes: string
  createdAt: string
  updatedAt: string
}

export interface JraDictionaryInput {
  classificationCode: string
  seriesName: string
  retentionActive: number
  retentionInactive: number
  finalAction: ArchiveFinalAction
  notes: string
}

export interface PdfExportPayload {
  html: string
  defaultFileName: string
  landscape?: boolean
  preferCssPageSize?: boolean
  zeroMargins?: boolean
}

export interface PdfExportResult {
  filePath: string
}

export type ArchiveDevelopmentLevel = 'Asli' | 'Copy' | 'Salinan' | 'Tembusan' | 'Asli & Copy'

export type ArchiveFinalAction = 'Musnah' | 'Permanen' | 'Dinilai Kembali'

export interface ArchiveRecord {
  id: number
  archiveCode: string
  classificationCode: string
  description: string
  year: number
  itemCount: number
  developmentLevel: ArchiveDevelopmentLevel
  boxNumber: string
  folderNumber: string
  rackLocation: string
  retentionActive: number
  retentionInactive: number
  finalAction: ArchiveFinalAction
  notes: string
  createdAt: string
  updatedAt: string
}

export interface ArchiveInput {
  archiveCode: string
  classificationCode: string
  description: string
  year: number
  itemCount: number
  developmentLevel: ArchiveDevelopmentLevel
  boxNumber: string
  folderNumber: string
  rackLocation: string
  retentionActive: number
  retentionInactive: number
  finalAction: ArchiveFinalAction
  notes: string
}

export interface RenamerFileEntry {
  fullPath: string
  directory: string
  originalName: string
  baseName: string
  extension: string
  sizeBytes: number
}

export interface RenamePair {
  oldPath: string
  newPath: string
}

export interface RenameExecutionResult {
  renamedPairs: RenamePair[]
  count: number
}

export const DEFAULT_USER_PROFILE: UserProfile = {
  fullName: '',
  roleTitle: '',
  employeeId: '',
  email: '',
  institutionName: '',
  institutionType: 'Instansi Pemerintah',
  unitName: '',
  city: '',
  avatarDataUrl: '',
  institutionLogoDataUrl: ''
}

export const DEFAULT_APP_SETTINGS: AppSettings = {
  onboardingCompleted: false,
  installedModules: [],
  enabledModules: [],
  theme: 'light',
  language: 'id',
  sidebarCollapsed: false,
  institutionName: '',
  profile: DEFAULT_USER_PROFILE
}

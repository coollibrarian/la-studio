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
  | 'archives-list'
  | 'archives-labels'
  | 'renamer'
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

export type BookExportFormat = 'slims-csv' | 'excel-csv'

export interface ExportResult {
  filePath: string
  rowCount: number
}

export interface PdfExportPayload {
  html: string
  defaultFileName: string
  landscape?: boolean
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

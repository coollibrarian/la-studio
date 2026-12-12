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
  | 'library-circulation'
  | 'library-stats'
  | 'archives-list'
  | 'archives-labels'
  | 'archives-loans'
  | 'archives-depot'
  | 'renamer'
  | 'pdf-toolkit'
  | 'team-sync'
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

export interface UserSocialLinks {
  linkedin: string
  facebook: string
  instagram: string
  tiktok: string
  x: string
  whatsapp: string
}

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
  socialLinks?: UserSocialLinks
}

export interface AppSettings {
  onboardingCompleted: boolean
  installedModules: ModuleId[]
  enabledModules: ModuleId[]
  circulationEnabled: boolean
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

export type BookGmd =
  | 'Text'
  | 'Cartographic Material'
  | 'Technical Report'
  | 'Electronic Resource'
  | 'Serial'

export type BookAccessStatus = 'Umum' | 'Baca di Tempat' | 'Terbatas'

export interface CartographicMeta {
  sheetNumber: string
  scale: string
  projection: string
  region: string
  storageLocation: string
}

export const EMPTY_CARTOGRAPHIC_META: CartographicMeta = {
  sheetNumber: '',
  scale: '',
  projection: '',
  region: '',
  storageLocation: ''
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
  subjects: string
  gmd: BookGmd
  accessStatus: BookAccessStatus
  cartographicMeta: CartographicMeta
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
  subjects?: string
  gmd?: BookGmd
  accessStatus?: BookAccessStatus
  cartographicMeta?: CartographicMeta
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
export type PdfWatermarkStyle = 'diagonal' | 'top-stamp'
export type PdfWatermarkColor = 'gray' | 'red' | 'blue'
export type PdfPageNumberPosition = 'bottom-center' | 'bottom-right' | 'top-right'
export type PdfPageNumberFormat = 'number-only' | 'of-total' | 'halaman-id' | 'page-en'
export type PdfRotationDegrees = 0 | 90 | 180 | 270

export interface PdfWatermarkPayload {
  filePath: string
  text: string
  opacity: number
  fontSize: number
  style: PdfWatermarkStyle
  color: PdfWatermarkColor
}

export interface PdfPageNumbersPayload {
  filePath: string
  position: PdfPageNumberPosition
  format: PdfPageNumberFormat
  startNumber: number
  fontSize: number
}

export interface PdfOrganizePayload {
  filePath: string
  rotateDegrees: PdfRotationDegrees
  rotatePagesText: string
  deletePagesText: string
}

export interface PdfOperationResult {
  outputPaths: string[]
  outputFiles: RenamerFileEntry[]
  totalPages: number
  originalBytes?: number
  outputBytes?: number
}

export type OcrLanguage = 'ind' | 'eng' | 'ind+eng'

export interface OcrExtractedFields {
  documentNumber: string
  year: number | null
  subject: string
}

export interface OcrRecognizeResult {
  filePath: string
  fileName: string
  sizeBytes: number
  language: OcrLanguage
  text: string
  confidence: number
  extractedFields: OcrExtractedFields
}

export interface OcrProgressEvent {
  status: string
  progress: number
}

export interface PendingOcrArchiveDraft {
  archiveCode: string
  description: string
  year: number
  notes: string
  attachment?: {
    filePath: string
    fileName: string
    sizeBytes: number
  }
}

export type SyncConflictStrategy = 'skip-existing' | 'overwrite-existing' | 'keep-both'

export interface SyncPackageMeta {
  schemaVersion: number
  exportedAt: string
  exportedBy: string
  institutionName: string
  workspaceName: string
}

export interface SyncConflictSample {
  key: string
  label: string
  localSummary: string
  incomingSummary: string
}

export interface SyncMergePreview {
  filePath: string
  fileName: string
  meta: SyncPackageMeta
  totalIncomingBooks: number
  newBooksCount: number
  conflictBooksCount: number
  sampleBookConflicts: SyncConflictSample[]
  totalIncomingArchives: number
  newArchivesCount: number
  conflictArchivesCount: number
  sampleArchiveConflicts: SyncConflictSample[]
  newDdcCount: number
  newJraCount: number
  newPresetsCount: number
}

export interface SyncMergeResult {
  booksInserted: number
  booksUpdated: number
  booksSkipped: number
  archivesInserted: number
  archivesUpdated: number
  archivesSkipped: number
  ddcInserted: number
  jraInserted: number
  presetsInserted: number
}

export interface SharedFolderSyncStatus {
  folderPath: string
  folderExists: boolean
  syncFileExists: boolean
  syncFileModifiedAt: string
  lastSyncedAt: string
  isLocked: boolean
  lockOwner: string
}

export type AuditEntityType = 'book' | 'archive' | 'sync' | 'system'

export interface AuditLogEntry {
  id: number
  action: string
  entityType: AuditEntityType
  entitySummary: string
  actorName: string
  details: string
  createdAt: string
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

export type ArchiveLoanStatus = 'borrowed' | 'returned'

export interface ArchiveLoanRecord {
  id: number
  archiveId: number
  archiveCodeSnapshot: string
  archiveDescSnapshot: string
  boxLocationSnapshot: string
  borrowerName: string
  borrowerUnit: string
  borrowerContact: string
  purpose: string
  loanDate: string
  dueDate: string
  returnedAt: string
  status: ArchiveLoanStatus
  notes: string
  createdAt: string
}

export interface ArchiveLoanInput {
  archiveId: number
  borrowerName: string
  borrowerUnit: string
  borrowerContact: string
  purpose: string
  loanDate: string
  dueDate: string
  notes: string
}

export type LibraryMemberStatus = 'active' | 'inactive'

export interface LibraryMemberRecord {
  id: number
  memberCode: string
  fullName: string
  memberType: string
  departmentOrClass: string
  phone: string
  email: string
  status: LibraryMemberStatus
  notes: string
  createdAt: string
  updatedAt: string
}

export interface LibraryMemberInput {
  memberCode: string
  fullName: string
  memberType: string
  departmentOrClass: string
  phone: string
  email: string
  status: LibraryMemberStatus
  notes: string
}

export type LibraryLoanStatus = 'borrowed' | 'returned'

export interface LibraryLoanRecord {
  id: number
  memberId: number
  memberCodeSnapshot: string
  memberNameSnapshot: string
  bookId: number | null
  bookTitleSnapshot: string
  bookBarcodeSnapshot: string
  loanDate: string
  dueDate: string
  returnedAt: string
  fineAmount: number
  status: LibraryLoanStatus
  notes: string
  createdAt: string
}

export interface LibraryLoanInput {
  memberId: number
  bookId: number | null
  bookTitleSnapshot: string
  bookBarcodeSnapshot: string
  loanDate: string
  dueDate: string
  notes: string
}

export const DEFAULT_USER_SOCIAL_LINKS: UserSocialLinks = {
  linkedin: '',
  facebook: '',
  instagram: '',
  tiktok: '',
  x: '',
  whatsapp: ''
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
  institutionLogoDataUrl: '',
  socialLinks: DEFAULT_USER_SOCIAL_LINKS
}

export const DEFAULT_APP_SETTINGS: AppSettings = {
  onboardingCompleted: false,
  installedModules: [],
  enabledModules: [],
  circulationEnabled: false,
  theme: 'light',
  language: 'id',
  sidebarCollapsed: false,
  institutionName: '',
  profile: DEFAULT_USER_PROFILE
}

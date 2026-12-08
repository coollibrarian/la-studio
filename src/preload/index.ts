import { contextBridge, ipcRenderer } from 'electron'
import type {
  AppSettings,
  ArchiveAttachment,
  ArchiveInput,
  ArchiveLoanInput,
  ArchiveLoanRecord,
  ArchiveRecord,
  AuditEntityType,
  AuditLogEntry,
  BatchBookSaveResult,
  BatchDuplicateMode,
  BatchIsbnLookupItem,
  BatchIsbnProgress,
  BookExportFormat,
  BookInput,
  BookRecord,
  BulkImportResult,
  DatabaseBackupResult,
  DatabaseInfo,
  DatabaseRestorePreview,
  DatabaseRestoreResult,
  DdcDictionaryEntry,
  DdcDictionaryInput,
  ExportResult,
  ImageFileEntry,
  IpcResponse,
  IsbnLookupResult,
  JraDictionaryEntry,
  JraDictionaryInput,
  LibraryLoanInput,
  LibraryLoanRecord,
  LibraryMemberInput,
  LibraryMemberRecord,
  ModuleDownloadResult,
  ModuleId,
  OcrLanguage,
  OcrProgressEvent,
  OcrRecognizeResult,
  ParsedCsvFile,
  PdfExportPayload,
  PdfExportResult,
  PdfFileEntry,
  PdfOperationResult,
  PdfOrganizePayload,
  PdfOrientation,
  PdfPageNumbersPayload,
  PdfPageSizePreset,
  PdfWatermarkPayload,
  RenameExecutionResult,
  RenamePair,
  RenamePresetRecord,
  RenamerFileEntry,
  SharedFolderSyncStatus,
  StockOpnameItem,
  StockOpnameItemStatus,
  StockOpnameScanResult,
  StockOpnameSession,
  StockOpnameSessionStatus,
  SyncConflictStrategy,
  SyncMergePreview,
  SyncMergeResult,
  WorkspacesState
} from '../shared/types'

export interface LaStudioApi {
  settings: {
    get: () => Promise<IpcResponse<AppSettings>>
    update: (partial: Partial<AppSettings>) => Promise<IpcResponse<AppSettings>>
  }
  modules: {
    download: (moduleId: ModuleId) => Promise<IpcResponse<ModuleDownloadResult>>
    uninstall: (moduleId: ModuleId) => Promise<IpcResponse<AppSettings>>
  }
  system: {
    getDbInfo: () => Promise<IpcResponse<DatabaseInfo>>
    exportPdf: (payload: PdfExportPayload) => Promise<IpcResponse<PdfExportResult>>
    backupDatabase: () => Promise<IpcResponse<DatabaseBackupResult>>
    pickRestoreDatabase: () => Promise<IpcResponse<DatabaseRestorePreview>>
    restoreDatabase: (filePath: string) => Promise<IpcResponse<DatabaseRestoreResult>>
    pickCsv: () => Promise<IpcResponse<ParsedCsvFile>>
  }
  workspaces: {
    list: () => Promise<IpcResponse<WorkspacesState>>
    create: (name: string, description?: string) => Promise<IpcResponse<WorkspacesState>>
    switchTo: (workspaceId: string) => Promise<IpcResponse<WorkspacesState>>
    delete: (workspaceId: string) => Promise<IpcResponse<WorkspacesState>>
  }
  library: {
    listBooks: (searchQuery?: string) => Promise<IpcResponse<BookRecord[]>>
    createBook: (input: BookInput) => Promise<IpcResponse<BookRecord>>
    updateBook: (id: number, input: BookInput) => Promise<IpcResponse<BookRecord>>
    deleteBook: (id: number) => Promise<IpcResponse<null>>
    lookupIsbn: (isbn: string) => Promise<IpcResponse<IsbnLookupResult>>
    exportBooks: (format: BookExportFormat) => Promise<IpcResponse<ExportResult>>
    bulkImportBooks: (
      items: BookInput[],
      skipDuplicates: boolean
    ) => Promise<IpcResponse<BulkImportResult>>
    downloadTemplate: () => Promise<IpcResponse<ExportResult>>
    batchLookupIsbn: (isbns: string[]) => Promise<IpcResponse<BatchIsbnLookupItem[]>>
    onBatchIsbnProgress: (callback: (progress: BatchIsbnProgress) => void) => () => void
    batchSaveBooks: (
      items: BookInput[],
      duplicateMode: BatchDuplicateMode
    ) => Promise<IpcResponse<BatchBookSaveResult>>
  }
  archives: {
    list: (searchQuery?: string) => Promise<IpcResponse<ArchiveRecord[]>>
    create: (input: ArchiveInput) => Promise<IpcResponse<ArchiveRecord>>
    update: (id: number, input: ArchiveInput) => Promise<IpcResponse<ArchiveRecord>>
    delete: (id: number) => Promise<IpcResponse<null>>
    exportCsv: () => Promise<IpcResponse<ExportResult>>
    exportSrikandiCsv: () => Promise<IpcResponse<ExportResult>>
    bulkImport: (
      items: ArchiveInput[],
      skipDuplicates: boolean
    ) => Promise<IpcResponse<BulkImportResult>>
    downloadTemplate: () => Promise<IpcResponse<ExportResult>>
    listAttachments: (archiveId: number) => Promise<IpcResponse<ArchiveAttachment[]>>
    listAllAttachments: () => Promise<IpcResponse<Record<number, ArchiveAttachment[]>>>
    pickAttachmentFiles: () => Promise<
      IpcResponse<Array<{ filePath: string; fileName: string; sizeBytes: number }>>
    >
    addAttachments: (
      archiveId: number,
      files: Array<{ filePath: string; fileName: string; sizeBytes: number }>
    ) => Promise<IpcResponse<ArchiveAttachment[]>>
    deleteAttachment: (attachmentId: number) => Promise<IpcResponse<null>>
    openAttachment: (filePath: string) => Promise<IpcResponse<null>>
  }
  renamer: {
    pickFiles: () => Promise<IpcResponse<RenamerFileEntry[]>>
    pickFolder: () => Promise<IpcResponse<RenamerFileEntry[]>>
    execute: (pairs: RenamePair[]) => Promise<IpcResponse<RenameExecutionResult>>
    listPresets: () => Promise<IpcResponse<RenamePresetRecord[]>>
    upsertPreset: (
      label: string,
      pattern: string,
      customCode: string
    ) => Promise<IpcResponse<RenamePresetRecord>>
    deletePreset: (id: number) => Promise<IpcResponse<null>>
  }
  pdfToolkit: {
    pickPdfs: (multi?: boolean) => Promise<IpcResponse<PdfFileEntry[]>>
    pickImages: () => Promise<IpcResponse<ImageFileEntry[]>>
    merge: (filePaths: string[]) => Promise<IpcResponse<PdfOperationResult>>
    split: (
      filePath: string,
      mode: 'ranges' | 'every-page',
      rangesText?: string
    ) => Promise<IpcResponse<PdfOperationResult>>
    imagesToPdf: (
      filePaths: string[],
      pageSize: PdfPageSizePreset,
      orientation: PdfOrientation
    ) => Promise<IpcResponse<PdfOperationResult>>
    compress: (filePath: string) => Promise<IpcResponse<PdfOperationResult>>
    watermark: (payload: PdfWatermarkPayload) => Promise<IpcResponse<PdfOperationResult>>
    pageNumbers: (payload: PdfPageNumbersPayload) => Promise<IpcResponse<PdfOperationResult>>
    organize: (payload: PdfOrganizePayload) => Promise<IpcResponse<PdfOperationResult>>
  }
  ocr: {
    pickImage: () => Promise<IpcResponse<ImageFileEntry>>
    recognize: (filePath: string, language: OcrLanguage) => Promise<IpcResponse<OcrRecognizeResult>>
    onProgress: (callback: (progress: OcrProgressEvent) => void) => () => void
    saveText: (text: string, defaultFileName: string) => Promise<IpcResponse<{ filePath: string }>>
  }
  teamSync: {
    exportPackage: () => Promise<
      IpcResponse<{ filePath: string; booksCount: number; archivesCount: number }>
    >
    pickPreview: () => Promise<IpcResponse<SyncMergePreview>>
    applyMerge: (
      filePath: string,
      strategy: SyncConflictStrategy
    ) => Promise<IpcResponse<SyncMergeResult>>
    getSharedStatus: () => Promise<IpcResponse<SharedFolderSyncStatus>>
    pickSharedFolder: () => Promise<IpcResponse<SharedFolderSyncStatus>>
    clearSharedFolder: () => Promise<IpcResponse<SharedFolderSyncStatus>>
    pushShared: () => Promise<IpcResponse<SharedFolderSyncStatus>>
    pullSharedPreview: () => Promise<IpcResponse<SyncMergePreview>>
  }
  audit: {
    list: (entityType?: AuditEntityType | 'all') => Promise<IpcResponse<AuditLogEntry[]>>
    clear: () => Promise<IpcResponse<null>>
    exportCsv: () => Promise<IpcResponse<ExportResult>>
  }
  dictionary: {
    listDdc: () => Promise<IpcResponse<DdcDictionaryEntry[]>>
    upsertDdc: (input: DdcDictionaryInput) => Promise<IpcResponse<DdcDictionaryEntry>>
    deleteDdc: (id: number) => Promise<IpcResponse<null>>
    clearDdc: () => Promise<IpcResponse<null>>
    importDdcCsv: () => Promise<IpcResponse<BulkImportResult>>
    downloadDdcTemplate: () => Promise<IpcResponse<ExportResult>>
    listJra: () => Promise<IpcResponse<JraDictionaryEntry[]>>
    upsertJra: (input: JraDictionaryInput) => Promise<IpcResponse<JraDictionaryEntry>>
    deleteJra: (id: number) => Promise<IpcResponse<null>>
    clearJra: () => Promise<IpcResponse<null>>
    importJraCsv: () => Promise<IpcResponse<BulkImportResult>>
    downloadJraTemplate: () => Promise<IpcResponse<ExportResult>>
  }
  stockOpname: {
    listSessions: () => Promise<IpcResponse<StockOpnameSession[]>>
    createSession: (name: string, notes?: string) => Promise<IpcResponse<StockOpnameSession>>
    updateSessionStatus: (
      sessionId: number,
      status: StockOpnameSessionStatus
    ) => Promise<IpcResponse<null>>
    deleteSession: (sessionId: number) => Promise<IpcResponse<null>>
    listItems: (sessionId: number) => Promise<IpcResponse<StockOpnameItem[]>>
    scanBarcode: (
      sessionId: number,
      barcode: string,
      markDamaged?: boolean
    ) => Promise<IpcResponse<StockOpnameScanResult>>
    updateItemStatus: (
      itemId: number,
      status: StockOpnameItemStatus,
      notes?: string
    ) => Promise<IpcResponse<null>>
    exportCsv: (sessionId: number, sessionName: string) => Promise<IpcResponse<ExportResult>>
  }
  archiveLoans: {
    list: () => Promise<IpcResponse<ArchiveLoanRecord[]>>
    create: (input: ArchiveLoanInput) => Promise<IpcResponse<ArchiveLoanRecord>>
    markReturned: (id: number) => Promise<IpcResponse<null>>
    delete: (id: number) => Promise<IpcResponse<null>>
  }
  circulation: {
    listMembers: (searchQuery?: string) => Promise<IpcResponse<LibraryMemberRecord[]>>
    createMember: (input: LibraryMemberInput) => Promise<IpcResponse<LibraryMemberRecord>>
    updateMember: (
      id: number,
      input: LibraryMemberInput
    ) => Promise<IpcResponse<LibraryMemberRecord>>
    deleteMember: (id: number) => Promise<IpcResponse<null>>
    listLoans: () => Promise<IpcResponse<LibraryLoanRecord[]>>
    createLoan: (input: LibraryLoanInput) => Promise<IpcResponse<LibraryLoanRecord>>
    markLoanReturned: (id: number, fineAmount: number) => Promise<IpcResponse<null>>
    deleteLoan: (id: number) => Promise<IpcResponse<null>>
  }
  windowControls: {
    getState: () => Promise<{ isMaximized: boolean; isFullScreen: boolean }>
    minimize: () => Promise<void>
    toggleMaximize: () => Promise<{ isMaximized: boolean; isFullScreen: boolean }>
    toggleFullscreen: () => Promise<{ isMaximized: boolean; isFullScreen: boolean }>
    close: () => Promise<void>
    onStateChanged: (
      callback: (state: { isMaximized: boolean; isFullScreen: boolean }) => void
    ) => () => void
  }
}

const api: LaStudioApi = {
  settings: {
    get: () => ipcRenderer.invoke('settings:get'),
    update: (partial) => ipcRenderer.invoke('settings:update', partial)
  },
  modules: {
    download: (moduleId) => ipcRenderer.invoke('modules:download', moduleId),
    uninstall: (moduleId) => ipcRenderer.invoke('modules:uninstall', moduleId)
  },
  system: {
    getDbInfo: () => ipcRenderer.invoke('system:db-info'),
    exportPdf: (payload) => ipcRenderer.invoke('system:export-pdf', payload),
    backupDatabase: () => ipcRenderer.invoke('system:db-backup'),
    pickRestoreDatabase: () => ipcRenderer.invoke('system:db-pick-restore'),
    restoreDatabase: (filePath) => ipcRenderer.invoke('system:db-restore', filePath),
    pickCsv: () => ipcRenderer.invoke('system:pick-csv')
  },
  workspaces: {
    list: () => ipcRenderer.invoke('workspaces:list'),
    create: (name, description) =>
      ipcRenderer.invoke('workspaces:create', { name, description }),
    switchTo: (workspaceId) => ipcRenderer.invoke('workspaces:switch', workspaceId),
    delete: (workspaceId) => ipcRenderer.invoke('workspaces:delete', workspaceId)
  },
  library: {
    listBooks: (searchQuery) => ipcRenderer.invoke('library:books:list', searchQuery),
    createBook: (input) => ipcRenderer.invoke('library:books:create', input),
    updateBook: (id, input) => ipcRenderer.invoke('library:books:update', id, input),
    deleteBook: (id) => ipcRenderer.invoke('library:books:delete', id),
    lookupIsbn: (isbn) => ipcRenderer.invoke('library:books:lookup-isbn', isbn),
    exportBooks: (format) => ipcRenderer.invoke('library:books:export', format),
    bulkImportBooks: (items, skipDuplicates) =>
      ipcRenderer.invoke('library:books:bulk-import', { items, skipDuplicates }),
    downloadTemplate: () => ipcRenderer.invoke('library:books:download-template'),
    batchLookupIsbn: (isbns) => ipcRenderer.invoke('library:books:batch-lookup-isbn', isbns),
    onBatchIsbnProgress: (callback) => {
      const listener = (_event: Electron.IpcRendererEvent, payload: BatchIsbnProgress): void => {
        callback(payload)
      }
      ipcRenderer.on('library:batch-isbn-progress', listener)
      return () => {
        ipcRenderer.removeListener('library:batch-isbn-progress', listener)
      }
    },
    batchSaveBooks: (items, duplicateMode) =>
      ipcRenderer.invoke('library:books:batch-save', { items, duplicateMode })
  },
  archives: {
    list: (searchQuery) => ipcRenderer.invoke('archives:list', searchQuery),
    create: (input) => ipcRenderer.invoke('archives:create', input),
    update: (id, input) => ipcRenderer.invoke('archives:update', id, input),
    delete: (id) => ipcRenderer.invoke('archives:delete', id),
    exportCsv: () => ipcRenderer.invoke('archives:export-csv'),
    exportSrikandiCsv: () => ipcRenderer.invoke('archives:export-srikandi-csv'),
    bulkImport: (items, skipDuplicates) =>
      ipcRenderer.invoke('archives:bulk-import', { items, skipDuplicates }),
    downloadTemplate: () => ipcRenderer.invoke('archives:download-template'),
    listAttachments: (archiveId) => ipcRenderer.invoke('archives:attachments:list', archiveId),
    listAllAttachments: () => ipcRenderer.invoke('archives:attachments:list-all'),
    pickAttachmentFiles: () => ipcRenderer.invoke('archives:attachments:pick'),
    addAttachments: (archiveId, files) =>
      ipcRenderer.invoke('archives:attachments:add', { archiveId, files }),
    deleteAttachment: (attachmentId) =>
      ipcRenderer.invoke('archives:attachments:delete', attachmentId),
    openAttachment: (filePath) => ipcRenderer.invoke('archives:attachments:open', filePath)
  },
  renamer: {
    pickFiles: () => ipcRenderer.invoke('renamer:pick-files'),
    pickFolder: () => ipcRenderer.invoke('renamer:pick-folder'),
    execute: (pairs) => ipcRenderer.invoke('renamer:execute', pairs),
    listPresets: () => ipcRenderer.invoke('renamer:presets:list'),
    upsertPreset: (label, pattern, customCode) =>
      ipcRenderer.invoke('renamer:presets:upsert', { label, pattern, customCode }),
    deletePreset: (id) => ipcRenderer.invoke('renamer:presets:delete', id)
  },
  pdfToolkit: {
    pickPdfs: (multi = true) => ipcRenderer.invoke('pdf-toolkit:pick-pdfs', multi),
    pickImages: () => ipcRenderer.invoke('pdf-toolkit:pick-images'),
    merge: (filePaths) => ipcRenderer.invoke('pdf-toolkit:merge', filePaths),
    split: (filePath, mode, rangesText) =>
      ipcRenderer.invoke('pdf-toolkit:split', { filePath, mode, rangesText }),
    imagesToPdf: (filePaths, pageSize, orientation) =>
      ipcRenderer.invoke('pdf-toolkit:images-to-pdf', { filePaths, pageSize, orientation }),
    compress: (filePath) => ipcRenderer.invoke('pdf-toolkit:compress', filePath),
    watermark: (payload) => ipcRenderer.invoke('pdf-toolkit:watermark', payload),
    pageNumbers: (payload) => ipcRenderer.invoke('pdf-toolkit:page-numbers', payload),
    organize: (payload) => ipcRenderer.invoke('pdf-toolkit:organize', payload)
  },
  ocr: {
    pickImage: () => ipcRenderer.invoke('ocr:pick-image'),
    recognize: (filePath, language) => ipcRenderer.invoke('ocr:recognize', { filePath, language }),
    onProgress: (callback) => {
      const listener = (_event: Electron.IpcRendererEvent, payload: OcrProgressEvent): void => {
        callback(payload)
      }
      ipcRenderer.on('ocr:progress', listener)
      return () => {
        ipcRenderer.removeListener('ocr:progress', listener)
      }
    },
    saveText: (text, defaultFileName) =>
      ipcRenderer.invoke('ocr:save-text', { text, defaultFileName })
  },
  teamSync: {
    exportPackage: () => ipcRenderer.invoke('team-sync:export'),
    pickPreview: () => ipcRenderer.invoke('team-sync:pick-preview'),
    applyMerge: (filePath, strategy) =>
      ipcRenderer.invoke('team-sync:apply-merge', { filePath, strategy }),
    getSharedStatus: () => ipcRenderer.invoke('team-sync:shared-status'),
    pickSharedFolder: () => ipcRenderer.invoke('team-sync:shared-pick-folder'),
    clearSharedFolder: () => ipcRenderer.invoke('team-sync:shared-clear-folder'),
    pushShared: () => ipcRenderer.invoke('team-sync:shared-push'),
    pullSharedPreview: () => ipcRenderer.invoke('team-sync:shared-pull-preview')
  },
  audit: {
    list: (entityType) => ipcRenderer.invoke('audit:list', entityType),
    clear: () => ipcRenderer.invoke('audit:clear'),
    exportCsv: () => ipcRenderer.invoke('audit:export-csv')
  },
  dictionary: {
    listDdc: () => ipcRenderer.invoke('dictionary:ddc:list'),
    upsertDdc: (input) => ipcRenderer.invoke('dictionary:ddc:upsert', input),
    deleteDdc: (id) => ipcRenderer.invoke('dictionary:ddc:delete', id),
    clearDdc: () => ipcRenderer.invoke('dictionary:ddc:clear'),
    importDdcCsv: () => ipcRenderer.invoke('dictionary:ddc:import-csv'),
    downloadDdcTemplate: () => ipcRenderer.invoke('dictionary:ddc:download-template'),
    listJra: () => ipcRenderer.invoke('dictionary:jra:list'),
    upsertJra: (input) => ipcRenderer.invoke('dictionary:jra:upsert', input),
    deleteJra: (id) => ipcRenderer.invoke('dictionary:jra:delete', id),
    clearJra: () => ipcRenderer.invoke('dictionary:jra:clear'),
    importJraCsv: () => ipcRenderer.invoke('dictionary:jra:import-csv'),
    downloadJraTemplate: () => ipcRenderer.invoke('dictionary:jra:download-template')
  },
  stockOpname: {
    listSessions: () => ipcRenderer.invoke('stock-opname:sessions:list'),
    createSession: (name, notes) =>
      ipcRenderer.invoke('stock-opname:sessions:create', { name, notes }),
    updateSessionStatus: (sessionId, status) =>
      ipcRenderer.invoke('stock-opname:sessions:update-status', { sessionId, status }),
    deleteSession: (sessionId) => ipcRenderer.invoke('stock-opname:sessions:delete', sessionId),
    listItems: (sessionId) => ipcRenderer.invoke('stock-opname:items:list', sessionId),
    scanBarcode: (sessionId, barcode, markDamaged) =>
      ipcRenderer.invoke('stock-opname:items:scan', { sessionId, barcode, markDamaged }),
    updateItemStatus: (itemId, status, notes) =>
      ipcRenderer.invoke('stock-opname:items:update-status', { itemId, status, notes }),
    exportCsv: (sessionId, sessionName) =>
      ipcRenderer.invoke('stock-opname:export-csv', { sessionId, sessionName })
  },
  archiveLoans: {
    list: () => ipcRenderer.invoke('archive-loans:list'),
    create: (input) => ipcRenderer.invoke('archive-loans:create', input),
    markReturned: (id) => ipcRenderer.invoke('archive-loans:return', id),
    delete: (id) => ipcRenderer.invoke('archive-loans:delete', id)
  },
  circulation: {
    listMembers: (searchQuery) => ipcRenderer.invoke('circulation:members:list', searchQuery),
    createMember: (input) => ipcRenderer.invoke('circulation:members:create', input),
    updateMember: (id, input) => ipcRenderer.invoke('circulation:members:update', id, input),
    deleteMember: (id) => ipcRenderer.invoke('circulation:members:delete', id),
    listLoans: () => ipcRenderer.invoke('circulation:loans:list'),
    createLoan: (input) => ipcRenderer.invoke('circulation:loans:create', input),
    markLoanReturned: (id, fineAmount) =>
      ipcRenderer.invoke('circulation:loans:return', { id, fineAmount }),
    deleteLoan: (id) => ipcRenderer.invoke('circulation:loans:delete', id)
  },
  windowControls: {
    getState: () => ipcRenderer.invoke('window:get-state'),
    minimize: () => ipcRenderer.invoke('window:minimize'),
    toggleMaximize: () => ipcRenderer.invoke('window:toggle-maximize'),
    toggleFullscreen: () => ipcRenderer.invoke('window:toggle-fullscreen'),
    close: () => ipcRenderer.invoke('window:close'),
    onStateChanged: (callback) => {
      const listener = (
        _event: Electron.IpcRendererEvent,
        state: { isMaximized: boolean; isFullScreen: boolean }
      ): void => {
        callback(state)
      }
      ipcRenderer.on('window:state-changed', listener)
      return () => {
        ipcRenderer.removeListener('window:state-changed', listener)
      }
    }
  }
}

if (process.contextIsolated) {
  contextBridge.exposeInMainWorld('laStudio', api)
}

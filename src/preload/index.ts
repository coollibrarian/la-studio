import { contextBridge, ipcRenderer } from 'electron'
import type {
  AppSettings,
  ArchiveInput,
  ArchiveRecord,
  BookExportFormat,
  BookInput,
  BookRecord,
  DatabaseInfo,
  ExportResult,
  IpcResponse,
  IsbnLookupResult,
  ModuleDownloadResult,
  ModuleId,
  PdfExportPayload,
  PdfExportResult,
  RenameExecutionResult,
  RenamePair,
  RenamerFileEntry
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
  }
  library: {
    listBooks: (searchQuery?: string) => Promise<IpcResponse<BookRecord[]>>
    createBook: (input: BookInput) => Promise<IpcResponse<BookRecord>>
    updateBook: (id: number, input: BookInput) => Promise<IpcResponse<BookRecord>>
    deleteBook: (id: number) => Promise<IpcResponse<null>>
    lookupIsbn: (isbn: string) => Promise<IpcResponse<IsbnLookupResult>>
    exportBooks: (format: BookExportFormat) => Promise<IpcResponse<ExportResult>>
  }
  archives: {
    list: (searchQuery?: string) => Promise<IpcResponse<ArchiveRecord[]>>
    create: (input: ArchiveInput) => Promise<IpcResponse<ArchiveRecord>>
    update: (id: number, input: ArchiveInput) => Promise<IpcResponse<ArchiveRecord>>
    delete: (id: number) => Promise<IpcResponse<null>>
    exportCsv: () => Promise<IpcResponse<ExportResult>>
  }
  renamer: {
    pickFiles: () => Promise<IpcResponse<RenamerFileEntry[]>>
    pickFolder: () => Promise<IpcResponse<RenamerFileEntry[]>>
    execute: (pairs: RenamePair[]) => Promise<IpcResponse<RenameExecutionResult>>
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
    exportPdf: (payload) => ipcRenderer.invoke('system:export-pdf', payload)
  },
  library: {
    listBooks: (searchQuery) => ipcRenderer.invoke('library:books:list', searchQuery),
    createBook: (input) => ipcRenderer.invoke('library:books:create', input),
    updateBook: (id, input) => ipcRenderer.invoke('library:books:update', id, input),
    deleteBook: (id) => ipcRenderer.invoke('library:books:delete', id),
    lookupIsbn: (isbn) => ipcRenderer.invoke('library:books:lookup-isbn', isbn),
    exportBooks: (format) => ipcRenderer.invoke('library:books:export', format)
  },
  archives: {
    list: (searchQuery) => ipcRenderer.invoke('archives:list', searchQuery),
    create: (input) => ipcRenderer.invoke('archives:create', input),
    update: (id, input) => ipcRenderer.invoke('archives:update', id, input),
    delete: (id) => ipcRenderer.invoke('archives:delete', id),
    exportCsv: () => ipcRenderer.invoke('archives:export-csv')
  },
  renamer: {
    pickFiles: () => ipcRenderer.invoke('renamer:pick-files'),
    pickFolder: () => ipcRenderer.invoke('renamer:pick-folder'),
    execute: (pairs) => ipcRenderer.invoke('renamer:execute', pairs)
  }
}

if (process.contextIsolated) {
  contextBridge.exposeInMainWorld('laStudio', api)
}

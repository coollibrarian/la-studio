import { app, BrowserWindow, shell } from 'electron'
import { existsSync } from 'fs'
import { join } from 'path'
import { electronApp, is, optimizer } from '@electron-toolkit/utils'
import { closeDatabase, initDatabase } from './db/database'
import { registerArchiveLoansIpc } from './ipc/archive-loans-ipc'
import { registerArchivesIpc } from './ipc/archives-ipc'
import { registerCirculationIpc } from './ipc/circulation-ipc'
import { registerDictionaryIpc } from './ipc/dictionary-ipc'
import { registerLibraryIpc } from './ipc/library-ipc'
import { registerModulesIpc } from './ipc/modules-ipc'
import { registerOcrIpc } from './ipc/ocr-ipc'
import { registerPdfToolkitIpc } from './ipc/pdf-toolkit-ipc'
import { registerPrintIpc } from './ipc/print-ipc'
import { registerRenamerIpc } from './ipc/renamer-ipc'
import { registerSettingsIpc } from './ipc/settings-ipc'
import { registerStockOpnameIpc } from './ipc/stock-opname-ipc'
import { registerTeamSyncIpc } from './ipc/team-sync-ipc'

function resolveAppIconPath(): string | undefined {
  const candidates = app.isPackaged
    ? [
        join(process.resourcesPath, 'resources', 'icon.ico'),
        join(process.resourcesPath, 'icon.ico'),
        join(process.resourcesPath, 'resources', 'icon.jpg'),
        join(process.resourcesPath, 'icon.jpg')
      ]
    : [
        join(__dirname, '../../resources/icon.ico'),
        join(__dirname, '../../resources/icon.jpg')
      ]

  return candidates.find((p) => existsSync(p))
}

function createWindow(): void {
  const iconPath = resolveAppIconPath()
  const mainWindow = new BrowserWindow({
    width: 1220,
    height: 780,
    minWidth: 960,
    minHeight: 640,
    show: false,
    autoHideMenuBar: true,
    ...(iconPath ? { icon: iconPath } : {}),
    title: 'LA Studio — Library and Archives Studio',
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false,
      contextIsolation: true,
      nodeIntegration: false
    }
  })

  mainWindow.on('ready-to-show', () => {
    mainWindow.show()
  })

  mainWindow.webContents.setWindowOpenHandler((details) => {
    void shell.openExternal(details.url)
    return { action: 'deny' }
  })

  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    void mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    void mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

app.whenReady().then(async () => {
  electronApp.setAppUserModelId('com.lastudio.app')

  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

  await initDatabase()
  registerSettingsIpc()
  registerModulesIpc()
  registerLibraryIpc()
  registerCirculationIpc()
  registerArchivesIpc()
  registerArchiveLoansIpc()
  registerDictionaryIpc()
  registerStockOpnameIpc()
  registerRenamerIpc()
  registerPdfToolkitIpc()
  registerOcrIpc()
  registerTeamSyncIpc()
  registerPrintIpc()
  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow()
    }
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

app.on('before-quit', () => {
  closeDatabase()
})

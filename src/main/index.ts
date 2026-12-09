import { app, BrowserWindow, ipcMain, shell } from 'electron'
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
        join(process.resourcesPath, 'resources', 'icon.png'),
        join(process.resourcesPath, 'icon.png')
      ]
    : [
        join(__dirname, '../../resources/icon.ico'),
        join(__dirname, '../../resources/icon.png')
      ]

  return candidates.find((p) => existsSync(p))
}

function getWindowState(win: BrowserWindow | null): { isMaximized: boolean; isFullScreen: boolean } {
  if (!win || win.isDestroyed()) {
    return { isMaximized: false, isFullScreen: false }
  }
  return {
    isMaximized: win.isMaximized(),
    isFullScreen: win.isFullScreen()
  }
}

function registerWindowControlsIpc(): void {
  ipcMain.handle('window:get-state', (event) => {
    const win = BrowserWindow.fromWebContents(event.sender)
    return getWindowState(win)
  })

  ipcMain.handle('window:minimize', (event) => {
    const win = BrowserWindow.fromWebContents(event.sender)
    if (win && !win.isDestroyed()) {
      win.minimize()
    }
  })

  ipcMain.handle('window:toggle-maximize', (event) => {
    const win = BrowserWindow.fromWebContents(event.sender)
    if (!win || win.isDestroyed()) return { isMaximized: false, isFullScreen: false }
    if (win.isFullScreen()) {
      win.setFullScreen(false)
    } else if (win.isMaximized()) {
      win.unmaximize()
    } else {
      win.maximize()
    }
    return getWindowState(win)
  })

  ipcMain.handle('window:toggle-fullscreen', (event) => {
    const win = BrowserWindow.fromWebContents(event.sender)
    if (!win || win.isDestroyed()) return { isMaximized: false, isFullScreen: false }
    win.setFullScreen(!win.isFullScreen())
    return getWindowState(win)
  })

  ipcMain.handle('window:close', (event) => {
    const win = BrowserWindow.fromWebContents(event.sender)
    if (win && !win.isDestroyed()) {
      win.close()
    }
  })
}

function createWindow(): void {
  const iconPath = resolveAppIconPath()
  const mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 960,
    minHeight: 640,
    frame: false,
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

  const emitWindowState = (): void => {
    if (!mainWindow.isDestroyed() && !mainWindow.webContents.isDestroyed()) {
      mainWindow.webContents.send('window:state-changed', getWindowState(mainWindow))
    }
  }

  mainWindow.on('maximize', emitWindowState)
  mainWindow.on('unmaximize', emitWindowState)
  mainWindow.on('enter-full-screen', emitWindowState)
  mainWindow.on('leave-full-screen', emitWindowState)

  mainWindow.on('ready-to-show', () => {
    mainWindow.maximize()
    mainWindow.show()
    emitWindowState()
  })

  // Security: only open http(s) links externally and block unexpected in-window navigation
  mainWindow.webContents.setWindowOpenHandler((details) => {
    if (/^https?:\/\//i.test(details.url)) {
      void shell.openExternal(details.url)
    }
    return { action: 'deny' }
  })

  mainWindow.webContents.on('will-navigate', (event, url) => {
    const devUrl = process.env['ELECTRON_RENDERER_URL']
    if (is.dev && devUrl && url.startsWith(devUrl)) return
    if (url.startsWith('file://')) return
    event.preventDefault()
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
  registerWindowControlsIpc()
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

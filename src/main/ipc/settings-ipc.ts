import { ipcMain } from 'electron'
import { getAppSettings, getDatabaseInfo, saveAppSettings } from '../db/database'
import type { AppSettings, DatabaseInfo, IpcResponse } from '../../shared/types'

export function registerSettingsIpc(): void {
  ipcMain.handle('settings:get', async (): Promise<IpcResponse<AppSettings>> => {
    try {
      const settings = getAppSettings()
      return { success: true, data: settings, message: 'Pengaturan berhasil dimuat.' }
    } catch (error) {
      return {
        success: false,
        data: null,
        message: error instanceof Error ? error.message : 'Gagal memuat pengaturan.'
      }
    }
  })

  ipcMain.handle(
    'settings:update',
    async (_event, partial: Partial<AppSettings>): Promise<IpcResponse<AppSettings>> => {
      try {
        const updated = saveAppSettings(partial)
        return { success: true, data: updated, message: 'Pengaturan berhasil disimpan.' }
      } catch (error) {
        return {
          success: false,
          data: null,
          message: error instanceof Error ? error.message : 'Gagal menyimpan pengaturan.'
        }
      }
    }
  )

  ipcMain.handle('system:db-info', async (): Promise<IpcResponse<DatabaseInfo>> => {
    try {
      const info = getDatabaseInfo()
      return { success: true, data: info, message: 'Info database berhasil dimuat.' }
    } catch (error) {
      return {
        success: false,
        data: null,
        message: error instanceof Error ? error.message : 'Gagal membaca info database.'
      }
    }
  })
}

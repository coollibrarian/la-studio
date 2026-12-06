import { app, ipcMain } from 'electron'
import { existsSync, mkdirSync, unlinkSync, writeFileSync } from 'fs'
import { join } from 'path'
import type {
  AppSettings,
  IpcResponse,
  ModuleDownloadResult,
  ModuleId
} from '../../shared/types'
import { getAppSettings, saveAppSettings } from '../db/database'

const MODULE_MANIFEST_BASE_URL =
  'https://raw.githubusercontent.com/coollibrarian/la-studio/main/modules'

interface RemoteModuleManifest {
  id?: string
  name?: string
  version?: string
}

function getModulesDir(): string {
  const dir = join(app.getPath('userData'), 'modules')
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true })
  }
  return dir
}

function getModuleDisplayName(moduleId: ModuleId): string {
  return moduleId === 'library' ? 'Modul Pustakawan' : 'Modul Arsiparis'
}

async function fetchModuleManifest(moduleId: ModuleId): Promise<{ raw: string; version: string }> {
  const url = `${MODULE_MANIFEST_BASE_URL}/${moduleId}-module.json`
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 15000)

  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: { 'Cache-Control': 'no-cache' }
    })
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`)
    }
    const raw = await response.text()
    const parsed = JSON.parse(raw) as RemoteModuleManifest
    if (parsed.id !== moduleId || typeof parsed.version !== 'string') {
      throw new Error('Format paket modul tidak valid.')
    }
    return { raw, version: parsed.version }
  } finally {
    clearTimeout(timer)
  }
}

export function registerModulesIpc(): void {
  ipcMain.handle(
    'modules:download',
    async (_event, moduleId: ModuleId): Promise<IpcResponse<ModuleDownloadResult>> => {
      if (moduleId !== 'library' && moduleId !== 'archives') {
        return { success: false, data: null, message: 'ID modul tidak dikenal.' }
      }

      try {
        const { raw, version } = await fetchModuleManifest(moduleId)
        const targetPath = join(getModulesDir(), `${moduleId}-module.json`)
        const payloadBuffer = Buffer.from(raw, 'utf-8')
        writeFileSync(targetPath, payloadBuffer)

        const current = getAppSettings()
        const installedModules: ModuleId[] = current.installedModules.includes(moduleId)
          ? current.installedModules
          : [...current.installedModules, moduleId]
        const enabledModules: ModuleId[] = current.enabledModules.includes(moduleId)
          ? current.enabledModules
          : [...current.enabledModules, moduleId]

        const updatedSettings = saveAppSettings({
          installedModules,
          enabledModules
        })

        return {
          success: true,
          data: {
            moduleId,
            version,
            installedAt: new Date().toISOString(),
            sizeBytes: payloadBuffer.byteLength,
            settings: updatedSettings
          },
          message: `${getModuleDisplayName(moduleId)} v${version} berhasil diunduh dan diaktifkan.`
        }
      } catch (error) {
        const detail = error instanceof Error ? error.message : ''
        const isOffline =
          detail.includes('fetch') ||
          detail.includes('abort') ||
          detail.includes('ENOTFOUND') ||
          detail.includes('ECONNREFUSED') ||
          detail.includes('network')

        return {
          success: false,
          data: null,
          message: isOffline
            ? `Gagal mengunduh ${getModuleDisplayName(moduleId)}. Pastikan perangkat terhubung ke internet lalu coba lagi.`
            : `Gagal mengunduh ${getModuleDisplayName(moduleId)} (${detail || 'kesalahan jaringan'}).`
        }
      }
    }
  )

  ipcMain.handle(
    'modules:uninstall',
    async (_event, moduleId: ModuleId): Promise<IpcResponse<AppSettings>> => {
      if (moduleId !== 'library' && moduleId !== 'archives') {
        return { success: false, data: null, message: 'ID modul tidak dikenal.' }
      }

      try {
        const targetPath = join(getModulesDir(), `${moduleId}-module.json`)
        if (existsSync(targetPath)) {
          unlinkSync(targetPath)
        }

        const current = getAppSettings()
        const installedModules = current.installedModules.filter((m) => m !== moduleId)
        const enabledModules = current.enabledModules.filter((m) => m !== moduleId)

        const updatedSettings = saveAppSettings({
          installedModules,
          enabledModules
        })

        return {
          success: true,
          data: updatedSettings,
          message: `${getModuleDisplayName(moduleId)} berhasil dihapus dari perangkat.`
        }
      } catch (error) {
        return {
          success: false,
          data: null,
          message:
            error instanceof Error
              ? error.message
              : `Gagal menghapus ${getModuleDisplayName(moduleId)}.`
        }
      }
    }
  )
}

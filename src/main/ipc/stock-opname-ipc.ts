import { dialog, ipcMain } from 'electron'
import { writeFileSync } from 'fs'
import type {
  ExportResult,
  IpcResponse,
  StockOpnameItem,
  StockOpnameItemStatus,
  StockOpnameScanResult,
  StockOpnameSession,
  StockOpnameSessionStatus
} from '../../shared/types'
import {
  createStockOpnameSession,
  deleteStockOpnameSession,
  listStockOpnameItems,
  listStockOpnameSessions,
  scanStockOpnameBarcode,
  updateStockOpnameItemStatus,
  updateStockOpnameSessionStatus
} from '../db/stock-opname-repo'

function escapeCsvCell(value: string | number): string {
  const str = String(value ?? '')
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`
  }
  return str
}

function statusLabel(status: StockOpnameItemStatus): string {
  if (status === 'found') return 'Ada di Rak'
  if (status === 'damaged') return 'Rusak'
  if (status === 'unregistered') return 'Tidak Terdaftar'
  return 'Belum Discan / Hilang'
}

export function registerStockOpnameIpc(): void {
  ipcMain.handle(
    'stock-opname:sessions:list',
    async (): Promise<IpcResponse<StockOpnameSession[]>> => {
      try {
        return {
          success: true,
          data: listStockOpnameSessions(),
          message: 'Daftar sesi stock opname berhasil dimuat.'
        }
      } catch (error) {
        return {
          success: false,
          data: null,
          message: error instanceof Error ? error.message : 'Gagal memuat sesi stock opname.'
        }
      }
    }
  )

  ipcMain.handle(
    'stock-opname:sessions:create',
    async (
      _event,
      payload: { name: string; notes?: string }
    ): Promise<IpcResponse<StockOpnameSession>> => {
      try {
        const created = createStockOpnameSession(payload.name, payload.notes ?? '')
        return {
          success: true,
          data: created,
          message: `Sesi "${created.name}" dibuat (${created.totalBooks} buku siap discan).`
        }
      } catch (error) {
        return {
          success: false,
          data: null,
          message: error instanceof Error ? error.message : 'Gagal membuat sesi stock opname.'
        }
      }
    }
  )

  ipcMain.handle(
    'stock-opname:sessions:update-status',
    async (
      _event,
      payload: { sessionId: number; status: StockOpnameSessionStatus }
    ): Promise<IpcResponse<null>> => {
      try {
        updateStockOpnameSessionStatus(payload.sessionId, payload.status)
        return { success: true, data: null, message: 'Status sesi berhasil diperbarui.' }
      } catch (error) {
        return {
          success: false,
          data: null,
          message: error instanceof Error ? error.message : 'Gagal memperbarui status sesi.'
        }
      }
    }
  )

  ipcMain.handle(
    'stock-opname:sessions:delete',
    async (_event, sessionId: number): Promise<IpcResponse<null>> => {
      try {
        deleteStockOpnameSession(sessionId)
        return { success: true, data: null, message: 'Sesi stock opname berhasil dihapus.' }
      } catch (error) {
        return {
          success: false,
          data: null,
          message: error instanceof Error ? error.message : 'Gagal menghapus sesi stock opname.'
        }
      }
    }
  )

  ipcMain.handle(
    'stock-opname:items:list',
    async (_event, sessionId: number): Promise<IpcResponse<StockOpnameItem[]>> => {
      try {
        return {
          success: true,
          data: listStockOpnameItems(sessionId),
          message: 'Item stock opname berhasil dimuat.'
        }
      } catch (error) {
        return {
          success: false,
          data: null,
          message: error instanceof Error ? error.message : 'Gagal memuat item stock opname.'
        }
      }
    }
  )

  ipcMain.handle(
    'stock-opname:items:scan',
    async (
      _event,
      payload: { sessionId: number; barcode: string; markDamaged?: boolean }
    ): Promise<IpcResponse<StockOpnameScanResult>> => {
      try {
        const result = scanStockOpnameBarcode(
          payload.sessionId,
          payload.barcode,
          Boolean(payload.markDamaged)
        )
        return { success: true, data: result, message: result.message }
      } catch (error) {
        return {
          success: false,
          data: null,
          message: error instanceof Error ? error.message : 'Gagal memproses scan barcode.'
        }
      }
    }
  )

  ipcMain.handle(
    'stock-opname:items:update-status',
    async (
      _event,
      payload: { itemId: number; status: StockOpnameItemStatus; notes?: string }
    ): Promise<IpcResponse<null>> => {
      try {
        updateStockOpnameItemStatus(payload.itemId, payload.status, payload.notes)
        return { success: true, data: null, message: 'Status item diperbarui.' }
      } catch (error) {
        return {
          success: false,
          data: null,
          message: error instanceof Error ? error.message : 'Gagal memperbarui status item.'
        }
      }
    }
  )

  ipcMain.handle(
    'stock-opname:export-csv',
    async (
      _event,
      payload: { sessionId: number; sessionName: string }
    ): Promise<IpcResponse<ExportResult>> => {
      try {
        const items = listStockOpnameItems(payload.sessionId)
        if (items.length === 0) {
          return { success: false, data: null, message: 'Belum ada data item untuk diekspor.' }
        }

        const dateStamp = new Date().toISOString().slice(0, 10)
        const safeName = payload.sessionName
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '')
        const saveResult = await dialog.showSaveDialog({
          title: 'Simpan Laporan Stock Opname (Excel CSV)',
          defaultPath: `laporan-stock-opname-${safeName || 'sesi'}-${dateStamp}.csv`,
          filters: [{ name: 'CSV File', extensions: ['csv'] }]
        })

        if (saveResult.canceled || !saveResult.filePath) {
          return { success: false, data: null, message: 'Ekspor dibatalkan.' }
        }

        const headers = [
          'No',
          'Barcode',
          'Nomor Panggil',
          'Judul Buku',
          'Status Inventarisasi',
          'Waktu Scan',
          'Catatan'
        ]
        const rows = items.map((item, idx) =>
          [
            idx + 1,
            item.barcode,
            item.callNumberSnapshot,
            item.titleSnapshot,
            statusLabel(item.status),
            item.scannedAt || '—',
            item.notes
          ]
            .map(escapeCsvCell)
            .join(',')
        )

        const content = '\uFEFF' + [headers.join(','), ...rows].join('\r\n')
        writeFileSync(saveResult.filePath, content, 'utf-8')

        return {
          success: true,
          data: { filePath: saveResult.filePath, rowCount: items.length },
          message: `Laporan Stock Opname (${items.length} item) berhasil disimpan.`
        }
      } catch (error) {
        return {
          success: false,
          data: null,
          message: error instanceof Error ? error.message : 'Gagal mengekspor laporan stock opname.'
        }
      }
    }
  )
}

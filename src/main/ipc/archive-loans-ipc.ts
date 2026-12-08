import { ipcMain } from 'electron'
import type { ArchiveLoanInput, ArchiveLoanRecord, IpcResponse } from '../../shared/types'
import {
  createArchiveLoan,
  deleteArchiveLoan,
  listArchiveLoans,
  markArchiveLoanReturned
} from '../db/archive-loans-repo'

export function registerArchiveLoansIpc(): void {
  ipcMain.handle('archive-loans:list', async (): Promise<IpcResponse<ArchiveLoanRecord[]>> => {
    try {
      const items = listArchiveLoans()
      return { success: true, data: items, message: 'Daftar peminjaman arsip dimuat.' }
    } catch (error) {
      return {
        success: false,
        data: null,
        message: error instanceof Error ? error.message : 'Gagal memuat peminjaman arsip.'
      }
    }
  })

  ipcMain.handle(
    'archive-loans:create',
    async (_event, input: ArchiveLoanInput): Promise<IpcResponse<ArchiveLoanRecord>> => {
      try {
        if (!input.borrowerName.trim()) {
          return { success: false, data: null, message: 'Nama peminjam wajib diisi.' }
        }
        const created = createArchiveLoan(input)
        return { success: true, data: created, message: 'Bon pinjam arsip berhasil dicatat.' }
      } catch (error) {
        return {
          success: false,
          data: null,
          message: error instanceof Error ? error.message : 'Gagal mencatat peminjaman arsip.'
        }
      }
    }
  )

  ipcMain.handle(
    'archive-loans:return',
    async (_event, id: number): Promise<IpcResponse<null>> => {
      try {
        markArchiveLoanReturned(id)
        return { success: true, data: null, message: 'Arsip ditandai sudah dikembalikan.' }
      } catch (error) {
        return {
          success: false,
          data: null,
          message: error instanceof Error ? error.message : 'Gagal memperbarui status pinjam.'
        }
      }
    }
  )

  ipcMain.handle(
    'archive-loans:delete',
    async (_event, id: number): Promise<IpcResponse<null>> => {
      try {
        deleteArchiveLoan(id)
        return { success: true, data: null, message: 'Riwayat bon pinjam dihapus.' }
      } catch (error) {
        return {
          success: false,
          data: null,
          message: error instanceof Error ? error.message : 'Gagal menghapus riwayat pinjam.'
        }
      }
    }
  )
}

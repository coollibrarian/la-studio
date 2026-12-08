import { ipcMain } from 'electron'
import type {
  IpcResponse,
  LibraryLoanInput,
  LibraryLoanRecord,
  LibraryMemberInput,
  LibraryMemberRecord
} from '../../shared/types'
import {
  createLibraryLoan,
  createLibraryMember,
  deleteLibraryLoan,
  deleteLibraryMember,
  listLibraryLoans,
  listLibraryMembers,
  markLibraryLoanReturned,
  updateLibraryMember
} from '../db/circulation-repo'

export function registerCirculationIpc(): void {
  ipcMain.handle(
    'circulation:members:list',
    async (_event, searchQuery?: string): Promise<IpcResponse<LibraryMemberRecord[]>> => {
      try {
        return {
          success: true,
          data: listLibraryMembers(searchQuery ?? ''),
          message: 'Daftar anggota dimuat.'
        }
      } catch (error) {
        return {
          success: false,
          data: null,
          message: error instanceof Error ? error.message : 'Gagal memuat daftar anggota.'
        }
      }
    }
  )

  ipcMain.handle(
    'circulation:members:create',
    async (_event, input: LibraryMemberInput): Promise<IpcResponse<LibraryMemberRecord>> => {
      try {
        if (!input.memberCode.trim() || !input.fullName.trim()) {
          return { success: false, data: null, message: 'Kode anggota dan nama wajib diisi.' }
        }
        const created = createLibraryMember(input)
        return { success: true, data: created, message: 'Anggota berhasil ditambahkan.' }
      } catch (error) {
        return {
          success: false,
          data: null,
          message: error instanceof Error ? error.message : 'Gagal menambah anggota.'
        }
      }
    }
  )

  ipcMain.handle(
    'circulation:members:update',
    async (
      _event,
      id: number,
      input: LibraryMemberInput
    ): Promise<IpcResponse<LibraryMemberRecord>> => {
      try {
        if (!input.memberCode.trim() || !input.fullName.trim()) {
          return { success: false, data: null, message: 'Kode anggota dan nama wajib diisi.' }
        }
        const updated = updateLibraryMember(id, input)
        return { success: true, data: updated, message: 'Data anggota berhasil diperbarui.' }
      } catch (error) {
        return {
          success: false,
          data: null,
          message: error instanceof Error ? error.message : 'Gagal memperbarui anggota.'
        }
      }
    }
  )

  ipcMain.handle(
    'circulation:members:delete',
    async (_event, id: number): Promise<IpcResponse<null>> => {
      try {
        deleteLibraryMember(id)
        return { success: true, data: null, message: 'Data anggota dihapus.' }
      } catch (error) {
        return {
          success: false,
          data: null,
          message: error instanceof Error ? error.message : 'Gagal menghapus anggota.'
        }
      }
    }
  )

  ipcMain.handle('circulation:loans:list', async (): Promise<IpcResponse<LibraryLoanRecord[]>> => {
    try {
      return { success: true, data: listLibraryLoans(), message: 'Daftar peminjaman dimuat.' }
    } catch (error) {
      return {
        success: false,
        data: null,
        message: error instanceof Error ? error.message : 'Gagal memuat daftar peminjaman.'
      }
    }
  })

  ipcMain.handle(
    'circulation:loans:create',
    async (_event, input: LibraryLoanInput): Promise<IpcResponse<LibraryLoanRecord>> => {
      try {
        if (!input.bookTitleSnapshot.trim()) {
          return { success: false, data: null, message: 'Judul buku wajib dipilih/diisi.' }
        }
        const created = createLibraryLoan(input)
        return { success: true, data: created, message: 'Peminjaman buku berhasil dicatat.' }
      } catch (error) {
        return {
          success: false,
          data: null,
          message: error instanceof Error ? error.message : 'Gagal mencatat peminjaman buku.'
        }
      }
    }
  )

  ipcMain.handle(
    'circulation:loans:return',
    async (_event, payload: { id: number; fineAmount: number }): Promise<IpcResponse<null>> => {
      try {
        markLibraryLoanReturned(payload.id, payload.fineAmount)
        return { success: true, data: null, message: 'Buku berhasil dikembalikan.' }
      } catch (error) {
        return {
          success: false,
          data: null,
          message: error instanceof Error ? error.message : 'Gagal mencatat pengembalian.'
        }
      }
    }
  )

  ipcMain.handle(
    'circulation:loans:delete',
    async (_event, id: number): Promise<IpcResponse<null>> => {
      try {
        deleteLibraryLoan(id)
        return { success: true, data: null, message: 'Riwayat peminjaman dihapus.' }
      } catch (error) {
        return {
          success: false,
          data: null,
          message: error instanceof Error ? error.message : 'Gagal menghapus riwayat peminjaman.'
        }
      }
    }
  )
}

import { dialog, ipcMain } from 'electron'
import { writeFileSync } from 'fs'
import type { ArchiveInput, ArchiveRecord, ExportResult, IpcResponse } from '../../shared/types'
import { createArchive, deleteArchive, listArchives, updateArchive } from '../db/archives-repo'

function escapeCsvCell(value: string | number): string {
  const str = String(value ?? '')
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`
  }
  return str
}

function computeRetentionStatusLabel(archive: ArchiveRecord): string {
  const currentYear = new Date().getFullYear()
  const activeUntil = archive.year + archive.retentionActive
  const inactiveUntil = activeUntil + archive.retentionInactive

  if (currentYear <= activeUntil) {
    return `Aktif (s.d. ${activeUntil})`
  }
  if (currentYear <= inactiveUntil) {
    return `Inaktif (s.d. ${inactiveUntil})`
  }
  if (archive.finalAction === 'Permanen') {
    return 'Permanen (Usul Serah)'
  }
  if (archive.finalAction === 'Dinilai Kembali') {
    return 'Perlu Dinilai Kembali'
  }
  return 'Siap Usul Musnah'
}

function buildArchivesExcelCsv(archives: ArchiveRecord[]): string {
  const headers = [
    'No',
    'Nomor Berkas',
    'Kode Klasifikasi',
    'Uraian Informasi Arsip',
    'Kurun Waktu (Tahun)',
    'Jumlah (Berkas/Item)',
    'Tingkat Perkembangan',
    'Lokasi Rak',
    'Nomor Boks',
    'Nomor Folder',
    'Retensi Aktif (Thn)',
    'Retensi Inaktif (Thn)',
    'Nasib Akhir',
    'Status JRA Saat Ini',
    'Keterangan'
  ]

  const rows = archives.map((item, idx) =>
    [
      idx + 1,
      item.archiveCode,
      item.classificationCode,
      item.description,
      item.year,
      item.itemCount,
      item.developmentLevel,
      item.rackLocation,
      item.boxNumber,
      item.folderNumber,
      item.retentionActive,
      item.retentionInactive,
      item.finalAction,
      computeRetentionStatusLabel(item),
      item.notes
    ]
      .map(escapeCsvCell)
      .join(',')
  )

  return '\uFEFF' + [headers.join(','), ...rows].join('\r\n')
}

export function registerArchivesIpc(): void {
  ipcMain.handle(
    'archives:list',
    async (_event, searchQuery?: string): Promise<IpcResponse<ArchiveRecord[]>> => {
      try {
        const items = listArchives(searchQuery ?? '')
        return { success: true, data: items, message: 'Daftar arsip berhasil dimuat.' }
      } catch (error) {
        return {
          success: false,
          data: null,
          message: error instanceof Error ? error.message : 'Gagal memuat daftar arsip.'
        }
      }
    }
  )

  ipcMain.handle(
    'archives:create',
    async (_event, input: ArchiveInput): Promise<IpcResponse<ArchiveRecord>> => {
      try {
        if (!input.description.trim()) {
          return { success: false, data: null, message: 'Uraian informasi arsip wajib diisi.' }
        }
        const created = createArchive(input)
        return { success: true, data: created, message: 'Berkas arsip berhasil ditambahkan.' }
      } catch (error) {
        return {
          success: false,
          data: null,
          message: error instanceof Error ? error.message : 'Gagal menyimpan berkas arsip.'
        }
      }
    }
  )

  ipcMain.handle(
    'archives:update',
    async (_event, id: number, input: ArchiveInput): Promise<IpcResponse<ArchiveRecord>> => {
      try {
        if (!input.description.trim()) {
          return { success: false, data: null, message: 'Uraian informasi arsip wajib diisi.' }
        }
        const updated = updateArchive(id, input)
        return { success: true, data: updated, message: 'Data arsip berhasil diperbarui.' }
      } catch (error) {
        return {
          success: false,
          data: null,
          message: error instanceof Error ? error.message : 'Gagal memperbarui data arsip.'
        }
      }
    }
  )

  ipcMain.handle(
    'archives:delete',
    async (_event, id: number): Promise<IpcResponse<null>> => {
      try {
        deleteArchive(id)
        return { success: true, data: null, message: 'Berkas arsip berhasil dihapus.' }
      } catch (error) {
        return {
          success: false,
          data: null,
          message: error instanceof Error ? error.message : 'Gagal menghapus berkas arsip.'
        }
      }
    }
  )

  ipcMain.handle('archives:export-csv', async (): Promise<IpcResponse<ExportResult>> => {
    try {
      const items = listArchives()
      if (items.length === 0) {
        return {
          success: false,
          data: null,
          message: 'Belum ada data arsip untuk diekspor.'
        }
      }

      const dateStamp = new Date().toISOString().slice(0, 10)
      const saveResult = await dialog.showSaveDialog({
        title: 'Simpan Daftar Arsip (Excel CSV)',
        defaultPath: `la-studio-daftar-arsip-${dateStamp}.csv`,
        filters: [{ name: 'CSV File', extensions: ['csv'] }]
      })

      if (saveResult.canceled || !saveResult.filePath) {
        return { success: false, data: null, message: 'Ekspor dibatalkan.' }
      }

      const content = buildArchivesExcelCsv(items)
      writeFileSync(saveResult.filePath, content, 'utf-8')

      return {
        success: true,
        data: { filePath: saveResult.filePath, rowCount: items.length },
        message: `Berhasil mengekspor ${items.length} berkas arsip.`
      }
    } catch (error) {
      return {
        success: false,
        data: null,
        message: error instanceof Error ? error.message : 'Gagal mengekspor daftar arsip.'
      }
    }
  })
}

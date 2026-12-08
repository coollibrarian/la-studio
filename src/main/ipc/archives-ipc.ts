import { dialog, ipcMain, shell } from 'electron'
import { existsSync, statSync, writeFileSync } from 'fs'
import { basename } from 'path'
import type {
  ArchiveAttachment,
  ArchiveInput,
  ArchiveRecord,
  BulkImportResult,
  ExportResult,
  IpcResponse
} from '../../shared/types'
import {
  addArchiveAttachments,
  bulkCreateArchives,
  createArchive,
  deleteArchive,
  deleteArchiveAttachment,
  listAllArchiveAttachments,
  listArchiveAttachments,
  listArchives,
  updateArchive
} from '../db/archives-repo'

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

function buildSrikandiCsv(archives: ArchiveRecord[]): string {
  // Format standar impor Daftar Berkas / Isi Berkas SRIKANDI ANRI
  const headers = [
    'Nomor Berkas',
    'Kode Klasifikasi',
    'Uraian Informasi Arsip',
    'Kurun Waktu',
    'Jumlah',
    'Tingkat Perkembangan',
    'Lokasi Simpan',
    'Nomor Boks',
    'Nomor Folder',
    'Jangka Simpan Aktif (Tahun)',
    'Jangka Simpan Inaktif (Tahun)',
    'Nasib Akhir',
    'Keterangan'
  ]

  const rows = archives.map((item, idx) =>
    [
      item.archiveCode || String(idx + 1),
      item.classificationCode,
      item.description,
      item.year,
      `${item.itemCount} berkas`,
      item.developmentLevel,
      item.rackLocation,
      item.boxNumber,
      item.folderNumber,
      item.retentionActive,
      item.retentionInactive,
      item.finalAction,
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

  ipcMain.handle('archives:export-srikandi-csv', async (): Promise<IpcResponse<ExportResult>> => {
    try {
      const items = listArchives()
      if (items.length === 0) {
        return {
          success: false,
          data: null,
          message: 'Belum ada data arsip untuk diekspor ke format SRIKANDI.'
        }
      }

      const dateStamp = new Date().toISOString().slice(0, 10)
      const saveResult = await dialog.showSaveDialog({
        title: 'Simpan Daftar Arsip Format SRIKANDI (CSV)',
        defaultPath: `la-studio-srikandi-${dateStamp}.csv`,
        filters: [{ name: 'CSV File (SRIKANDI)', extensions: ['csv'] }]
      })

      if (saveResult.canceled || !saveResult.filePath) {
        return { success: false, data: null, message: 'Ekspor dibatalkan.' }
      }

      const content = buildSrikandiCsv(items)
      writeFileSync(saveResult.filePath, content, 'utf-8')

      return {
        success: true,
        data: { filePath: saveResult.filePath, rowCount: items.length },
        message: `Berhasil mengekspor ${items.length} berkas arsip format SRIKANDI.`
      }
    } catch (error) {
      return {
        success: false,
        data: null,
        message: error instanceof Error ? error.message : 'Gagal mengekspor format SRIKANDI.'
      }
    }
  })

  ipcMain.handle(
    'archives:bulk-import',
    async (
      _event,
      payload: { items: ArchiveInput[]; skipDuplicates: boolean }
    ): Promise<IpcResponse<BulkImportResult>> => {
      try {
        if (!Array.isArray(payload.items) || payload.items.length === 0) {
          return {
            success: false,
            data: null,
            message: 'Tidak ada baris arsip valid untuk diimpor.'
          }
        }
        const result = bulkCreateArchives(payload.items, payload.skipDuplicates)
        const parts = [`Berhasil mengimpor ${result.importedCount} berkas arsip.`]
        if (result.skippedDuplicates > 0) {
          parts.push(`${result.skippedDuplicates} duplikat nomor berkas dilewati.`)
        }
        if (result.invalidCount > 0) {
          parts.push(`${result.invalidCount} baris tanpa uraian dilewati.`)
        }
        return {
          success: true,
          data: result,
          message: parts.join(' ')
        }
      } catch (error) {
        return {
          success: false,
          data: null,
          message: error instanceof Error ? error.message : 'Gagal mengimpor data arsip.'
        }
      }
    }
  )

  ipcMain.handle('archives:download-template', async (): Promise<IpcResponse<ExportResult>> => {
    try {
      const saveResult = await dialog.showSaveDialog({
        title: 'Simpan Template CSV Daftar Arsip',
        defaultPath: 'template-impor-daftar-arsip.csv',
        filters: [{ name: 'CSV File', extensions: ['csv'] }]
      })

      if (saveResult.canceled || !saveResult.filePath) {
        return { success: false, data: null, message: 'Unduh template dibatalkan.' }
      }

      const headers = [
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
        'Keterangan'
      ]
      const sampleRows = [
        [
          'ARS-2024-001',
          'KU.01',
          'Laporan Realisasi Anggaran dan SPJ Tahunan 2024',
          '2024',
          '1',
          'Asli',
          'R-01',
          'B-01',
          '01',
          '2',
          '8',
          'Musnah',
          'Contoh baris — silakan ganti dengan data arsip'
        ],
        [
          'ARS-2023-002',
          'HK.02',
          'Surat Keputusan Pimpinan tentang Struktur Organisasi',
          '2023',
          '1',
          'Asli',
          'R-01',
          'B-01',
          '02',
          '2',
          '5',
          'Permanen',
          'Arsip vital'
        ]
      ]

      const csvContent =
        '\uFEFF' +
        [
          headers.map(escapeCsvCell).join(','),
          ...sampleRows.map((r) => r.map(escapeCsvCell).join(','))
        ].join('\r\n')

      writeFileSync(saveResult.filePath, csvContent, 'utf-8')
      return {
        success: true,
        data: { filePath: saveResult.filePath, rowCount: sampleRows.length },
        message: 'Template CSV Daftar Arsip berhasil disimpan.'
      }
    } catch (error) {
      return {
        success: false,
        data: null,
        message: error instanceof Error ? error.message : 'Gagal menyimpan template CSV.'
      }
    }
  })

  // ---- Digital Archive Attachments ----
  ipcMain.handle(
    'archives:attachments:list',
    async (_event, archiveId: number): Promise<IpcResponse<ArchiveAttachment[]>> => {
      try {
        return {
          success: true,
          data: listArchiveAttachments(archiveId),
          message: 'Lampiran arsip dimuat.'
        }
      } catch (error) {
        return {
          success: false,
          data: null,
          message: error instanceof Error ? error.message : 'Gagal memuat lampiran.'
        }
      }
    }
  )

  ipcMain.handle(
    'archives:attachments:list-all',
    async (): Promise<IpcResponse<Record<number, ArchiveAttachment[]>>> => {
      try {
        return {
          success: true,
          data: listAllArchiveAttachments(),
          message: 'Semua lampiran arsip dimuat.'
        }
      } catch (error) {
        return {
          success: false,
          data: null,
          message: error instanceof Error ? error.message : 'Gagal memuat daftar lampiran.'
        }
      }
    }
  )

  ipcMain.handle(
    'archives:attachments:pick',
    async (): Promise<
      IpcResponse<Array<{ filePath: string; fileName: string; sizeBytes: number }>>
    > => {
      try {
        const res = await dialog.showOpenDialog({
          title: 'Pilih File Digital Arsip (PDF / Gambar Scan)',
          properties: ['openFile', 'multiSelections'],
          filters: [
            { name: 'Dokumen & Scan Arsip', extensions: ['pdf', 'jpg', 'jpeg', 'png', 'webp', 'tif', 'tiff', 'doc', 'docx', 'xls', 'xlsx'] },
            { name: 'Semua File', extensions: ['*'] }
          ]
        })

        if (res.canceled || res.filePaths.length === 0) {
          return { success: false, data: null, message: 'Pemilihan file dibatalkan.' }
        }

        const picked = res.filePaths.map((fp) => {
          let sizeBytes = 0
          try {
            sizeBytes = statSync(fp).size
          } catch {
            sizeBytes = 0
          }
          return {
            filePath: fp,
            fileName: basename(fp),
            sizeBytes
          }
        })

        return {
          success: true,
          data: picked,
          message: `${picked.length} file dipilih.`
        }
      } catch (error) {
        return {
          success: false,
          data: null,
          message: error instanceof Error ? error.message : 'Gagal memilih file lampiran.'
        }
      }
    }
  )

  ipcMain.handle(
    'archives:attachments:add',
    async (
      _event,
      payload: {
        archiveId: number
        files: Array<{ filePath: string; fileName: string; sizeBytes: number }>
      }
    ): Promise<IpcResponse<ArchiveAttachment[]>> => {
      try {
        const updated = addArchiveAttachments(payload.archiveId, payload.files)
        return {
          success: true,
          data: updated,
          message: `${payload.files.length} lampiran digital berhasil ditautkan.`
        }
      } catch (error) {
        return {
          success: false,
          data: null,
          message: error instanceof Error ? error.message : 'Gagal menautkan lampiran.'
        }
      }
    }
  )

  ipcMain.handle(
    'archives:attachments:delete',
    async (_event, attachmentId: number): Promise<IpcResponse<null>> => {
      try {
        deleteArchiveAttachment(attachmentId)
        return { success: true, data: null, message: 'Tautan lampiran dihapus.' }
      } catch (error) {
        return {
          success: false,
          data: null,
          message: error instanceof Error ? error.message : 'Gagal menghapus tautan lampiran.'
        }
      }
    }
  )

  ipcMain.handle(
    'archives:attachments:open',
    async (_event, filePath: string): Promise<IpcResponse<null>> => {
      try {
        if (!existsSync(filePath)) {
          return {
            success: false,
            data: null,
            message: `File tidak ditemukan di lokasi "${filePath}". Kemungkinan file telah dipindahkan atau dihapus.`
          }
        }
        const err = await shell.openPath(filePath)
        if (err) {
          return {
            success: false,
            data: null,
            message: `Gagal membuka file: ${err}`
          }
        }
        return { success: true, data: null, message: 'File dibuka di aplikasi bawaan.' }
      } catch (error) {
        return {
          success: false,
          data: null,
          message: error instanceof Error ? error.message : 'Gagal membuka file lampiran.'
        }
      }
    }
  )
}

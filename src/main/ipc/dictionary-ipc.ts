import { dialog, ipcMain } from 'electron'
import { readFileSync, writeFileSync } from 'fs'
import type {
  ArchiveFinalAction,
  BulkImportResult,
  DdcDictionaryEntry,
  DdcDictionaryInput,
  ExportResult,
  IpcResponse,
  JraDictionaryEntry,
  JraDictionaryInput
} from '../../shared/types'
import {
  bulkUpsertDdcEntries,
  bulkUpsertJraEntries,
  clearDdcDictionary,
  clearJraDictionary,
  deleteDdcEntry,
  deleteJraEntry,
  listDdcDictionary,
  listJraDictionary,
  upsertDdcEntry,
  upsertJraEntry
} from '../db/dictionary-repo'
import { parseCsvText } from '../utils/csv-parser'

function escapeCsvCell(value: string | number): string {
  const str = String(value ?? '')
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`
  }
  return str
}

function normalizeHeader(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
}

function findColumnIndex(headers: string[], aliases: string[]): number {
  const normalized = headers.map(normalizeHeader)
  const exact = normalized.findIndex((h) => aliases.includes(h))
  if (exact !== -1) return exact
  return normalized.findIndex((h) =>
    aliases.some((alias) => alias.length >= 4 && (h.includes(alias) || alias.includes(h)))
  )
}

function parseIntSafe(raw: string, fallback: number): number {
  const cleaned = raw.replace(/[^0-9-]/g, '')
  const parsed = Number.parseInt(cleaned, 10)
  return Number.isFinite(parsed) ? Math.max(0, parsed) : fallback
}

function parseFinalAction(raw: string): ArchiveFinalAction {
  const norm = raw.trim().toLowerCase()
  if (norm.includes('permanen') || norm.includes('serah')) return 'Permanen'
  if (norm.includes('nilai') || norm.includes('kembali')) return 'Dinilai Kembali'
  return 'Musnah'
}

export function registerDictionaryIpc(): void {
  // ---- DDC Dictionary ----
  ipcMain.handle('dictionary:ddc:list', async (): Promise<IpcResponse<DdcDictionaryEntry[]>> => {
    try {
      const items = listDdcDictionary()
      return { success: true, data: items, message: 'Kamus DDC berhasil dimuat.' }
    } catch (error) {
      return {
        success: false,
        data: null,
        message: error instanceof Error ? error.message : 'Gagal memuat kamus DDC.'
      }
    }
  })

  ipcMain.handle(
    'dictionary:ddc:upsert',
    async (_event, input: DdcDictionaryInput): Promise<IpcResponse<DdcDictionaryEntry>> => {
      try {
        const entry = upsertDdcEntry(input)
        return { success: true, data: entry, message: `Entri DDC "${entry.code}" berhasil disimpan.` }
      } catch (error) {
        return {
          success: false,
          data: null,
          message: error instanceof Error ? error.message : 'Gagal menyimpan entri DDC.'
        }
      }
    }
  )

  ipcMain.handle(
    'dictionary:ddc:delete',
    async (_event, id: number): Promise<IpcResponse<null>> => {
      try {
        deleteDdcEntry(id)
        return { success: true, data: null, message: 'Entri DDC berhasil dihapus.' }
      } catch (error) {
        return {
          success: false,
          data: null,
          message: error instanceof Error ? error.message : 'Gagal menghapus entri DDC.'
        }
      }
    }
  )

  ipcMain.handle('dictionary:ddc:clear', async (): Promise<IpcResponse<null>> => {
    try {
      clearDdcDictionary()
      return { success: true, data: null, message: 'Semua entri kamus DDC kustom telah dihapus.' }
    } catch (error) {
      return {
        success: false,
        data: null,
        message: error instanceof Error ? error.message : 'Gagal mengosongkan kamus DDC.'
      }
    }
  })

  ipcMain.handle('dictionary:ddc:import-csv', async (): Promise<IpcResponse<BulkImportResult>> => {
    try {
      const openResult = await dialog.showOpenDialog({
        title: 'Impor CSV Kamus DDC Kustom',
        properties: ['openFile'],
        filters: [{ name: 'CSV File', extensions: ['csv', 'txt'] }]
      })

      if (openResult.canceled || openResult.filePaths.length === 0) {
        return { success: false, data: null, message: 'Impor kamus DDC dibatalkan.' }
      }

      const rawText = readFileSync(openResult.filePaths[0], 'utf-8')
      const parsed = parseCsvText(rawText)
      if (parsed.headers.length === 0 || parsed.rows.length === 0) {
        return { success: false, data: null, message: 'File CSV kamus DDC kosong.' }
      }

      const codeIdx = findColumnIndex(parsed.headers, ['kode', 'kode ddc', 'ddc', 'code', 'kelas'])
      const labelIdx = findColumnIndex(parsed.headers, [
        'nama',
        'nama kelas',
        'label',
        'deskripsi',
        'subjek',
        'topik',
        'uraian'
      ])
      const examplesIdx = findColumnIndex(parsed.headers, [
        'contoh',
        'examples',
        'keterangan',
        'catatan',
        'kata kunci'
      ])

      const effectiveCodeIdx = codeIdx !== -1 ? codeIdx : 0
      const effectiveLabelIdx = labelIdx !== -1 ? labelIdx : 1

      const entries: DdcDictionaryInput[] = parsed.rows.map((row) => ({
        code: (row[effectiveCodeIdx] ?? '').trim(),
        label: (row[effectiveLabelIdx] ?? '').trim(),
        examples: examplesIdx !== -1 ? (row[examplesIdx] ?? '').trim() : ''
      }))

      const result = bulkUpsertDdcEntries(entries)
      return {
        success: true,
        data: result,
        message: `Berhasil mengimpor ${result.importedCount} entri kamus DDC.${
          result.invalidCount > 0 ? ` (${result.invalidCount} baris kosong dilewati)` : ''
        }`
      }
    } catch (error) {
      return {
        success: false,
        data: null,
        message: error instanceof Error ? error.message : 'Gagal mengimpor CSV kamus DDC.'
      }
    }
  })

  ipcMain.handle(
    'dictionary:ddc:download-template',
    async (): Promise<IpcResponse<ExportResult>> => {
      try {
        const saveResult = await dialog.showSaveDialog({
          title: 'Simpan Template CSV Kamus DDC',
          defaultPath: 'template-kamus-ddc.csv',
          filters: [{ name: 'CSV File', extensions: ['csv'] }]
        })
        if (saveResult.canceled || !saveResult.filePath) {
          return { success: false, data: null, message: 'Unduh template dibatalkan.' }
        }

        const headers = ['kode_ddc', 'nama_kelas', 'contoh_topik']
        const samples = [
          ['2X1', 'Al-Quran & Ilmu Terkait (Perpusnas)', 'Tafsir, Tajwid, Ulumul Quran'],
          ['378.1', 'Perguruan Tinggi & Kemahasiswaan', 'Pedoman akademik, skripsi, tesis'],
          ['658.4', 'Manajemen Eksekutif & Kepemimpinan', 'Tata kelola, strategi organisasi']
        ]
        const content =
          '\uFEFF' +
          [
            headers.map(escapeCsvCell).join(','),
            ...samples.map((r) => r.map(escapeCsvCell).join(','))
          ].join('\r\n')
        writeFileSync(saveResult.filePath, content, 'utf-8')
        return {
          success: true,
          data: { filePath: saveResult.filePath, rowCount: samples.length },
          message: 'Template CSV Kamus DDC berhasil disimpan.'
        }
      } catch (error) {
        return {
          success: false,
          data: null,
          message: error instanceof Error ? error.message : 'Gagal menyimpan template DDC.'
        }
      }
    }
  )

  // ---- JRA Dictionary ----
  ipcMain.handle('dictionary:jra:list', async (): Promise<IpcResponse<JraDictionaryEntry[]>> => {
    try {
      const items = listJraDictionary()
      return { success: true, data: items, message: 'Kamus JRA berhasil dimuat.' }
    } catch (error) {
      return {
        success: false,
        data: null,
        message: error instanceof Error ? error.message : 'Gagal memuat kamus JRA.'
      }
    }
  })

  ipcMain.handle(
    'dictionary:jra:upsert',
    async (_event, input: JraDictionaryInput): Promise<IpcResponse<JraDictionaryEntry>> => {
      try {
        const entry = upsertJraEntry(input)
        return {
          success: true,
          data: entry,
          message: `Entri JRA "${entry.classificationCode}" berhasil disimpan.`
        }
      } catch (error) {
        return {
          success: false,
          data: null,
          message: error instanceof Error ? error.message : 'Gagal menyimpan entri JRA.'
        }
      }
    }
  )

  ipcMain.handle(
    'dictionary:jra:delete',
    async (_event, id: number): Promise<IpcResponse<null>> => {
      try {
        deleteJraEntry(id)
        return { success: true, data: null, message: 'Entri JRA berhasil dihapus.' }
      } catch (error) {
        return {
          success: false,
          data: null,
          message: error instanceof Error ? error.message : 'Gagal menghapus entri JRA.'
        }
      }
    }
  )

  ipcMain.handle('dictionary:jra:clear', async (): Promise<IpcResponse<null>> => {
    try {
      clearJraDictionary()
      return { success: true, data: null, message: 'Semua entri kamus JRA kustom telah dihapus.' }
    } catch (error) {
      return {
        success: false,
        data: null,
        message: error instanceof Error ? error.message : 'Gagal mengosongkan kamus JRA.'
      }
    }
  })

  ipcMain.handle('dictionary:jra:import-csv', async (): Promise<IpcResponse<BulkImportResult>> => {
    try {
      const openResult = await dialog.showOpenDialog({
        title: 'Impor CSV Kamus Kode Klasifikasi & JRA',
        properties: ['openFile'],
        filters: [{ name: 'CSV File', extensions: ['csv', 'txt'] }]
      })

      if (openResult.canceled || openResult.filePaths.length === 0) {
        return { success: false, data: null, message: 'Impor kamus JRA dibatalkan.' }
      }

      const rawText = readFileSync(openResult.filePaths[0], 'utf-8')
      const parsed = parseCsvText(rawText)
      if (parsed.headers.length === 0 || parsed.rows.length === 0) {
        return { success: false, data: null, message: 'File CSV kamus JRA kosong.' }
      }

      const codeIdx = findColumnIndex(parsed.headers, [
        'kode klasifikasi',
        'kode',
        'classification code',
        'klasifikasi'
      ])
      const seriesIdx = findColumnIndex(parsed.headers, [
        'nama seri',
        'seri arsip',
        'jenis arsip',
        'uraian',
        'series name',
        'nama'
      ])
      const activeIdx = findColumnIndex(parsed.headers, [
        'retensi aktif',
        'aktif',
        'retention active',
        'jangka aktif'
      ])
      const inactiveIdx = findColumnIndex(parsed.headers, [
        'retensi inaktif',
        'inaktif',
        'retention inactive',
        'jangka inaktif'
      ])
      const actionIdx = findColumnIndex(parsed.headers, [
        'nasib akhir',
        'tindak lanjut',
        'final action',
        'keterangan akhir'
      ])
      const notesIdx = findColumnIndex(parsed.headers, ['keterangan', 'catatan', 'notes', 'contoh'])

      const effectiveCodeIdx = codeIdx !== -1 ? codeIdx : 0
      const effectiveSeriesIdx = seriesIdx !== -1 ? seriesIdx : 1
      const effectiveActiveIdx = activeIdx !== -1 ? activeIdx : 2
      const effectiveInactiveIdx = inactiveIdx !== -1 ? inactiveIdx : 3
      const effectiveActionIdx = actionIdx !== -1 ? actionIdx : 4

      const entries: JraDictionaryInput[] = parsed.rows.map((row) => ({
        classificationCode: (row[effectiveCodeIdx] ?? '').trim(),
        seriesName: (row[effectiveSeriesIdx] ?? '').trim(),
        retentionActive: parseIntSafe(row[effectiveActiveIdx] ?? '', 2),
        retentionInactive: parseIntSafe(row[effectiveInactiveIdx] ?? '', 3),
        finalAction: parseFinalAction(row[effectiveActionIdx] ?? 'Musnah'),
        notes: notesIdx !== -1 ? (row[notesIdx] ?? '').trim() : ''
      }))

      const result = bulkUpsertJraEntries(entries)
      return {
        success: true,
        data: result,
        message: `Berhasil mengimpor ${result.importedCount} entri kamus JRA.${
          result.invalidCount > 0 ? ` (${result.invalidCount} baris kosong dilewati)` : ''
        }`
      }
    } catch (error) {
      return {
        success: false,
        data: null,
        message: error instanceof Error ? error.message : 'Gagal mengimpor CSV kamus JRA.'
      }
    }
  })

  ipcMain.handle(
    'dictionary:jra:download-template',
    async (): Promise<IpcResponse<ExportResult>> => {
      try {
        const saveResult = await dialog.showSaveDialog({
          title: 'Simpan Template CSV Kamus JRA',
          defaultPath: 'template-kamus-jra.csv',
          filters: [{ name: 'CSV File', extensions: ['csv'] }]
        })
        if (saveResult.canceled || !saveResult.filePath) {
          return { success: false, data: null, message: 'Unduh template dibatalkan.' }
        }

        const headers = [
          'kode_klasifikasi',
          'nama_seri',
          'retensi_aktif',
          'retensi_inaktif',
          'nasib_akhir',
          'keterangan'
        ]
        const samples = [
          ['KU.01', 'Anggaran Tahunan & DIPA', '2', '5', 'Musnah', 'Dokumen penyusunan anggaran'],
          ['KU.02', 'SPJ & Bukti Pengeluaran Kas', '2', '8', 'Musnah', 'Sesuai pedoman keuangan'],
          ['KP.01', 'SK Pengangkatan & Mutasi Pegawai', '2', '5', 'Permanen', 'Arsip kepegawaian penting'],
          ['HK.01', 'Peraturan & Keputusan Pimpinan', '2', '5', 'Permanen', 'Produk hukum instansi']
        ]
        const content =
          '\uFEFF' +
          [
            headers.map(escapeCsvCell).join(','),
            ...samples.map((r) => r.map(escapeCsvCell).join(','))
          ].join('\r\n')
        writeFileSync(saveResult.filePath, content, 'utf-8')
        return {
          success: true,
          data: { filePath: saveResult.filePath, rowCount: samples.length },
          message: 'Template CSV Kamus JRA berhasil disimpan.'
        }
      } catch (error) {
        return {
          success: false,
          data: null,
          message: error instanceof Error ? error.message : 'Gagal menyimpan template JRA.'
        }
      }
    }
  )
}

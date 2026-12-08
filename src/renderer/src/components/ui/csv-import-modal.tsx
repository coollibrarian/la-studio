import { useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Upload,
  X
} from 'lucide-react'
import type {
  ArchiveDevelopmentLevel,
  ArchiveFinalAction,
  ArchiveInput,
  BookInput,
  ParsedCsvFile
} from '../../../../shared/types'
import { cn } from '../../utils/cn'
import { generateCallNumber } from '../../utils/ddc-helper'
import { useLang } from '../../utils/i18n'

export type CsvImportMode = 'books' | 'archives'

interface FieldSpec {
  key: string
  labelId: string
  labelEn: string
  required?: boolean
  aliases: string[]
}

const BOOK_FIELDS: FieldSpec[] = [
  { key: 'title', labelId: 'Judul Buku', labelEn: 'Book Title', required: true, aliases: ['judul', 'judul buku', 'title', 'nama buku'] },
  { key: 'author', labelId: 'Pengarang', labelEn: 'Author', aliases: ['pengarang', 'penulis', 'author', 'authors', 'nama pengarang'] },
  { key: 'isbn', labelId: 'ISBN / ISSN', labelEn: 'ISBN / ISSN', aliases: ['isbn', 'isbn_issn', 'isbn/issn', 'issn', 'no isbn'] },
  { key: 'publisher', labelId: 'Penerbit', labelEn: 'Publisher', aliases: ['penerbit', 'publisher', 'publisher_name'] },
  { key: 'publishYear', labelId: 'Tahun Terbit', labelEn: 'Publish Year', aliases: ['tahun', 'tahun terbit', 'publish_year', 'year', 'thn terbit'] },
  { key: 'ddcClass', labelId: 'Klasifikasi DDC', labelEn: 'DDC Class', aliases: ['ddc', 'klasifikasi', 'klasifikasi ddc', 'classification', 'ddc_class', 'kelas ddc'] },
  { key: 'callNumber', labelId: 'Nomor Panggil', labelEn: 'Call Number', aliases: ['nomor panggil', 'no panggil', 'call_number', 'call number', 'no. panggil'] },
  { key: 'barcode', labelId: 'Kode Barcode / Eksemplar', labelEn: 'Barcode / Item Code', aliases: ['barcode', 'kode barcode', 'item_code', 'kode eksemplar', 'no induk', 'nomor induk'] },
  { key: 'copies', labelId: 'Jumlah Eksemplar', labelEn: 'Copies', aliases: ['eksemplar', 'jumlah eksemplar', 'copies', 'qty', 'jumlah', 'eks'] },
  { key: 'notes', labelId: 'Catatan', labelEn: 'Notes', aliases: ['catatan', 'notes', 'keterangan'] }
]

const ARCHIVE_FIELDS: FieldSpec[] = [
  { key: 'description', labelId: 'Uraian Informasi Arsip', labelEn: 'Archive Description', required: true, aliases: ['uraian', 'uraian informasi', 'uraian informasi arsip', 'deskripsi', 'description', 'isi berkas', 'perihal', 'judul arsip'] },
  { key: 'archiveCode', labelId: 'Nomor Berkas / Kode Arsip', labelEn: 'File / Archive Code', aliases: ['nomor berkas', 'no berkas', 'no. berkas', 'kode arsip', 'archive_code', 'nomor arsip'] },
  { key: 'classificationCode', labelId: 'Kode Klasifikasi', labelEn: 'Classification Code', aliases: ['kode klasifikasi', 'klasifikasi', 'classification_code', 'kode', 'klasifikasi arsip'] },
  { key: 'year', labelId: 'Kurun Waktu (Tahun)', labelEn: 'Year', aliases: ['tahun', 'kurun waktu', 'kurun waktu (tahun)', 'year', 'thn'] },
  { key: 'itemCount', labelId: 'Jumlah (Berkas/Item)', labelEn: 'Item Count', aliases: ['jumlah', 'jumlah berkas', 'jumlah (berkas/item)', 'item_count', 'volume'] },
  { key: 'developmentLevel', labelId: 'Tingkat Perkembangan', labelEn: 'Document Status', aliases: ['tingkat perkembangan', 'perkembangan', 'development_level', 'tk perkembangan'] },
  { key: 'rackLocation', labelId: 'Lokasi Rak / Lemari', labelEn: 'Rack / Shelf Location', aliases: ['lokasi rak', 'rak', 'lokasi', 'rack_location', 'lemari'] },
  { key: 'boxNumber', labelId: 'Nomor Boks', labelEn: 'Box Number', aliases: ['nomor boks', 'no boks', 'no. boks', 'boks', 'box', 'box_number'] },
  { key: 'folderNumber', labelId: 'Nomor Folder / Map', labelEn: 'Folder Number', aliases: ['nomor folder', 'no folder', 'nomor map', 'no map', 'map', 'folder', 'folder_number'] },
  { key: 'retentionActive', labelId: 'Retensi Aktif (Thn)', labelEn: 'Active Retention (Yrs)', aliases: ['retensi aktif', 'retensi aktif (thn)', 'aktif', 'retention_active', 'jangka aktif'] },
  { key: 'retentionInactive', labelId: 'Retensi Inaktif (Thn)', labelEn: 'Inactive Retention (Yrs)', aliases: ['retensi inaktif', 'retensi inaktif (thn)', 'inaktif', 'retention_inactive', 'jangka inaktif'] },
  { key: 'finalAction', labelId: 'Nasib Akhir', labelEn: 'Final Disposition', aliases: ['nasib akhir', 'tindak lanjut', 'final_action', 'keterangan nasib akhir'] },
  { key: 'notes', labelId: 'Keterangan', labelEn: 'Notes', aliases: ['keterangan', 'catatan', 'notes'] }
]

function normalizeHeader(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
}

function autoMapHeaders(headers: string[], fields: FieldSpec[]): Record<string, number> {
  const mapping: Record<string, number> = {}
  const usedCols = new Set<number>()
  const normHeaders = headers.map(normalizeHeader)

  for (const field of fields) {
    const idx = normHeaders.findIndex(
      (h, colIdx) => !usedCols.has(colIdx) && field.aliases.includes(h)
    )
    if (idx !== -1) {
      mapping[field.key] = idx
      usedCols.add(idx)
    } else {
      mapping[field.key] = -1
    }
  }

  for (const field of fields) {
    if (mapping[field.key] !== -1) continue
    const idx = normHeaders.findIndex(
      (h, colIdx) =>
        !usedCols.has(colIdx) &&
        field.aliases.some((alias) => alias.length >= 4 && (h.includes(alias) || alias.includes(h)))
    )
    if (idx !== -1) {
      mapping[field.key] = idx
      usedCols.add(idx)
    }
  }

  return mapping
}

function parseIntSafe(raw: string, fallback: number, min = 0): number {
  const cleaned = raw.replace(/[^0-9-]/g, '')
  const num = Number.parseInt(cleaned, 10)
  if (!Number.isFinite(num)) return fallback
  return Math.max(min, num)
}

function parseDevelopmentLevel(raw: string): ArchiveDevelopmentLevel {
  const norm = raw.trim().toLowerCase()
  if ((norm.includes('asli') || norm.includes('original')) && norm.includes('copy')) return 'Asli & Copy'
  if (norm === 'copy' || norm === 'fotokopi' || norm === 'fotocopy') return 'Copy'
  if (norm === 'salinan' || norm.includes('certified')) return 'Salinan'
  if (norm === 'tembusan' || norm.includes('carbon')) return 'Tembusan'
  return 'Asli'
}

function parseFinalAction(raw: string): ArchiveFinalAction {
  const norm = raw.trim().toLowerCase()
  if (norm.includes('permanen') || norm.includes('serah') || norm.includes('transfer')) return 'Permanen'
  if (norm.includes('nilai') || norm.includes('kembali') || norm.includes('reapprais')) return 'Dinilai Kembali'
  return 'Musnah'
}

function getCell(row: string[], colIdx: number): string {
  if (colIdx < 0 || colIdx >= row.length) return ''
  return (row[colIdx] ?? '').trim()
}

interface CsvImportModalProps {
  open: boolean
  mode: CsvImportMode
  parsedFile: ParsedCsvFile | null
  onClose: () => void
  onPickAnotherFile: () => Promise<void>
  onDownloadTemplate: () => Promise<void>
  onImported: (message: string) => Promise<void>
}

export function CsvImportModal({
  open,
  mode,
  parsedFile,
  onClose,
  onPickAnotherFile,
  onDownloadTemplate,
  onImported
}: CsvImportModalProps): React.JSX.Element | null {
  const { isEn, tr } = useLang()
  const fields = mode === 'books' ? BOOK_FIELDS : ARCHIVE_FIELDS
  const [mapping, setMapping] = useState<Record<string, number>>({})
  const [skipDuplicates, setSkipDuplicates] = useState(true)
  const [importing, setImporting] = useState(false)
  const [errorText, setErrorText] = useState('')

  useEffect(() => {
    if (!open || !parsedFile) return
    setMapping(autoMapHeaders(parsedFile.headers, fields))
    setSkipDuplicates(true)
    setErrorText('')
  }, [open, parsedFile, fields])

  const mappedData = useMemo(() => {
    if (!parsedFile) {
      return { validBooks: [] as BookInput[], validArchives: [] as ArchiveInput[], invalidCount: 0 }
    }

    if (mode === 'books') {
      const validBooks: BookInput[] = []
      let invalidCount = 0

      for (const row of parsedFile.rows) {
        const title = getCell(row, mapping.title ?? -1)
        if (!title) {
          invalidCount += 1
          continue
        }
        const author = getCell(row, mapping.author ?? -1)
        const ddcClass = getCell(row, mapping.ddcClass ?? -1)
        const rawCallNumber = getCell(row, mapping.callNumber ?? -1)
        const callNumber =
          rawCallNumber || (ddcClass ? generateCallNumber(ddcClass, author, title) : '')

        validBooks.push({
          isbn: getCell(row, mapping.isbn ?? -1),
          title,
          author,
          publisher: getCell(row, mapping.publisher ?? -1),
          publishYear: getCell(row, mapping.publishYear ?? -1),
          ddcClass,
          callNumber,
          barcode: getCell(row, mapping.barcode ?? -1),
          copies: parseIntSafe(getCell(row, mapping.copies ?? -1), 1, 1),
          notes: getCell(row, mapping.notes ?? -1),
          customMetadata: []
        })
      }

      return { validBooks, validArchives: [] as ArchiveInput[], invalidCount }
    }

    const currentYear = new Date().getFullYear()
    const validArchives: ArchiveInput[] = []
    let invalidCount = 0

    for (const row of parsedFile.rows) {
      const description = getCell(row, mapping.description ?? -1)
      if (!description) {
        invalidCount += 1
        continue
      }

      validArchives.push({
        archiveCode: getCell(row, mapping.archiveCode ?? -1),
        classificationCode: getCell(row, mapping.classificationCode ?? -1),
        description,
        year: parseIntSafe(getCell(row, mapping.year ?? -1), currentYear, 1900),
        itemCount: parseIntSafe(getCell(row, mapping.itemCount ?? -1), 1, 1),
        developmentLevel: parseDevelopmentLevel(getCell(row, mapping.developmentLevel ?? -1)),
        rackLocation: getCell(row, mapping.rackLocation ?? -1),
        boxNumber: getCell(row, mapping.boxNumber ?? -1),
        folderNumber: getCell(row, mapping.folderNumber ?? -1),
        retentionActive: parseIntSafe(getCell(row, mapping.retentionActive ?? -1), 2, 0),
        retentionInactive: parseIntSafe(getCell(row, mapping.retentionInactive ?? -1), 3, 0),
        finalAction: parseFinalAction(getCell(row, mapping.finalAction ?? -1)),
        notes: getCell(row, mapping.notes ?? -1)
      })
    }

    return { validBooks: [] as BookInput[], validArchives, invalidCount }
  }, [parsedFile, mode, mapping])

  if (!open || !parsedFile) return null

  const readyCount =
    mode === 'books' ? mappedData.validBooks.length : mappedData.validArchives.length
  const requiredKey = mode === 'books' ? 'title' : 'description'
  const requiredMapped = (mapping[requiredKey] ?? -1) !== -1

  const handleImport = async (): Promise<void> => {
    if (!requiredMapped) {
      setErrorText(
        mode === 'books'
          ? tr('Kolom "Judul Buku" wajib dipetakan terlebih dahulu.', 'The "Book Title" column must be mapped first.')
          : tr(
              'Kolom "Uraian Informasi Arsip" wajib dipetakan terlebih dahulu.',
              'The "Archive Description" column must be mapped first.'
            )
      )
      return
    }
    if (readyCount === 0) {
      setErrorText(tr('Tidak ada baris data yang valid untuk diimpor.', 'No valid rows available to import.'))
      return
    }

    setImporting(true)
    setErrorText('')

    const res =
      mode === 'books'
        ? await window.laStudio.library.bulkImportBooks(mappedData.validBooks, skipDuplicates)
        : await window.laStudio.archives.bulkImport(mappedData.validArchives, skipDuplicates)

    setImporting(false)

    if (res.success) {
      await onImported(res.message)
      onClose()
    } else {
      setErrorText(res.message)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-[2px]">
      <div className="la-panel flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-[var(--la-border)] px-6 py-4">
          <div className="flex items-center gap-3">
            <div
              className={cn(
                'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl',
                mode === 'books'
                  ? 'bg-[var(--la-library-soft)] text-[var(--la-library)]'
                  : 'bg-[var(--la-archives-soft)] text-[var(--la-archives)]'
              )}
            >
              <FileSpreadsheet className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2 className="text-[15px] font-semibold text-[var(--la-ink)]">
                {mode === 'books'
                  ? tr('Impor Massal CSV — Katalog Buku', 'Bulk CSV Import — Book Catalog')
                  : tr('Impor Massal CSV — Daftar Arsip', 'Bulk CSV Import — Archive Register')}
              </h2>
              <p className="text-xs text-[var(--la-ink-muted)]">
                {tr('File:', 'File:')}{' '}
                <strong className="font-mono text-[var(--la-ink)]">{parsedFile.fileName}</strong> •{' '}
                {parsedFile.rows.length} {tr('baris', 'rows')} • {tr('Pemisah:', 'Delimiter:')}{' '}
                <span className="font-mono font-semibold">
                  {parsedFile.delimiter === ';'
                    ? tr('Titik Koma (;)', 'Semicolon (;)')
                    : tr('Koma (,)', 'Comma (,)')}
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void onDownloadTemplate()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--la-border)] bg-[var(--la-surface-subtle)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--la-ink-secondary)] hover:text-[var(--la-ink)]"
            >
              <Download className="h-3.5 w-3.5" />
              {tr('Template CSV', 'CSV Template')}
            </button>
            <button
              type="button"
              onClick={() => void onPickAnotherFile()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--la-border)] bg-[var(--la-surface-subtle)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--la-ink-secondary)] hover:text-[var(--la-ink)]"
            >
              {tr('Ganti File', 'Change File')}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={tr('Tutup', 'Close')}
              className="rounded-lg p-1.5 text-[var(--la-ink-muted)] hover:bg-[var(--la-surface-subtle)] hover:text-[var(--la-ink)]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
          {/* Validation summary strip */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--la-border)] bg-[var(--la-surface-subtle)] px-4 py-3">
            <div className="flex flex-wrap items-center gap-4 text-xs">
              <div className="flex items-center gap-1.5 font-semibold text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="h-4 w-4" />
                <span>
                  {tr(`Siap diimpor: ${readyCount} baris`, `Ready to import: ${readyCount} rows`)}
                </span>
              </div>
              {mappedData.invalidCount > 0 && (
                <div className="flex items-center gap-1.5 font-medium text-amber-700 dark:text-amber-400">
                  <AlertTriangle className="h-4 w-4" />
                  <span>
                    {mode === 'books'
                      ? tr(
                          `Tidak valid (judul kosong): ${mappedData.invalidCount} baris`,
                          `Invalid (empty title): ${mappedData.invalidCount} rows`
                        )
                      : tr(
                          `Tidak valid (uraian kosong): ${mappedData.invalidCount} baris`,
                          `Invalid (empty description): ${mappedData.invalidCount} rows`
                        )}
                  </span>
                </div>
              )}
            </div>

            <label className="flex cursor-pointer items-center gap-2 text-xs text-[var(--la-ink-secondary)] select-none">
              <input
                type="checkbox"
                checked={skipDuplicates}
                onChange={(e) => setSkipDuplicates(e.target.checked)}
                className="h-3.5 w-3.5 rounded accent-[var(--la-accent)]"
              />
              <span>
                {mode === 'books'
                  ? tr('Lewati duplikat berdasarkan ISBN', 'Skip duplicates by ISBN')
                  : tr('Lewati duplikat berdasarkan Nomor Berkas', 'Skip duplicates by File Code')}
              </span>
            </label>
          </div>

          {/* Column mapping grid */}
          <div>
            <h3 className="text-xs font-semibold text-[var(--la-ink)]">
              {tr('Pemetaan Kolom CSV → Field LA Studio', 'CSV Column Mapping → LA Studio Fields')}
            </h3>
            <p className="mt-0.5 text-[11px] text-[var(--la-ink-muted)]">
              {tr(
                'Header CSV dicocokkan otomatis. Sesuaikan lewat dropdown jika nama kolom di file Anda berbeda.',
                'CSV headers are matched automatically. Adjust via dropdowns if your file uses different column names.'
              )}
            </p>

            <div className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {fields.map((field) => {
                const selectedIdx = mapping[field.key] ?? -1
                return (
                  <div
                    key={field.key}
                    className={cn(
                      'rounded-lg border p-2.5',
                      field.required && selectedIdx === -1
                        ? 'border-rose-300 bg-rose-50/50 dark:border-rose-800 dark:bg-rose-950/30'
                        : 'border-[var(--la-border)] bg-[var(--la-surface)]'
                    )}
                  >
                    <label className="block text-[11px] font-semibold text-[var(--la-ink-secondary)]">
                      {isEn ? field.labelEn : field.labelId}
                      {field.required && <span className="ml-0.5 text-rose-500">*</span>}
                    </label>
                    <select
                      value={selectedIdx}
                      onChange={(e) =>
                        setMapping((prev) => ({
                          ...prev,
                          [field.key]: Number(e.target.value)
                        }))
                      }
                      className="la-input mt-1.5 w-full rounded-md px-2 py-1.5 text-xs"
                    >
                      <option value={-1}>
                        {tr('— Abaikan / Tidak dipetakan —', '— Ignore / Unmapped —')}
                      </option>
                      {parsedFile.headers.map((header, idx) => (
                        <option key={`${header}-${idx}`} value={idx}>
                          {header}
                        </option>
                      ))}
                    </select>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Preview table */}
          <div>
            <h3 className="text-xs font-semibold text-[var(--la-ink)]">
              {tr('Pratinjau Data (5 Baris Pertama)', 'Data Preview (First 5 Rows)')}
            </h3>
            <div className="mt-2 overflow-x-auto rounded-xl border border-[var(--la-border)]">
              {mode === 'books' ? (
                <table className="w-full border-collapse text-left text-[11px]">
                  <thead>
                    <tr className="border-b border-[var(--la-border)] bg-[var(--la-surface-subtle)] text-[10px] font-semibold tracking-wider text-[var(--la-ink-muted)] uppercase">
                      <th className="px-3 py-2">{tr('Judul Buku', 'Book Title')}</th>
                      <th className="px-3 py-2">{tr('Pengarang', 'Author')}</th>
                      <th className="px-3 py-2">ISBN</th>
                      <th className="px-3 py-2">{tr('DDC / No. Panggil', 'DDC / Call No.')}</th>
                      <th className="px-3 py-2">Barcode</th>
                      <th className="px-3 py-2 text-center">{tr('Eks', 'Qty')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--la-border)]">
                    {mappedData.validBooks.slice(0, 5).map((book, idx) => (
                      <tr key={idx}>
                        <td className="max-w-[200px] truncate px-3 py-2 font-medium text-[var(--la-ink)]">
                          {book.title}
                        </td>
                        <td className="max-w-[140px] truncate px-3 py-2 text-[var(--la-ink-secondary)]">
                          {book.author || '—'}
                        </td>
                        <td className="px-3 py-2 font-mono text-[var(--la-ink-secondary)]">
                          {book.isbn || '—'}
                        </td>
                        <td className="px-3 py-2 font-mono text-[var(--la-ink-secondary)]">
                          {book.callNumber || book.ddcClass || '—'}
                        </td>
                        <td className="px-3 py-2 font-mono text-[var(--la-ink-secondary)]">
                          {book.barcode || '—'}
                        </td>
                        <td className="px-3 py-2 text-center tabular-nums">{book.copies}</td>
                      </tr>
                    ))}
                    {mappedData.validBooks.length === 0 && (
                      <tr>
                        <td colSpan={6} className="px-3 py-5 text-center text-[var(--la-ink-muted)]">
                          {tr(
                            'Belum ada baris valid. Pastikan kolom Judul Buku sudah dipetakan.',
                            'No valid rows yet. Make sure the Book Title column is mapped.'
                          )}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              ) : (
                <table className="w-full border-collapse text-left text-[11px]">
                  <thead>
                    <tr className="border-b border-[var(--la-border)] bg-[var(--la-surface-subtle)] text-[10px] font-semibold tracking-wider text-[var(--la-ink-muted)] uppercase">
                      <th className="px-3 py-2">{tr('Kode & Berkas', 'Code & File')}</th>
                      <th className="px-3 py-2">{tr('Uraian Informasi Arsip', 'Archive Description')}</th>
                      <th className="px-3 py-2 text-center">{tr('Tahun', 'Year')}</th>
                      <th className="px-3 py-2">{tr('Rak / Boks', 'Rack / Box')}</th>
                      <th className="px-3 py-2">{tr('Retensi (JRA)', 'Retention (JRA)')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--la-border)]">
                    {mappedData.validArchives.slice(0, 5).map((arc, idx) => (
                      <tr key={idx}>
                        <td className="px-3 py-2 font-mono whitespace-nowrap">
                          <span className="font-semibold text-[var(--la-ink)]">
                            {arc.classificationCode || '—'}
                          </span>
                          <div className="text-[10px] text-[var(--la-ink-muted)]">
                            {arc.archiveCode || '—'}
                          </div>
                        </td>
                        <td className="max-w-[240px] truncate px-3 py-2 font-medium text-[var(--la-ink)]">
                          {arc.description}
                        </td>
                        <td className="px-3 py-2 text-center tabular-nums">{arc.year}</td>
                        <td className="px-3 py-2 text-[var(--la-ink-secondary)]">
                          {[arc.rackLocation, arc.boxNumber].filter(Boolean).join(' / ') || '—'}
                        </td>
                        <td className="px-3 py-2 whitespace-nowrap text-[var(--la-ink-secondary)]">
                          {arc.retentionActive} {tr('th', 'y')} + {arc.retentionInactive}{' '}
                          {tr('th', 'y')} → {arc.finalAction}
                        </td>
                      </tr>
                    ))}
                    {mappedData.validArchives.length === 0 && (
                      <tr>
                        <td colSpan={5} className="px-3 py-5 text-center text-[var(--la-ink-muted)]">
                          {tr(
                            'Belum ada baris valid. Pastikan kolom Uraian Informasi Arsip sudah dipetakan.',
                            'No valid rows yet. Make sure the Archive Description column is mapped.'
                          )}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              )}
            </div>
          </div>

          {errorText && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300">
              {errorText}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-[var(--la-border)] px-6 py-4">
          <p className="text-[11px] text-[var(--la-ink-muted)]">
            {tr(
              'Impor diproses dalam 1 transaksi SQLite agar cepat & aman untuk ratusan hingga ribuan baris.',
              'Imports run inside a single SQLite transaction for fast & safe processing of hundreds to thousands of rows.'
            )}
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={importing}
              onClick={onClose}
              className="rounded-lg border border-[var(--la-border)] bg-[var(--la-surface-subtle)] px-4 py-2 text-xs font-medium text-[var(--la-ink-secondary)] hover:text-[var(--la-ink)] disabled:opacity-50"
            >
              {tr('Batal', 'Cancel')}
            </button>
            <button
              type="button"
              disabled={importing || readyCount === 0 || !requiredMapped}
              onClick={() => void handleImport()}
              className={cn(
                'la-btn-3d inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold text-white disabled:opacity-50',
                mode === 'books'
                  ? 'bg-[var(--la-ink)] text-[var(--la-surface)]'
                  : 'bg-[var(--la-archives)]'
              )}
            >
              <Upload className="h-3.5 w-3.5" />
              {importing
                ? tr('Mengimpor...', 'Importing...')
                : tr(`Impor ${readyCount} Data`, `Import ${readyCount} Rows`)}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

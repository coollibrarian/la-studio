import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  CheckCircle2,
  Compass,
  Download,
  FileSpreadsheet,
  Map as MapIcon,
  Pencil,
  Plus,
  ScanBarcode,
  Search,
  Trash2,
  Upload,
  X
} from 'lucide-react'
import type { BookExportFormat, BookGmd, BookRecord, ParsedCsvFile } from '../../../../shared/types'
import { CsvImportModal } from '../../components/ui/csv-import-modal'
import { DdcMainClassIcon, SubjectTag2DIcon } from '../../components/ui/ddc-class-icons'
import { IconCatalogBook } from '../../components/ui/studio-icons'
import { useAppStore } from '../../stores/use-app-store'
import { useLang } from '../../utils/i18n'
import {
  BOOK_GMD_OPTIONS,
  DDC_MAIN_CLASSES,
  parseSubjectTags
} from '../../utils/subject-presets'
import { BatchIsbnModal } from './batch-isbn-modal'
import { BookFormModal } from './book-form-modal'

export function CatalogPage(): React.JSX.Element {
  const { isEn, tr } = useLang()
  const refreshDbInfo = useAppStore((s) => s.refreshDbInfo)
  const [books, setBooks] = useState<BookRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [gmdFilter, setGmdFilter] = useState<'all' | BookGmd>('all')
  const [subjectFilter, setSubjectFilter] = useState('')
  const [ddcClassFilter, setDdcClassFilter] = useState('')
  const [subjectExplorerOpen, setSubjectExplorerOpen] = useState(false)
  const [explorerTab, setExplorerTab] = useState<'subjects' | 'ddc'>('subjects')
  const [explorerSearch, setExplorerSearch] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editingBook, setEditingBook] = useState<BookRecord | null>(null)
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [exporting, setExporting] = useState<BookExportFormat | null>(null)
  const [parsedCsv, setParsedCsv] = useState<ParsedCsvFile | null>(null)
  const [importModalOpen, setImportModalOpen] = useState(false)
  const [batchModalOpen, setBatchModalOpen] = useState(false)

  const showNotice = useCallback((type: 'success' | 'error', text: string) => {
    setNotice({ type, text })
    window.setTimeout(() => setNotice(null), 4000)
  }, [])

  const loadBooks = useCallback(async (query = '') => {
    setLoading(true)
    const res = await window.laStudio.library.listBooks(query)
    if (res.success && res.data) {
      setBooks(res.data)
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadBooks(searchQuery)
    }, 180)
    return () => window.clearTimeout(timer)
  }, [searchQuery, loadBooks])

  const handleOpenAdd = (): void => {
    setEditingBook(null)
    setModalOpen(true)
  }

  const handleOpenEdit = (book: BookRecord): void => {
    setEditingBook(book)
    setModalOpen(true)
  }

  const handleSaved = async (message: string): Promise<void> => {
    await Promise.all([loadBooks(searchQuery), refreshDbInfo()])
    showNotice('success', message)
  }

  const handleDelete = async (book: BookRecord): Promise<void> => {
    const confirmed = window.confirm(
      tr(
        `Hapus buku "${book.title}" dari katalog lokal?`,
        `Delete "${book.title}" from the local catalog?`
      )
    )
    if (!confirmed) return

    const res = await window.laStudio.library.deleteBook(book.id)
    if (res.success) {
      await Promise.all([loadBooks(searchQuery), refreshDbInfo()])
      showNotice('success', res.message)
    } else {
      showNotice('error', res.message)
    }
  }

  const handleExport = async (format: BookExportFormat): Promise<void> => {
    setExporting(format)
    const res = await window.laStudio.library.exportBooks(format)
    setExporting(null)

    if (res.success && res.data) {
      showNotice('success', `${res.message} ${tr('Tersimpan di:', 'Saved to:')} ${res.data.filePath}`)
    } else if (res.message !== 'Ekspor dibatalkan.') {
      showNotice('error', res.message)
    }
  }

  const handlePickImportCsv = async (): Promise<void> => {
    const res = await window.laStudio.system.pickCsv()
    if (res.success && res.data) {
      setParsedCsv(res.data)
      setImportModalOpen(true)
    } else if (res.message !== 'Pemilihan file dibatalkan.') {
      showNotice('error', res.message)
    }
  }

  const handleDownloadTemplate = async (): Promise<void> => {
    const res = await window.laStudio.library.downloadTemplate()
    if (res.success && res.data) {
      showNotice('success', `${res.message} (${res.data.filePath})`)
    } else if (res.message !== 'Unduh template dibatalkan.') {
      showNotice('error', res.message)
    }
  }

  const visibleBooks = useMemo(() => {
    const sf = subjectFilter.trim().toLowerCase()
    return books.filter((book) => {
      if (gmdFilter !== 'all' && (book.gmd || 'Text') !== gmdFilter) return false
      if (ddcClassFilter && !book.ddcClass.trim().startsWith(ddcClassFilter)) return false
      if (!sf) return true
      const tags = parseSubjectTags(book.subjects || '')
      return (
        tags.some((t) => t.toLowerCase() === sf || t.toLowerCase().includes(sf)) ||
        book.title.toLowerCase().includes(sf)
      )
    })
  }, [books, gmdFilter, subjectFilter, ddcClassFilter])

  const dynamicSubjects = useMemo(() => {
    const counts = new Map<string, { label: string; count: number }>()
    for (const book of books) {
      const seenInBook = new Set<string>()
      for (const rawTag of parseSubjectTags(book.subjects || '')) {
        const key = rawTag.toLowerCase()
        if (seenInBook.has(key)) continue
        seenInBook.add(key)
        const existing = counts.get(key)
        if (existing) {
          existing.count += 1
        } else {
          counts.set(key, { label: rawTag, count: 1 })
        }
      }
    }
    return Array.from(counts.values()).sort(
      (a, b) => b.count - a.count || a.label.localeCompare(b.label)
    )
  }, [books])

  const existingSubjectLabels = useMemo(
    () => dynamicSubjects.map((item) => item.label),
    [dynamicSubjects]
  )

  const filteredDynamicSubjects = useMemo(() => {
    const q = explorerSearch.trim().toLowerCase()
    if (!q) return dynamicSubjects
    return dynamicSubjects.filter((item) => item.label.toLowerCase().includes(q))
  }, [dynamicSubjects, explorerSearch])

  const ddcMainClassCounts = useMemo(() => {
    const map: Record<string, number> = {}
    for (const cls of DDC_MAIN_CLASSES) {
      map[cls.prefix] = books.filter((b) => b.ddcClass.trim().startsWith(cls.prefix)).length
    }
    return map
  }, [books])

  const totalCopies = visibleBooks.reduce((sum, item) => sum + item.copies, 0)

  return (
    <div className="space-y-5">
      {/* Feedback banner */}
      {notice && (
        <div
          className={
            notice.type === 'success'
              ? 'flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-300'
              : 'flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-800 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-300'
          }
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span className="break-all">{notice.text}</span>
        </div>
      )}

      {/* Top action bar — 2-row studio toolbar */}
      <div className="la-panel flex flex-col gap-3 rounded-xl p-4">
        {/* Row 1: Search, Filters & Primary Actions */}
        <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative min-w-0 flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--la-ink-muted)]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={tr(
                  'Cari judul, pengarang, ISBN, NLP, subjek...',
                  'Search title, author, ISBN, map sheet, subject...'
                )}
                className="la-input w-full rounded-lg py-2 pr-3 pl-9 text-xs"
              />
            </div>

            <select
              aria-label={tr('Filter Jenis Bahan', 'Filter Material Type')}
              value={gmdFilter}
              onChange={(e) => setGmdFilter(e.target.value as 'all' | BookGmd)}
              className="la-input shrink-0 rounded-lg px-3 py-2 text-xs sm:w-48"
            >
              <option value="all">{tr('Semua Jenis Bahan', 'All Material Types')}</option>
              {BOOK_GMD_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {isEn ? opt.labelEn : opt.labelId}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setSubjectExplorerOpen(true)}
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-[var(--la-border-gold)] bg-[var(--la-accent-soft)] px-3 py-2 text-xs font-semibold text-[var(--la-accent)] transition-colors hover:border-[var(--la-border-gold-strong)]"
            >
              <Compass className="h-3.5 w-3.5" />
              <span>{tr('Jelajah Subjek', 'Browse Subjects')}</span>
            </button>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setBatchModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--la-library)]/40 bg-[var(--la-library-soft)] px-3 py-2 text-xs font-semibold text-[var(--la-library)] transition-colors hover:opacity-90"
            >
              <ScanBarcode className="h-3.5 w-3.5" />
              Batch ISBN
            </button>

            <button
              type="button"
              onClick={handleOpenAdd}
              className="la-btn-3d inline-flex items-center gap-1.5 rounded-lg bg-[var(--la-ink)] px-3.5 py-2 text-xs font-semibold text-[var(--la-surface)]"
            >
              <Plus className="h-3.5 w-3.5" />
              {tr('Tambah Buku', 'Add Book')}
            </button>
          </div>
        </div>

        {/* Row 2: Import & Export Utilities */}
        <div className="flex flex-wrap items-center gap-2 border-t border-[var(--la-border)] pt-3">
          <span className="mr-1 text-[11px] font-medium text-[var(--la-ink-muted)]">
            {tr('Impor & Ekspor:', 'Import & Export:')}
          </span>

          <button
            type="button"
            onClick={() => void handlePickImportCsv()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--la-border)] bg-[var(--la-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--la-ink-secondary)] transition-colors hover:border-[var(--la-library)] hover:text-[var(--la-ink)]"
          >
            <Upload className="h-3.5 w-3.5 text-[var(--la-library)]" />
            {tr('Impor CSV', 'Import CSV')}
          </button>

          <button
            type="button"
            onClick={() => void handleDownloadTemplate()}
            title={tr(
              'Unduh contoh file CSV agar format kolom langsung sesuai',
              'Download a sample CSV file so column headers match automatically'
            )}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--la-border)] bg-[var(--la-surface-subtle)] px-2.5 py-1.5 text-xs font-medium text-[var(--la-ink-muted)] transition-colors hover:border-[var(--la-border-strong)] hover:text-[var(--la-ink)]"
          >
            <Download className="h-3.5 w-3.5" />
            {tr('Template CSV', 'CSV Template')}
          </button>

          <div className="mx-1 hidden h-4 w-px bg-[var(--la-border)] sm:block" />

          <button
            type="button"
            disabled={exporting !== null || books.length === 0}
            onClick={() => void handleExport('slims-csv')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--la-border)] bg-[var(--la-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--la-ink-secondary)] transition-colors hover:border-[var(--la-border-strong)] hover:text-[var(--la-ink)] disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5 text-[var(--la-library)]" />
            {exporting === 'slims-csv' ? tr('Mengekspor...', 'Exporting...') : 'SLiMS CSV'}
          </button>

          <button
            type="button"
            disabled={exporting !== null || books.length === 0}
            onClick={() => void handleExport('inlislite-csv')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--la-border)] bg-[var(--la-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--la-ink-secondary)] transition-colors hover:border-[var(--la-border-strong)] hover:text-[var(--la-ink)] disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
            {exporting === 'inlislite-csv' ? tr('Mengekspor...', 'Exporting...') : 'INLISLite'}
          </button>

          <button
            type="button"
            disabled={exporting !== null || books.length === 0}
            onClick={() => void handleExport('marc21-mrk')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--la-border)] bg-[var(--la-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--la-ink-secondary)] transition-colors hover:border-[var(--la-border-strong)] hover:text-[var(--la-ink)] disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5 text-purple-600 dark:text-purple-400" />
            {exporting === 'marc21-mrk' ? tr('Mengekspor...', 'Exporting...') : 'MARC21'}
          </button>

          <button
            type="button"
            disabled={exporting !== null || books.length === 0}
            onClick={() => void handleExport('excel-csv')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--la-border)] bg-[var(--la-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--la-ink-secondary)] transition-colors hover:border-[var(--la-border-strong)] hover:text-[var(--la-ink)] disabled:opacity-50"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-[var(--la-archives)]" />
            {exporting === 'excel-csv' ? tr('Mengekspor...', 'Exporting...') : 'Excel CSV'}
          </button>
        </div>
      </div>

      {/* Summary strip + Active Filter Chips */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-[var(--la-ink-muted)] tabular-nums">
        <div className="flex flex-wrap items-center gap-2">
          <span>
            {tr('Menampilkan', 'Showing')}{' '}
            <strong className="text-[var(--la-ink)]">{visibleBooks.length}</strong>{' '}
            {tr('judul', 'titles')} ({totalCopies} {tr('eksemplar', 'copies')})
          </span>
          {subjectFilter && (
            <button
              type="button"
              onClick={() => setSubjectFilter('')}
              className="inline-flex items-center gap-1 rounded-full border border-[var(--la-border-gold)] bg-[var(--la-accent-soft)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--la-accent)]"
            >
              <span>
                {tr('Subjek:', 'Subject:')} {subjectFilter}
              </span>
              <X className="h-3 w-3" />
            </button>
          )}
          {ddcClassFilter && (
            <button
              type="button"
              onClick={() => setDdcClassFilter('')}
              className="inline-flex items-center gap-1 rounded-full border border-[var(--la-border-gold)] bg-[var(--la-accent-soft)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--la-accent)]"
            >
              <span>
                DDC {ddcClassFilter}00
              </span>
              <X className="h-3 w-3" />
            </button>
          )}
          {gmdFilter !== 'all' && (
            <button
              type="button"
              onClick={() => setGmdFilter('all')}
              className="inline-flex items-center gap-1 rounded-full border border-[var(--la-border)] bg-[var(--la-surface-subtle)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--la-ink-secondary)]"
            >
              <span>{gmdFilter}</span>
              <X className="h-3 w-3" />
            </button>
          )}
        </div>
        <span>
          {tr(
            'Format SLiMS CSV siap diimpor di Bibliografi → Import Data (SLiMS 9)',
            'SLiMS CSV format ready to import in Bibliography → Data Import (SLiMS 9)'
          )}
        </span>
      </div>

      {/* Data table */}
      <div className="la-panel overflow-hidden rounded-xl">
        {loading ? (
          <div className="divide-y divide-[var(--la-border)] p-4">
            {[1, 2, 3, 4].map((row) => (
              <div key={row} className="flex items-center gap-4 py-3">
                <div className="h-4 w-1/3 animate-pulse rounded bg-[var(--la-surface-subtle)]" />
                <div className="h-4 w-24 animate-pulse rounded bg-[var(--la-surface-subtle)]" />
                <div className="h-4 w-20 animate-pulse rounded bg-[var(--la-surface-subtle)]" />
                <div className="ml-auto h-4 w-16 animate-pulse rounded bg-[var(--la-surface-subtle)]" />
              </div>
            ))}
          </div>
        ) : visibleBooks.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-[var(--la-border)] bg-[var(--la-surface-subtle)] text-[var(--la-library)]">
              <IconCatalogBook className="h-6 w-6" />
            </div>
            <h3 className="mt-3 text-sm font-semibold text-slate-900 dark:text-white">
              {searchQuery
                ? tr('Tidak ada buku yang cocok', 'No matching books found')
                : tr('Katalog lokal masih kosong', 'Local catalog is still empty')}
            </h3>
            <p className="mt-1 max-w-sm text-xs text-slate-500 dark:text-slate-400">
              {searchQuery
                ? tr(
                    'Coba kata kunci pencarian lain atau hapus filter pencarian.',
                    'Try another search keyword or clear the search filter.'
                  )
                : tr(
                    'Mulai tambahkan buku baru lewat pencarian ISBN otomatis maupun input manual.',
                    'Start adding books via automatic ISBN lookup or manual entry.'
                  )}
            </p>
            {!searchQuery && (
              <button
                type="button"
                onClick={handleOpenAdd}
                className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-indigo-500 dark:hover:bg-indigo-400"
              >
                <Plus className="h-3.5 w-3.5" />
                {tr('Tambah Buku Pertama', 'Add First Book')}
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold tracking-wider text-slate-500 uppercase dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
                  <th className="px-4 py-3">{tr('Judul & Pengarang', 'Title & Author')}</th>
                  <th className="px-4 py-3">ISBN</th>
                  <th className="px-4 py-3">{tr('Penerbit / Tahun', 'Publisher / Year')}</th>
                  <th className="px-4 py-3">{tr('Nomor Panggil', 'Call Number')}</th>
                  <th className="px-4 py-3">Barcode</th>
                  <th className="px-4 py-3 text-center">{tr('Eks', 'Copies')}</th>
                  <th className="px-4 py-3 text-right">{tr('Aksi', 'Actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {visibleBooks.map((book) => (
                  <tr
                    key={book.id}
                    className="transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                  >
                    <td className="max-w-xs px-4 py-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-semibold text-[var(--la-ink)]">{book.title}</span>
                        {book.gmd && book.gmd !== 'Text' && (
                          <span className="inline-flex items-center gap-1 rounded bg-[var(--la-accent-soft)] px-1.5 py-0.5 text-[9.5px] font-semibold text-[var(--la-accent)]">
                            {book.gmd === 'Cartographic Material' && <MapIcon className="h-2.5 w-2.5" />}
                            {book.gmd}
                          </span>
                        )}
                        {book.accessStatus && book.accessStatus !== 'Umum' && (
                          <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[9.5px] font-semibold text-amber-600 dark:text-amber-300">
                            {book.accessStatus}
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 truncate text-[11px] text-[var(--la-ink-muted)]">
                        {book.author || '—'}
                        {book.gmd === 'Cartographic Material' && book.cartographicMeta?.sheetNumber && (
                          <span className="ml-2 font-mono text-[10.5px] text-[var(--la-accent)]">
                            NLP {book.cartographicMeta.sheetNumber}
                            {book.cartographicMeta.scale ? ` (${book.cartographicMeta.scale})` : ''}
                          </span>
                        )}
                      </div>
                      {book.subjects && (
                        <div className="mt-1 flex flex-wrap gap-1">
                          {parseSubjectTags(book.subjects)
                            .slice(0, 3)
                            .map((tag) => (
                              <button
                                key={tag}
                                type="button"
                                onClick={() => setSubjectFilter(tag)}
                                className="rounded-full border border-[var(--la-border-gold)] bg-[var(--la-accent-soft)]/60 px-2 py-0.5 text-[10px] font-medium text-[var(--la-accent)] hover:border-[var(--la-border-gold-strong)]"
                              >
                                {tag}
                              </button>
                            ))}
                        </div>
                      )}
                      {book.customMetadata.length > 0 && (
                        <div className="mt-1.5 flex flex-wrap gap-1">
                          {book.customMetadata.slice(0, 3).map((meta, idx) => (
                            <span
                              key={`${meta.key}-${idx}`}
                              className="inline-block rounded border border-[var(--la-border)] bg-[var(--la-surface-subtle)] px-1.5 py-0.5 text-[10px] text-[var(--la-ink-secondary)]"
                            >
                              <strong className="font-medium">{meta.key}:</strong>{' '}
                              {meta.value || '—'}
                            </span>
                          ))}
                          {book.customMetadata.length > 3 && (
                            <span className="inline-block rounded bg-[var(--la-surface-subtle)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--la-ink-muted)]">
                              +{book.customMetadata.length - 3} {tr('lainnya', 'more')}
                            </span>
                          )}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] text-slate-600 dark:text-slate-300">
                      {book.isbn || '—'}
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                      <div>{book.publisher || '—'}</div>
                      {book.publishYear && (
                        <div className="text-[11px] text-slate-400">{book.publishYear}</div>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {book.callNumber ? (
                        <span className="inline-block rounded-md bg-indigo-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300">
                          {book.callNumber}
                        </span>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] text-slate-600 dark:text-slate-300">
                      {book.barcode || '—'}
                    </td>
                    <td className="px-4 py-3 text-center font-medium text-slate-700 dark:text-slate-300">
                      {book.copies}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(book)}
                          title={tr('Edit buku', 'Edit book')}
                          className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-indigo-600 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-indigo-400"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDelete(book)}
                          title={tr('Hapus buku', 'Delete book')}
                          className="rounded-md p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600 dark:text-slate-400 dark:hover:bg-rose-950/50 dark:hover:text-rose-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <BookFormModal
        open={modalOpen}
        editingBook={editingBook}
        nextSequence={books.length + 1}
        existingSubjects={existingSubjectLabels}
        onClose={() => setModalOpen(false)}
        onSaved={handleSaved}
      />

      <CsvImportModal
        open={importModalOpen}
        mode="books"
        parsedFile={parsedCsv}
        onClose={() => setImportModalOpen(false)}
        onPickAnotherFile={handlePickImportCsv}
        onDownloadTemplate={handleDownloadTemplate}
        onImported={handleSaved}
      />

      <BatchIsbnModal
        open={batchModalOpen}
        nextSequence={books.length + 1}
        onClose={() => setBatchModalOpen(false)}
        onSaved={handleSaved}
      />

      {/* Universal Dynamic Subject & DDC Explorer Modal */}
      {subjectExplorerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={tr('Jelajah Subjek & Kelas DDC', 'Browse Subjects & DDC Classes')}
          onClick={() => setSubjectExplorerOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="la-panel flex max-h-[86vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[var(--la-border-strong)] shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4 px-6 pt-5 pb-4">
              <div className="flex items-center gap-3.5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--la-accent-soft)]">
                  <DdcMainClassIcon prefix="9" className="h-8 w-8" />
                </div>
                <div>
                  <h3 className="text-base font-semibold tracking-tight text-[var(--la-ink)]">
                    {tr('Jelajah Subjek & Kelas DDC', 'Browse Subjects & DDC Classes')}
                  </h3>
                  <p className="mt-0.5 text-xs text-[var(--la-ink-muted)]">
                    {tr(
                      'Pilih subjek katalog atau kelas utama DDC untuk menyaring koleksi secara cepat.',
                      'Pick a catalog subject or DDC main class to filter your collection.'
                    )}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSubjectExplorerOpen(false)}
                aria-label={tr('Tutup', 'Close')}
                className="rounded-lg p-1.5 text-[var(--la-ink-muted)] transition-colors hover:bg-black/5 hover:text-[var(--la-ink)] dark:hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Underline Tabs + Search */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--la-border)] px-6">
              <div className="flex items-center gap-5">
                <button
                  type="button"
                  onClick={() => setExplorerTab('subjects')}
                  className={
                    explorerTab === 'subjects'
                      ? 'relative pb-3 text-xs font-semibold text-[var(--la-ink)] after:absolute after:right-0 after:bottom-0 after:left-0 after:h-0.5 after:rounded-full after:bg-[var(--la-accent)]'
                      : 'pb-3 text-xs font-medium text-[var(--la-ink-muted)] transition-colors hover:text-[var(--la-ink)]'
                  }
                >
                  {tr('Subjek Katalog', 'Catalog Subjects')}
                  <span className="ml-1.5 rounded-full bg-[var(--la-surface-subtle)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--la-ink-secondary)]">
                    {dynamicSubjects.length}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setExplorerTab('ddc')}
                  className={
                    explorerTab === 'ddc'
                      ? 'relative pb-3 text-xs font-semibold text-[var(--la-ink)] after:absolute after:right-0 after:bottom-0 after:left-0 after:h-0.5 after:rounded-full after:bg-[var(--la-accent)]'
                      : 'pb-3 text-xs font-medium text-[var(--la-ink-muted)] transition-colors hover:text-[var(--la-ink)]'
                  }
                >
                  {tr('Kelas Utama DDC', 'DDC Main Classes')}
                  <span className="ml-1.5 rounded-full bg-[var(--la-surface-subtle)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--la-ink-secondary)]">
                    000–900
                  </span>
                </button>
              </div>

              {explorerTab === 'subjects' && dynamicSubjects.length > 0 && (
                <div className="relative mb-2.5 w-full sm:w-56">
                  <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[var(--la-ink-muted)]" />
                  <input
                    type="text"
                    value={explorerSearch}
                    onChange={(e) => setExplorerSearch(e.target.value)}
                    placeholder={tr('Cari subjek...', 'Filter subjects...')}
                    className="la-input w-full rounded-lg py-1.5 pr-2.5 pl-8 text-xs"
                  />
                </div>
              )}
            </div>

            {/* Tab Content */}
            <div className="flex-1 overflow-y-auto px-6 py-5">
              {explorerTab === 'subjects' ? (
                filteredDynamicSubjects.length === 0 ? (
                  <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--la-border)] bg-[var(--la-surface-subtle)]/50 px-6 py-10 text-center">
                    <SubjectTag2DIcon subject="tag" className="h-12 w-12" />
                    <p className="mt-3 text-sm font-semibold text-[var(--la-ink)]">
                      {dynamicSubjects.length === 0
                        ? tr('Belum ada tajuk subjek di katalog ini', 'No subject headings in this catalog yet')
                        : tr('Subjek tidak ditemukan', 'No matching subjects found')}
                    </p>
                    <p className="mt-1 max-w-md text-xs leading-relaxed text-[var(--la-ink-muted)]">
                      {dynamicSubjects.length === 0
                        ? tr(
                            'Saat Anda mengisi kolom Tajuk Subjek pada koleksi, seluruh subjek akan otomatis tampil di sini lengkap dengan jumlah judulnya.',
                            'Once you add Subject Headings to your catalog records, they will automatically appear here with live item counts.'
                          )
                        : tr('Coba kata kunci pencarian lain.', 'Try a different search keyword.')}
                    </p>
                    {dynamicSubjects.length === 0 && (
                      <button
                        type="button"
                        onClick={() => setExplorerTab('ddc')}
                        className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-[var(--la-border-gold)] bg-[var(--la-accent-soft)] px-3.5 py-1.5 text-xs font-semibold text-[var(--la-accent)] transition-colors hover:border-[var(--la-border-gold-strong)]"
                      >
                        {tr('Lihat Kelas Utama DDC (000–900)', 'Browse DDC Main Classes (000–900)')}
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {filteredDynamicSubjects.map((item) => {
                      const active = subjectFilter.toLowerCase() === item.label.toLowerCase()
                      return (
                        <button
                          key={item.label}
                          type="button"
                          onClick={() => {
                            setSubjectFilter(active ? '' : item.label)
                            setSubjectExplorerOpen(false)
                          }}
                          className="group flex items-center gap-3 rounded-xl border border-[var(--la-border)] bg-[var(--la-surface)] p-3 text-left transition-all duration-150 hover:-translate-y-0.5 hover:border-[var(--la-border-strong)] hover:bg-[var(--la-surface-subtle)]"
                          style={
                            active
                              ? {
                                  borderColor: 'var(--la-border-gold-strong)',
                                  backgroundColor: 'var(--la-accent-soft)'
                                }
                              : undefined
                          }
                        >
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--la-surface-subtle)] transition-transform duration-150 group-hover:scale-105">
                            <SubjectTag2DIcon subject={item.label} className="h-7 w-7" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="truncate text-[13px] font-semibold text-[var(--la-ink)]">
                              {item.label}
                            </div>
                            <div className="text-[11px] text-[var(--la-ink-muted)]">
                              {tr('Tajuk subjek katalog', 'Catalog subject heading')}
                            </div>
                          </div>
                          <span className="shrink-0 rounded-full bg-[var(--la-surface-subtle)] px-2.5 py-1 font-mono text-[11px] font-semibold text-[var(--la-ink-secondary)]">
                            {item.count}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                )
              ) : (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {DDC_MAIN_CLASSES.map((cls) => {
                    const count = ddcMainClassCounts[cls.prefix] ?? 0
                    const active = ddcClassFilter === cls.prefix
                    return (
                      <button
                        key={cls.code}
                        type="button"
                        onClick={() => {
                          setDdcClassFilter(active ? '' : cls.prefix)
                          setSubjectExplorerOpen(false)
                        }}
                        className="group flex items-center gap-3.5 rounded-xl border border-[var(--la-border)] bg-[var(--la-surface)] p-3 text-left transition-all duration-150 hover:-translate-y-0.5 hover:border-[var(--la-border-strong)] hover:bg-[var(--la-surface-subtle)]"
                        style={
                          active
                            ? {
                                borderColor: 'var(--la-border-gold-strong)',
                                backgroundColor: 'var(--la-accent-soft)'
                              }
                            : undefined
                        }
                      >
                        <div
                          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-transform duration-150 group-hover:scale-105"
                          style={{ backgroundColor: `${cls.accentColor}1c` }}
                        >
                          <DdcMainClassIcon prefix={cls.prefix} className="h-8 w-8" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-[13px] font-semibold text-[var(--la-ink)]">
                            {isEn ? cls.labelEn : cls.labelId}
                          </div>
                          <div className="mt-0.5 font-mono text-[11px] text-[var(--la-ink-muted)]">
                            DDC {cls.code}–{cls.prefix}99
                          </div>
                        </div>
                        <span
                          className={
                            count > 0 || active
                              ? 'shrink-0 rounded-full bg-[var(--la-accent-soft)] px-2.5 py-1 font-mono text-[11px] font-semibold text-[var(--la-accent)]'
                              : 'shrink-0 rounded-full bg-[var(--la-surface-subtle)] px-2.5 py-1 font-mono text-[11px] text-[var(--la-ink-muted)]'
                          }
                        >
                          {count} {tr('judul', 'titles')}
                        </span>
                      </button>
                    )
                  })}
                </div>
              )}
            </div>

            {(subjectFilter || ddcClassFilter) && (
              <div className="flex items-center justify-between border-t border-[var(--la-border)] bg-[var(--la-surface-subtle)]/50 px-6 py-3">
                <span className="text-xs text-[var(--la-ink-muted)]">
                  {tr('Filter aktif sedang diterapkan pada katalog.', 'An active filter is currently applied.')}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setSubjectFilter('')
                    setDdcClassFilter('')
                    setSubjectExplorerOpen(false)
                  }}
                  className="text-xs font-semibold text-[var(--la-accent)] hover:underline"
                >
                  {tr('Reset Filter', 'Reset Filters')}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

import { useCallback, useEffect, useState } from 'react'
import {
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Pencil,
  Plus,
  ScanBarcode,
  Search,
  Trash2,
  Upload
} from 'lucide-react'
import type { BookExportFormat, BookRecord, ParsedCsvFile } from '../../../../shared/types'
import { CsvImportModal } from '../../components/ui/csv-import-modal'
import { IconCatalogBook } from '../../components/ui/studio-icons'
import { useAppStore } from '../../stores/use-app-store'
import { useLang } from '../../utils/i18n'
import { BatchIsbnModal } from './batch-isbn-modal'
import { BookFormModal } from './book-form-modal'

export function CatalogPage(): React.JSX.Element {
  const { tr } = useLang()
  const refreshDbInfo = useAppStore((s) => s.refreshDbInfo)
  const [books, setBooks] = useState<BookRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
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

  const totalCopies = books.reduce((sum, item) => sum + item.copies, 0)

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

      {/* Top action bar */}
      <div className="la-panel flex flex-col gap-3 rounded-xl p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-sm">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--la-ink-muted)]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={tr(
              'Cari judul, pengarang, ISBN, nomor panggil...',
              'Search title, author, ISBN, call number...'
            )}
            className="la-input w-full rounded-lg py-2 pr-3 pl-9 text-xs"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void handlePickImportCsv()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--la-border)] bg-[var(--la-surface)] px-3 py-2 text-xs font-medium text-[var(--la-ink-secondary)] transition-colors hover:border-[var(--la-library)] hover:text-[var(--la-ink)]"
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
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--la-border)] bg-[var(--la-surface-subtle)] px-2.5 py-2 text-xs font-medium text-[var(--la-ink-muted)] transition-colors hover:border-[var(--la-border-strong)] hover:text-[var(--la-ink)]"
          >
            <Download className="h-3.5 w-3.5" />
            {tr('Template CSV', 'CSV Template')}
          </button>

          <button
            type="button"
            disabled={exporting !== null || books.length === 0}
            onClick={() => void handleExport('slims-csv')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--la-border)] bg-[var(--la-surface)] px-3 py-2 text-xs font-medium text-[var(--la-ink-secondary)] transition-colors hover:border-[var(--la-border-strong)] hover:text-[var(--la-ink)] disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5 text-[var(--la-library)]" />
            {exporting === 'slims-csv' ? tr('Mengekspor...', 'Exporting...') : 'SLiMS CSV'}
          </button>

          <button
            type="button"
            disabled={exporting !== null || books.length === 0}
            onClick={() => void handleExport('inlislite-csv')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--la-border)] bg-[var(--la-surface)] px-3 py-2 text-xs font-medium text-[var(--la-ink-secondary)] transition-colors hover:border-[var(--la-border-strong)] hover:text-[var(--la-ink)] disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
            {exporting === 'inlislite-csv' ? tr('Mengekspor...', 'Exporting...') : 'INLISLite'}
          </button>

          <button
            type="button"
            disabled={exporting !== null || books.length === 0}
            onClick={() => void handleExport('marc21-mrk')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--la-border)] bg-[var(--la-surface)] px-3 py-2 text-xs font-medium text-[var(--la-ink-secondary)] transition-colors hover:border-[var(--la-border-strong)] hover:text-[var(--la-ink)] disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5 text-purple-600 dark:text-purple-400" />
            {exporting === 'marc21-mrk' ? tr('Mengekspor...', 'Exporting...') : 'MARC21'}
          </button>

          <button
            type="button"
            disabled={exporting !== null || books.length === 0}
            onClick={() => void handleExport('excel-csv')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--la-border)] bg-[var(--la-surface)] px-3 py-2 text-xs font-medium text-[var(--la-ink-secondary)] transition-colors hover:border-[var(--la-border-strong)] hover:text-[var(--la-ink)] disabled:opacity-50"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-[var(--la-archives)]" />
            {exporting === 'excel-csv' ? tr('Mengekspor...', 'Exporting...') : 'Excel CSV'}
          </button>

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

      {/* Summary strip */}
      <div className="flex items-center justify-between px-1 text-xs text-[var(--la-ink-muted)] tabular-nums">
        <span>
          {tr('Menampilkan', 'Showing')}{' '}
          <strong className="text-[var(--la-ink)]">{books.length}</strong>{' '}
          {tr('judul', 'titles')} ({totalCopies} {tr('eksemplar', 'copies')})
        </span>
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
        ) : books.length === 0 ? (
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
                {books.map((book) => (
                  <tr
                    key={book.id}
                    className="transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                  >
                    <td className="max-w-xs px-4 py-3">
                      <div className="font-semibold text-[var(--la-ink)]">{book.title}</div>
                      <div className="mt-0.5 truncate text-[11px] text-[var(--la-ink-muted)]">
                        {book.author || '—'}
                      </div>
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
    </div>
  )
}

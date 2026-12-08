import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Check,
  CheckCircle2,
  Copy,
  Plus,
  Printer,
  Search,
  Trash2
} from 'lucide-react'
import type { BookRecord } from '../../../../shared/types'
import {
  IconCallNumberStamp,
  IconDdcIndex,
  IconSpineBarcode
} from '../../components/ui/studio-icons'
import { useAppStore } from '../../stores/use-app-store'
import { buildCode39SvgString, sanitizeCode39Value } from '../../utils/barcode-svg'
import { cn } from '../../utils/cn'
import {
  DDC_CATALOG,
  DDC_MAIN_CLASSES,
  generateCallNumber,
  parseCallNumberLines
} from '../../utils/ddc-helper'
import {
  buildBookLabelsPrintHtml,
  getDdcColorMeta,
  LABEL_PAPER_PRESETS,
  type LabelLayoutMode,
  type LabelPaperPreset,
  type PrintableBookLabel
} from './label-print-template'

type ActiveTab = 'generator' | 'printer'

export function LabelsPage(): React.JSX.Element {
  const { settings } = useAppStore()
  const [activeTab, setActiveTab] = useState<ActiveTab>('generator')

  // Tab 1: DDC Directory + Call Number Builder state
  const [ddcSearch, setDdcSearch] = useState('')
  const [ddcClassFilter, setDdcClassFilter] = useState('school')
  const [prefix, setPrefix] = useState('')
  const [ddcCode, setDdcCode] = useState('813')
  const [author, setAuthor] = useState('Andrea Hirata')
  const [title, setTitle] = useState('Laskar Pelangi')
  const [customBarcode, setCustomBarcode] = useState('B00001')
  const [manualCallNumber, setManualCallNumber] = useState('')
  const [copiedNotice, setCopiedNotice] = useState(false)

  // Tab 2: Print Queue + Catalog Books state
  const [catalogBooks, setCatalogBooks] = useState<BookRecord[]>([])
  const [selectedBookIds, setSelectedBookIds] = useState<number[]>([])
  const [customQueue, setCustomQueue] = useState<PrintableBookLabel[]>([])
  const [layoutMode, setLayoutMode] = useState<LabelLayoutMode>('combined')
  const [paperPreset, setPaperPreset] = useState<LabelPaperPreset>('a4-grid')
  const [useDdcColorCode, setUseDdcColorCode] = useState(true)
  const [showInstitutionHeader, setShowInstitutionHeader] = useState(true)
  const [exportingPdf, setExportingPdf] = useState(false)
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const showNotice = useCallback((type: 'success' | 'error', text: string) => {
    setNotice({ type, text })
    window.setTimeout(() => setNotice(null), 4000)
  }, [])

  useEffect(() => {
    const loadCatalog = async (): Promise<void> => {
      const res = await window.laStudio.library.listBooks()
      if (res.success && res.data) {
        setCatalogBooks(res.data)
      }
    }
    void loadCatalog()
  }, [])

  const filteredDdc = useMemo(() => {
    const q = ddcSearch.trim().toLowerCase()
    return DDC_CATALOG.filter((item) => {
      const matchesFilter =
        ddcClassFilter === 'all'
          ? true
          : ddcClassFilter === 'school'
            ? Boolean(item.isSchoolPreset)
            : item.mainClass === ddcClassFilter

      if (!matchesFilter) return false
      if (!q) return true
      return (
        item.code.toLowerCase().includes(q) ||
        item.label.toLowerCase().includes(q) ||
        item.examples.toLowerCase().includes(q)
      )
    })
  }, [ddcSearch, ddcClassFilter])

  const computedCallNumber = useMemo(
    () => manualCallNumber.trim() || generateCallNumber(ddcCode, author, title, prefix),
    [manualCallNumber, ddcCode, author, title, prefix]
  )

  const previewLines = useMemo(() => parseCallNumberLines(computedCallNumber), [computedCallNumber])

  const previewBarcodeSvg = useMemo(
    () => buildCode39SvgString(customBarcode || 'B00001', { height: 34, narrowWidth: 1.4 }),
    [customBarcode]
  )

  const handleCopyCallNumber = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(computedCallNumber)
      setCopiedNotice(true)
      window.setTimeout(() => setCopiedNotice(false), 1800)
    } catch {
      showNotice('error', 'Gagal menyalin ke clipboard.')
    }
  }

  const handleAddBuilderToQueue = (): void => {
    const newItem: PrintableBookLabel = {
      id: `custom-${Date.now()}`,
      title: title.trim() || 'Tanpa Judul',
      callNumber: computedCallNumber,
      barcode: sanitizeCode39Value(customBarcode || 'B00001'),
      copies: 1
    }
    setCustomQueue((prev) => [...prev, newItem])
    showNotice('success', `Label "${newItem.callNumber}" ditambahkan ke antrean cetak PDF.`)
  }

  const toggleBookSelection = (id: number): void => {
    setSelectedBookIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    )
  }

  const toggleSelectAllBooks = (): void => {
    if (selectedBookIds.length === catalogBooks.length) {
      setSelectedBookIds([])
    } else {
      setSelectedBookIds(catalogBooks.map((b) => b.id))
    }
  }

  const combinedPrintItems: PrintableBookLabel[] = useMemo(() => {
    const fromCatalog = catalogBooks
      .filter((b) => selectedBookIds.includes(b.id))
      .map((b) => ({
        id: `book-${b.id}`,
        title: b.title,
        callNumber: b.callNumber || generateCallNumber(b.ddcClass, b.author, b.title),
        barcode: b.barcode || `B${String(b.id).padStart(5, '0')}`,
        copies: b.copies
      }))
    return [...fromCatalog, ...customQueue]
  }, [catalogBooks, selectedBookIds, customQueue])

  const totalStickerCount = useMemo(
    () => combinedPrintItems.reduce((sum, item) => sum + Math.max(1, item.copies), 0),
    [combinedPrintItems]
  )

  const handleExportPdf = async (): Promise<void> => {
    if (combinedPrintItems.length === 0) {
      showNotice('error', 'Pilih minimal 1 buku atau tambahkan label ke antrean cetak.')
      return
    }

    setExportingPdf(true)
    const isThermal = paperPreset === 'thermal-50x30' || paperPreset === 'thermal-80x40'
    const html = buildBookLabelsPrintHtml(combinedPrintItems, {
      mode: layoutMode,
      paperPreset,
      useDdcColorCode,
      institutionName: settings.institutionName,
      showInstitutionHeader
    })

    const dateStamp = new Date().toISOString().slice(0, 10)
    const res = await window.laStudio.system.exportPdf({
      html,
      defaultFileName: `la-studio-label-buku-${paperPreset}-${dateStamp}.pdf`,
      landscape: false,
      preferCssPageSize: isThermal,
      zeroMargins: isThermal
    })
    setExportingPdf(false)

    if (res.success) {
      showNotice('success', res.message)
    } else if (res.message !== 'Ekspor PDF dibatalkan.') {
      showNotice('error', res.message)
    }
  }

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

      {/* Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
          <button
            type="button"
            onClick={() => setActiveTab('generator')}
            className={cn(
              'inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors',
              activeTab === 'generator'
                ? 'bg-slate-900 text-white dark:bg-indigo-500'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
            )}
          >
            <IconDdcIndex className="h-4 w-4" />
            Panduan DDC & Generator Nomor Panggil
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('printer')}
            className={cn(
              'inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors',
              activeTab === 'printer'
                ? 'bg-slate-900 text-white dark:bg-indigo-500'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
            )}
          >
            <Printer className="h-3.5 w-3.5" />
            Cetak Label & Barcode (PDF)
            {combinedPrintItems.length > 0 && (
              <span className="rounded-full bg-indigo-500/20 px-1.5 py-0.5 text-[10px] font-bold">
                {totalStickerCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* TAB 1: DDC DIRECTORY + CALL NUMBER BUILDER */}
      {activeTab === 'generator' && (
        <div className="grid gap-5 lg:grid-cols-12">
          {/* Left: Searchable DDC Directory */}
          <div className="flex flex-col rounded-xl border border-slate-200 bg-white p-4 lg:col-span-7 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Panduan Cepat Klasifikasi DDC
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  100 Divisi DDC + Kelas Populer Indonesia. Klik kelas untuk langsung dipakai.
                </p>
              </div>
              <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                {filteredDdc.length} kelas
              </span>
            </div>

            <div className="relative mt-3">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={ddcSearch}
                onChange={(e) => setDdcSearch(e.target.value)}
                placeholder="Cari subjek: matematika, islam, novel, sejarah indonesia, komputer..."
                className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-xs text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            {/* Class filter pills */}
            <div className="mt-3 flex flex-wrap gap-1.5">
              {DDC_MAIN_CLASSES.map((cls) => (
                <button
                  key={cls.code}
                  type="button"
                  onClick={() => setDdcClassFilter(cls.code)}
                  className={cn(
                    'rounded-md px-2 py-1 text-[11px] font-medium transition-colors',
                    ddcClassFilter === cls.code
                      ? 'bg-indigo-600 text-white dark:bg-indigo-500'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                  )}
                >
                  {cls.name}
                </button>
              ))}
            </div>

            {/* Scrollable DDC list */}
            <div className="mt-3 max-h-[420px] space-y-1.5 overflow-y-auto pr-1">
              {filteredDdc.map((item) => {
                const selected = ddcCode === item.code
                return (
                  <button
                    key={`${item.code}-${item.label}`}
                    type="button"
                    onClick={() => {
                      if (item.code === 'R' || item.code === 'F') {
                        setPrefix(item.code)
                      } else {
                        setDdcCode(item.code)
                      }
                      setManualCallNumber('')
                    }}
                    className={cn(
                      'flex w-full items-start justify-between gap-3 rounded-lg border p-2.5 text-left transition-colors',
                      selected
                        ? 'border-indigo-500 bg-indigo-50/70 dark:border-indigo-400 dark:bg-indigo-950/50'
                        : 'border-slate-100 hover:border-slate-200 hover:bg-slate-50 dark:border-slate-800 dark:hover:border-slate-700 dark:hover:bg-slate-800/50'
                    )}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-indigo-700 dark:text-indigo-400">
                          {item.code}
                        </span>
                        <span className="truncate text-xs font-medium text-slate-800 dark:text-slate-200">
                          {item.label.replace(`${item.code} — `, '')}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-slate-400">
                        {item.examples}
                      </p>
                    </div>
                    {item.isSchoolPreset && (
                      <span className="shrink-0 rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
                        Populer
                      </span>
                    )}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Right: Call Number Builder & Live Label Preview */}
          <div className="space-y-4 lg:col-span-5">
            <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center gap-2">
                <IconCallNumberStamp className="h-4 w-4 text-[var(--la-library)]" />
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Penyusun Nomor Panggil
                </h2>
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                    Kode Koleksi (Opsional)
                  </label>
                  <select
                    value={prefix}
                    onChange={(e) => {
                      setPrefix(e.target.value)
                      setManualCallNumber('')
                    }}
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  >
                    <option value="">Umum (tanpa kode)</option>
                    <option value="R">R — Referensi</option>
                    <option value="F">F — Fiksi</option>
                    <option value="P">P — Pelajaran / Teks</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                    Nomor DDC (Bisa Ketik Rinci)
                  </label>
                  <input
                    type="text"
                    value={ddcCode}
                    onChange={(e) => {
                      setDdcCode(e.target.value)
                      setManualCallNumber('')
                    }}
                    placeholder="Contoh: 813 atau 005.133"
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                    Pengarang
                  </label>
                  <input
                    type="text"
                    value={author}
                    onChange={(e) => {
                      setAuthor(e.target.value)
                      setManualCallNumber('')
                    }}
                    placeholder="Nama pengarang"
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                    Judul Buku
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => {
                      setTitle(e.target.value)
                      setManualCallNumber('')
                    }}
                    placeholder="Judul buku"
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                    Kode Barcode (Code-39)
                  </label>
                  <input
                    type="text"
                    value={customBarcode}
                    onChange={(e) => setCustomBarcode(e.target.value)}
                    placeholder="B00001"
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                    Hasil Nomor Panggil (Edit Manual Jika Perlu)
                  </label>
                  <input
                    type="text"
                    value={computedCallNumber}
                    onChange={(e) => setManualCallNumber(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-indigo-200 bg-indigo-50/40 px-3 py-2 font-mono text-sm font-bold text-indigo-900 focus:border-indigo-500 focus:outline-none dark:border-indigo-900 dark:bg-indigo-950/40 dark:text-indigo-200"
                  />
                </div>
              </div>

              {/* Realistic Live Sticker Preview */}
              <div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-950/50">
                <p className="mb-2 text-center text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
                  Preview Stiker Punggung + Barcode
                </p>
                <div className="mx-auto flex max-w-xs overflow-hidden rounded border border-slate-400 bg-white text-slate-900 shadow-xs">
                  <div className="flex w-1/3 flex-col items-center justify-center border-r border-slate-300 py-2">
                    <div className="w-full truncate border-b border-slate-200 px-1 pb-1 text-center text-[7px] font-bold uppercase">
                      {settings.institutionName || 'PERPUSTAKAAN'}
                    </div>
                    <div className="flex flex-1 flex-col items-center justify-center py-2 font-mono text-sm leading-tight font-bold">
                      {previewLines.map((line, idx) => (
                        <span key={`${line}-${idx}`}>{line}</span>
                      ))}
                    </div>
                  </div>
                  <div className="flex w-2/3 flex-col items-center justify-center px-2 py-2">
                    <div className="w-full truncate text-center text-[9px] font-semibold text-slate-700">
                      {title || 'Judul Buku'}
                    </div>
                    <div
                      className="mt-1 w-full"
                      dangerouslySetInnerHTML={{ __html: previewBarcodeSvg }}
                    />
                    <div className="mt-0.5 font-mono text-[10px] font-bold tracking-widest">
                      {sanitizeCode39Value(customBarcode || 'B00001')}
                    </div>
                  </div>
                </div>
              </div>

              {/* Action buttons */}
              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => void handleCopyCallNumber()}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  {copiedNotice ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-500" />
                      Tersalin
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Salin Nomor
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleAddBuilderToQueue}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-indigo-500 dark:hover:bg-indigo-400"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Masukkan ke Antrean Cetak
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PRINT LABELS & BARCODES (PDF) */}
      {activeTab === 'printer' && (
        <div className="grid gap-5 lg:grid-cols-12">
          {/* Left: Select from Catalog + Custom Queue */}
          <div className="space-y-4 lg:col-span-5">
            <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                    Pilih dari Katalog Cepat
                  </h2>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Centang buku yang ingin dicetak labelnya.
                  </p>
                </div>
                {catalogBooks.length > 0 && (
                  <button
                    type="button"
                    onClick={toggleSelectAllBooks}
                    className="text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                  >
                    {selectedBookIds.length === catalogBooks.length ? 'Batal Semua' : 'Pilih Semua'}
                  </button>
                )}
              </div>

              {catalogBooks.length === 0 ? (
                <p className="mt-4 rounded-lg bg-slate-50 p-4 text-center text-xs text-slate-500 dark:bg-slate-950 dark:text-slate-400">
                  Belum ada buku di Katalog Cepat. Tambahkan buku di menu Katalog Cepat atau gunakan
                  tab Generator di sebelah untuk membuat label cepat.
                </p>
              ) : (
                <div className="mt-3 max-h-64 space-y-1.5 overflow-y-auto pr-1">
                  {catalogBooks.map((book) => {
                    const checked = selectedBookIds.includes(book.id)
                    return (
                      <label
                        key={book.id}
                        className={cn(
                          'flex cursor-pointer items-center gap-2.5 rounded-lg border p-2.5 text-xs transition-colors',
                          checked
                            ? 'border-indigo-500 bg-indigo-50/50 dark:border-indigo-400 dark:bg-indigo-950/40'
                            : 'border-slate-100 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/40'
                        )}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleBookSelection(book.id)}
                          className="h-3.5 w-3.5 rounded accent-indigo-600"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="truncate font-semibold text-slate-900 dark:text-white">
                            {book.title}
                          </div>
                          <div className="flex items-center gap-2 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                            <span>{book.callNumber || 'Tanpa Call No.'}</span>
                            <span>•</span>
                            <span>{book.barcode || 'Auto'}</span>
                            <span>•</span>
                            <span>{book.copies} eks</span>
                          </div>
                        </div>
                      </label>
                    )
                  })}
                </div>
              )}
            </div>

            {/* Custom queue items added from Generator */}
            {customQueue.length > 0 && (
              <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                <h3 className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  Label Tambahan dari Generator ({customQueue.length})
                </h3>
                <div className="mt-2 space-y-1.5">
                  {customQueue.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between rounded-lg border border-slate-100 px-3 py-2 text-xs dark:border-slate-800"
                    >
                      <div className="min-w-0">
                        <div className="truncate font-medium text-slate-900 dark:text-white">
                          {item.title}
                        </div>
                        <div className="font-mono text-[11px] text-slate-500">
                          {item.callNumber} • {item.barcode}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setCustomQueue((prev) => prev.filter((q) => q.id !== item.id))
                        }
                        className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right: Print Settings + A4 Live Preview + PDF Export */}
          <div className="rounded-xl border border-slate-200 bg-white p-4 lg:col-span-7 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
              <div className="flex flex-wrap items-center gap-2">
                {(
                  [
                    { id: 'combined', label: 'Punggung + Barcode' },
                    { id: 'spine', label: 'Punggung Saja' },
                    { id: 'barcode', label: 'Barcode Saja' }
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setLayoutMode(opt.id)}
                    className={cn(
                      'rounded-lg px-3 py-1.5 text-xs font-medium transition-colors',
                      layoutMode === opt.id
                        ? 'bg-indigo-600 text-white dark:bg-indigo-500'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                disabled={exportingPdf || combinedPrintItems.length === 0}
                onClick={() => void handleExportPdf()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50 dark:bg-indigo-500 dark:hover:bg-indigo-400"
              >
                <Printer className="h-3.5 w-3.5" />
                {exportingPdf ? 'Membuat PDF...' : `Simpan PDF (${totalStickerCount} stiker)`}
              </button>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-4">
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={showInstitutionHeader}
                    onChange={(e) => setShowInstitutionHeader(e.target.checked)}
                    className="h-3.5 w-3.5 rounded accent-indigo-600"
                  />
                  Tampilkan nama instansi
                </label>

                <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={useDdcColorCode}
                    onChange={(e) => setUseDdcColorCode(e.target.checked)}
                    className="h-3.5 w-3.5 rounded accent-indigo-600"
                  />
                  Kode Warna DDC (000–900)
                </label>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Kertas / Stiker:
                </span>
                <select
                  value={paperPreset}
                  onChange={(e) => setPaperPreset(e.target.value as LabelPaperPreset)}
                  className="la-input rounded-lg px-2.5 py-1 text-xs font-medium"
                >
                  {LABEL_PAPER_PRESETS.map((preset) => (
                    <option key={preset.id} value={preset.id}>
                      {preset.label} — {preset.detail}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Preview area */}
            <div className="mt-4 min-h-[340px] rounded-xl border border-dashed border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/60">
              {combinedPrintItems.length === 0 ? (
                <div className="flex h-64 flex-col items-center justify-center text-center">
                  <IconSpineBarcode className="h-9 w-9 text-[var(--la-ink-muted)]" />
                  <p className="mt-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                    Belum ada stiker di antrean cetak
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-400">
                    Centang buku dari katalog di kiri atau tambahkan dari tab Generator.
                  </p>
                </div>
              ) : (
                <div
                  className={cn(
                    'grid gap-3',
                    layoutMode === 'spine'
                      ? 'grid-cols-2 sm:grid-cols-4'
                      : layoutMode === 'barcode'
                        ? 'grid-cols-1 sm:grid-cols-3'
                        : 'grid-cols-1 sm:grid-cols-2'
                  )}
                >
                  {combinedPrintItems.map((item) => {
                    const lines = parseCallNumberLines(item.callNumber)
                    const svg = buildCode39SvgString(item.barcode, { height: 30, narrowWidth: 1.3 })
                    const ddcColor = getDdcColorMeta(item.callNumber)
                    const headerStyle = useDdcColorCode
                      ? { backgroundColor: ddcColor.bg, color: ddcColor.text }
                      : undefined
                    return (
                      <div
                        key={item.id}
                        className="relative overflow-hidden rounded border border-dashed border-slate-400 bg-white text-slate-900 shadow-2xs"
                      >
                        {item.copies > 1 && (
                          <span className="absolute top-1 right-1 rounded bg-indigo-600 px-1.5 py-0.5 text-[9px] font-bold text-white">
                            ×{item.copies}
                          </span>
                        )}

                        {layoutMode === 'spine' && (
                          <div className="flex min-h-[96px] flex-col">
                            {showInstitutionHeader ? (
                              <div
                                style={headerStyle}
                                className="truncate bg-slate-900 px-1.5 py-1 text-center text-[7px] font-bold text-white uppercase"
                              >
                                {settings.institutionName || 'PERPUSTAKAAN'}
                              </div>
                            ) : useDdcColorCode ? (
                              <div className="h-1.5 w-full" style={{ backgroundColor: ddcColor.bg }} />
                            ) : null}
                            <div className="flex flex-1 flex-col items-center justify-center py-2 font-mono text-xs leading-tight font-bold">
                              {lines.map((l, i) => (
                                <span key={`${l}-${i}`}>{l}</span>
                              ))}
                            </div>
                          </div>
                        )}

                        {layoutMode === 'barcode' && (
                          <div className="pb-2 text-center">
                            {showInstitutionHeader ? (
                              <div
                                style={headerStyle}
                                className="truncate bg-slate-900 px-2 py-1 text-[7px] font-bold text-white uppercase"
                              >
                                {settings.institutionName || 'PERPUSTAKAAN'}
                              </div>
                            ) : useDdcColorCode ? (
                              <div className="h-1.5 w-full" style={{ backgroundColor: ddcColor.bg }} />
                            ) : null}
                            <div className="truncate px-2 pt-1.5 text-[9px] font-semibold text-slate-700">
                              {item.title}
                            </div>
                            <div
                              className="px-2 pt-1"
                              dangerouslySetInnerHTML={{ __html: svg }}
                            />
                            <div className="font-mono text-[9px] font-bold tracking-wider">
                              {sanitizeCode39Value(item.barcode)}
                            </div>
                          </div>
                        )}

                        {layoutMode === 'combined' && (
                          <div className="flex min-h-[88px]">
                            <div className="flex w-1/3 flex-col items-center justify-center border-r border-slate-300">
                              {showInstitutionHeader ? (
                                <div
                                  style={headerStyle}
                                  className="w-full truncate border-b border-slate-200 px-1 py-0.5 text-center text-[6.5px] font-bold uppercase"
                                >
                                  {settings.institutionName || 'PERPUSTAKAAN'}
                                </div>
                              ) : useDdcColorCode ? (
                                <div className="h-1.5 w-full" style={{ backgroundColor: ddcColor.bg }} />
                              ) : null}
                              <div className="flex flex-1 flex-col items-center justify-center py-1.5 font-mono text-xs leading-tight font-bold">
                                {lines.map((l, i) => (
                                  <span key={`${l}-${i}`}>{l}</span>
                                ))}
                              </div>
                            </div>
                            <div className="flex w-2/3 flex-col items-center justify-center px-2 py-1.5">
                              <div className="w-full truncate text-center text-[9px] font-semibold text-slate-700">
                                {item.title}
                              </div>
                              <div
                                className="mt-1 w-full"
                                dangerouslySetInnerHTML={{ __html: svg }}
                              />
                              <div className="mt-0.5 font-mono text-[9px] font-bold tracking-wider">
                                {sanitizeCode39Value(item.barcode)}
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

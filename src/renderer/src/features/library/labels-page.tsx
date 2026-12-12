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
import { useLang } from '../../utils/i18n'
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
  const { lang, isEn, tr } = useLang()
  const { settings } = useAppStore()
  const [activeTab, setActiveTab] = useState<ActiveTab>('generator')

  // Tab 1: DDC Directory + Call Number Builder state
  const [ddcSearch, setDdcSearch] = useState('')
  const [ddcClassFilter, setDdcClassFilter] = useState('school')
  const [ddcVisibleLimit, setDdcVisibleLimit] = useState(120)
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

  const visibleDdc = useMemo(
    () => filteredDdc.slice(0, ddcVisibleLimit),
    [filteredDdc, ddcVisibleLimit]
  )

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
      showNotice('error', tr('Gagal menyalin ke clipboard.', 'Failed to copy to clipboard.'))
    }
  }

  const handleAddBuilderToQueue = (): void => {
    const newItem: PrintableBookLabel = {
      id: `custom-${Date.now()}`,
      title: title.trim() || tr('Tanpa Judul', 'Untitled'),
      callNumber: computedCallNumber,
      barcode: sanitizeCode39Value(customBarcode || 'B00001'),
      copies: 1
    }
    setCustomQueue((prev) => [...prev, newItem])
    showNotice(
      'success',
      tr(
        `Label "${newItem.callNumber}" ditambahkan ke antrean cetak PDF.`,
        `Label "${newItem.callNumber}" added to the PDF print queue.`
      )
    )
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
        copies: b.copies,
        sheetNumber: b.cartographicMeta?.sheetNumber,
        scale: b.cartographicMeta?.scale,
        region: b.cartographicMeta?.region,
        storageLocation: b.cartographicMeta?.storageLocation
      }))
    return [...fromCatalog, ...customQueue]
  }, [catalogBooks, selectedBookIds, customQueue])

  const totalStickerCount = useMemo(
    () => combinedPrintItems.reduce((sum, item) => sum + Math.max(1, item.copies), 0),
    [combinedPrintItems]
  )

  const handleExportPdf = async (): Promise<void> => {
    if (combinedPrintItems.length === 0) {
      showNotice(
        'error',
        tr(
          'Pilih minimal 1 buku atau tambahkan label ke antrean cetak.',
          'Select at least 1 book or add a label to the print queue.'
        )
      )
      return
    }

    setExportingPdf(true)
    const isThermal = paperPreset === 'thermal-50x30' || paperPreset === 'thermal-80x40'
    const html = buildBookLabelsPrintHtml(combinedPrintItems, {
      mode: layoutMode,
      paperPreset,
      useDdcColorCode,
      institutionName: settings.institutionName,
      showInstitutionHeader,
      language: lang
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
            {tr('Panduan DDC & Generator Nomor Panggil', 'DDC Guide & Call Number Generator')}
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
            {tr('Cetak Label & Barcode (PDF)', 'Print Labels & Barcodes (PDF)')}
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
                  {tr('Panduan Cepat Klasifikasi DDC', 'Quick DDC Classification Guide')}
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {tr(
                    '100 Divisi DDC + Kelas Populer Indonesia. Klik kelas untuk langsung dipakai.',
                    '100 DDC Divisions + Popular Classes. Click any class to apply immediately.'
                  )}
                </p>
              </div>
              <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                {filteredDdc.length} {tr('kelas', 'classes')}
              </span>
            </div>

            <div className="relative mt-3">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={ddcSearch}
                onChange={(e) => {
                  setDdcSearch(e.target.value)
                  setDdcVisibleLimit(120)
                }}
                placeholder={tr(
                  'Cari subjek atau nomor DDC: kartografi, peta, 526, 912.598, matematika, islam...',
                  'Search subject or DDC code: cartography, maps, 526, 912.598, mathematics...'
                )}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-xs text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            {/* Class filter pills */}
            <div className="mt-3 flex flex-wrap gap-1.5">
              {DDC_MAIN_CLASSES.map((cls) => (
                <button
                  key={cls.code}
                  type="button"
                  onClick={() => {
                    setDdcClassFilter(cls.code)
                    setDdcVisibleLimit(120)
                  }}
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

            {/* Result count summary */}
            <div className="mt-2.5 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
              <span>
                {tr(
                  `Menampilkan ${visibleDdc.length.toLocaleString('id-ID')} dari ${filteredDdc.length.toLocaleString('id-ID')} kelas DDC`,
                  `Showing ${visibleDdc.length.toLocaleString('en-US')} of ${filteredDdc.length.toLocaleString('en-US')} DDC classes`
                )}
              </span>
              {filteredDdc.length > ddcVisibleLimit && (
                <span className="text-[10px] opacity-80">
                  {tr('Ketik kata kunci untuk menyaring lebih spesifik', 'Type keywords to narrow down')}
                </span>
              )}
            </div>

            {/* Scrollable DDC list */}
            <div className="mt-2 max-h-[420px] space-y-1.5 overflow-y-auto pr-1">
              {visibleDdc.map((item) => {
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
                        {tr('Populer', 'Popular')}
                      </span>
                    )}
                  </button>
                )
              })}

              {filteredDdc.length > ddcVisibleLimit && (
                <button
                  type="button"
                  onClick={() => setDdcVisibleLimit((prev) => prev + 120)}
                  className="w-full rounded-lg border border-dashed border-slate-300 py-2 text-center text-xs font-medium text-indigo-600 transition-colors hover:border-indigo-400 hover:bg-indigo-50/50 dark:border-slate-700 dark:text-indigo-400 dark:hover:bg-indigo-950/30"
                >
                  {tr(
                    `Tampilkan 120 kelas lagi (${(filteredDdc.length - ddcVisibleLimit).toLocaleString('id-ID')} tersisa)`,
                    `Show 120 more classes (${(filteredDdc.length - ddcVisibleLimit).toLocaleString('en-US')} remaining)`
                  )}
                </button>
              )}
            </div>
          </div>

          {/* Right: Call Number Builder & Live Label Preview */}
          <div className="space-y-4 lg:col-span-5">
            <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center gap-2">
                <IconCallNumberStamp className="h-4 w-4 text-[var(--la-library)]" />
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                  {tr('Penyusun Nomor Panggil', 'Call Number Builder')}
                </h2>
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                    {tr('Kode Koleksi (Opsional)', 'Collection Prefix (Optional)')}
                  </label>
                  <select
                    value={prefix}
                    onChange={(e) => {
                      setPrefix(e.target.value)
                      setManualCallNumber('')
                    }}
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  >
                    <option value="">{tr('Umum (tanpa kode)', 'General (no prefix)')}</option>
                    <option value="R">{tr('R — Referensi', 'R — Reference')}</option>
                    <option value="F">{tr('F — Fiksi', 'F — Fiction')}</option>
                    <option value="P">{tr('P — Pelajaran / Teks', 'P — Textbook')}</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                    {tr('Nomor DDC (Bisa Ketik Rinci)', 'DDC Number (Detailed Supported)')}
                  </label>
                  <input
                    type="text"
                    value={ddcCode}
                    onChange={(e) => {
                      setDdcCode(e.target.value)
                      setManualCallNumber('')
                    }}
                    placeholder={tr('Contoh: 813 atau 005.133', 'e.g., 813 or 005.133')}
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                    {tr('Pengarang', 'Author')}
                  </label>
                  <input
                    type="text"
                    value={author}
                    onChange={(e) => {
                      setAuthor(e.target.value)
                      setManualCallNumber('')
                    }}
                    placeholder={tr('Nama pengarang', 'Author name')}
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                    {tr('Judul Buku', 'Book Title')}
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => {
                      setTitle(e.target.value)
                      setManualCallNumber('')
                    }}
                    placeholder={tr('Judul buku', 'Book title')}
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                    {tr('Kode Barcode (Code-39)', 'Barcode Code (Code-39)')}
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
                    {tr('Hasil Nomor Panggil (Edit Manual Jika Perlu)', 'Generated Call Number (Editable)')}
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
                  {tr('Preview Stiker Punggung + Barcode', 'Spine + Barcode Sticker Preview')}
                </p>
                <div className="mx-auto flex max-w-xs overflow-hidden rounded border border-slate-400 bg-white text-slate-900 shadow-xs">
                  <div className="flex w-1/3 flex-col items-center justify-center border-r border-slate-300 py-2">
                    <div className="w-full truncate border-b border-slate-200 px-1 pb-1 text-center text-[7px] font-bold uppercase">
                      {settings.institutionName || tr('PERPUSTAKAAN', 'LIBRARY')}
                    </div>
                    <div className="flex flex-1 flex-col items-center justify-center py-2 font-mono text-sm leading-tight font-bold">
                      {previewLines.map((line, idx) => (
                        <span key={`${line}-${idx}`}>{line}</span>
                      ))}
                    </div>
                  </div>
                  <div className="flex w-2/3 flex-col items-center justify-center px-2 py-2">
                    <div className="w-full truncate text-center text-[9px] font-semibold text-slate-700">
                      {title || tr('Judul Buku', 'Book Title')}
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
                      {tr('Tersalin', 'Copied')}
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      {tr('Salin Nomor', 'Copy Call No.')}
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleAddBuilderToQueue}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-indigo-500 dark:hover:bg-indigo-400"
                >
                  <Plus className="h-3.5 w-3.5" />
                  {tr('Masukkan ke Antrean Cetak', 'Add to Print Queue')}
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
                    {tr('Pilih dari Katalog Cepat', 'Select from Quick Catalog')}
                  </h2>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {tr(
                      'Centang buku yang ingin dicetak labelnya.',
                      'Check the books you want to print labels for.'
                    )}
                  </p>
                </div>
                {catalogBooks.length > 0 && (
                  <button
                    type="button"
                    onClick={toggleSelectAllBooks}
                    className="text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                  >
                    {selectedBookIds.length === catalogBooks.length
                      ? tr('Batal Semua', 'Deselect All')
                      : tr('Pilih Semua', 'Select All')}
                  </button>
                )}
              </div>

              {catalogBooks.length === 0 ? (
                <p className="mt-4 rounded-lg bg-slate-50 p-4 text-center text-xs text-slate-500 dark:bg-slate-950 dark:text-slate-400">
                  {tr(
                    'Belum ada buku di Katalog Cepat. Tambahkan buku di menu Katalog Cepat atau gunakan tab Generator di sebelah untuk membuat label cepat.',
                    'No books in Quick Catalog yet. Add books in Quick Catalog or use the Generator tab to create quick labels.'
                  )}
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
                            <span>{book.callNumber || tr('Tanpa Call No.', 'No Call No.')}</span>
                            <span>•</span>
                            <span>{book.barcode || 'Auto'}</span>
                            <span>•</span>
                            <span>
                              {book.copies} {tr('eks', 'copies')}
                            </span>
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
                  {tr('Label Tambahan dari Generator', 'Extra Labels from Generator')} ({customQueue.length})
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
                    { id: 'combined', label: tr('Punggung + Barcode', 'Spine + Barcode') },
                    { id: 'spine', label: tr('Punggung Saja', 'Spine Only') },
                    { id: 'barcode', label: tr('Barcode Saja', 'Barcode Only') },
                    { id: 'map-qr', label: tr('Label Peta + QR', 'Map / Tube + QR') }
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
                {exportingPdf
                  ? tr('Membuat PDF...', 'Generating PDF...')
                  : tr(
                      `Simpan PDF (${totalStickerCount} stiker)`,
                      `Save PDF (${totalStickerCount} stickers)`
                    )}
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
                  {tr('Tampilkan nama instansi', 'Show institution name')}
                </label>

                <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={useDdcColorCode}
                    onChange={(e) => setUseDdcColorCode(e.target.checked)}
                    className="h-3.5 w-3.5 rounded accent-indigo-600"
                  />
                  {tr('Kode Warna DDC (000–900)', 'DDC Color Code (000–900)')}
                </label>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  {tr('Kertas / Stiker:', 'Paper / Sticker:')}
                </span>
                <select
                  value={paperPreset}
                  onChange={(e) => setPaperPreset(e.target.value as LabelPaperPreset)}
                  className="la-input rounded-lg px-2.5 py-1 text-xs font-medium"
                >
                  {LABEL_PAPER_PRESETS.map((preset) => (
                    <option key={preset.id} value={preset.id}>
                      {isEn ? preset.labelEn : preset.label} — {isEn ? preset.detailEn : preset.detail}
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
                    {tr('Belum ada stiker di antrean cetak', 'No stickers in print queue yet')}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-400">
                    {tr(
                      'Centang buku dari katalog di kiri atau tambahkan dari tab Generator.',
                      'Check books from the catalog on the left or add from the Generator tab.'
                    )}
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
                                {settings.institutionName || tr('PERPUSTAKAAN', 'LIBRARY')}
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
                                {settings.institutionName || tr('PERPUSTAKAAN', 'LIBRARY')}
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
                                  {settings.institutionName || tr('PERPUSTAKAAN', 'LIBRARY')}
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

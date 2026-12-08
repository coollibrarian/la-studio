import { useCallback, useEffect, useState } from 'react'
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  FilePlus2,
  FileStack,
  Hash,
  Image as ImageIcon,
  Loader2,
  Minimize2,
  Paperclip,
  RotateCw,
  ScanText,
  Scissors,
  ShieldCheck,
  Stamp,
  Trash2
} from 'lucide-react'
import type {
  ArchiveRecord,
  ImageFileEntry,
  OcrLanguage,
  OcrRecognizeResult,
  PdfFileEntry,
  PdfOperationResult,
  PdfOrientation,
  PdfPageNumberFormat,
  PdfPageNumberPosition,
  PdfPageSizePreset,
  PdfRotationDegrees,
  PdfWatermarkColor,
  PdfWatermarkStyle
} from '../../../../shared/types'
import { useAppStore } from '../../stores/use-app-store'
import { cn } from '../../utils/cn'
import { useLang } from '../../utils/i18n'

type ToolkitTab =
  | 'merge'
  | 'split'
  | 'images'
  | 'compress'
  | 'watermark'
  | 'page-numbers'
  | 'organize'
  | 'ocr'

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

export function PdfToolkitPage(): React.JSX.Element {
  const { settings, sendFilesToRenamer, sendOcrDraftToArchives } = useAppStore()
  const { tr } = useLang()
  const [tab, setTab] = useState<ToolkitTab>('merge')
  const [processing, setProcessing] = useState(false)
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [lastResult, setLastResult] = useState<PdfOperationResult | null>(null)

  // Merge state
  const [mergeFiles, setMergeFiles] = useState<PdfFileEntry[]>([])

  // Split state
  const [splitFile, setSplitFile] = useState<PdfFileEntry | null>(null)
  const [splitMode, setSplitMode] = useState<'ranges' | 'every-page'>('ranges')
  const [rangesText, setRangesText] = useState('1-3, 4-6')

  // Images to PDF state
  const [imageFiles, setImageFiles] = useState<ImageFileEntry[]>([])
  const [pageSize, setPageSize] = useState<PdfPageSizePreset>('a4')
  const [orientation, setOrientation] = useState<PdfOrientation>('portrait')

  // Compress state
  const [compressFile, setCompressFile] = useState<PdfFileEntry | null>(null)

  // Watermark state
  const [watermarkFile, setWatermarkFile] = useState<PdfFileEntry | null>(null)
  const [watermarkText, setWatermarkText] = useState('ARSIP DIGITAL')
  const [watermarkStyle, setWatermarkStyle] = useState<PdfWatermarkStyle>('diagonal')
  const [watermarkColor, setWatermarkColor] = useState<PdfWatermarkColor>('gray')
  const [watermarkOpacity, setWatermarkOpacity] = useState(0.22)
  const [watermarkFontSize, setWatermarkFontSize] = useState(44)

  // Page numbers state
  const [pageNumFile, setPageNumFile] = useState<PdfFileEntry | null>(null)
  const [pageNumPosition, setPageNumPosition] = useState<PdfPageNumberPosition>('bottom-center')
  const [pageNumFormat, setPageNumFormat] = useState<PdfPageNumberFormat>('of-total')
  const [pageNumStart, setPageNumStart] = useState(1)
  const [pageNumFontSize, setPageNumFontSize] = useState(10)

  // Rotate & delete pages state
  const [organizeFile, setOrganizeFile] = useState<PdfFileEntry | null>(null)
  const [rotateDegrees, setRotateDegrees] = useState<PdfRotationDegrees>(90)
  const [rotatePagesText, setRotatePagesText] = useState('')
  const [deletePagesText, setDeletePagesText] = useState('')

  // OCR Offline state
  const [ocrImage, setOcrImage] = useState<ImageFileEntry | null>(null)
  const [ocrLang, setOcrLang] = useState<OcrLanguage>('ind')
  const [ocrRunning, setOcrRunning] = useState(false)
  const [ocrProgress, setOcrProgress] = useState<{ status: string; progress: number } | null>(null)
  const [ocrResult, setOcrResult] = useState<OcrRecognizeResult | null>(null)
  const [ocrEditedText, setOcrEditedText] = useState('')

  // Quick attach to archive state
  const [archives, setArchives] = useState<ArchiveRecord[]>([])
  const [selectedArchiveId, setSelectedArchiveId] = useState<string>('')
  const [attaching, setAttaching] = useState(false)

  const hasArchives = settings.enabledModules.includes('archives')

  const showNotice = useCallback((type: 'success' | 'error', text: string) => {
    setNotice({ type, text })
    window.setTimeout(() => setNotice(null), 5000)
  }, [])

  useEffect(() => {
    if (!hasArchives) return
    void window.laStudio.archives.list().then((res) => {
      if (res.success && res.data) setArchives(res.data)
    })
  }, [hasArchives])

  const moveItem = <T,>(list: T[], from: number, to: number): T[] => {
    if (to < 0 || to >= list.length) return list
    const next = [...list]
    const [moved] = next.splice(from, 1)
    next.splice(to, 0, moved)
    return next
  }

  const pickSinglePdf = async (
    setter: (entry: PdfFileEntry) => void
  ): Promise<PdfFileEntry | null> => {
    const res = await window.laStudio.pdfToolkit.pickPdfs(false)
    if (res.success && res.data && res.data[0]) {
      setter(res.data[0])
      return res.data[0]
    }
    if (!res.message.includes('dibatalkan')) {
      showNotice('error', res.message)
    }
    return null
  }

  const handlePickMergePdfs = async (): Promise<void> => {
    const res = await window.laStudio.pdfToolkit.pickPdfs(true)
    if (res.success && res.data) {
      setMergeFiles((prev) => {
        const seen = new Set(prev.map((f) => f.filePath.toLowerCase()))
        const added = res.data!.filter((f) => !seen.has(f.filePath.toLowerCase()))
        return [...prev, ...added]
      })
    } else if (!res.message.includes('dibatalkan')) {
      showNotice('error', res.message)
    }
  }

  const handleRunMerge = async (): Promise<void> => {
    setProcessing(true)
    const res = await window.laStudio.pdfToolkit.merge(mergeFiles.map((f) => f.filePath))
    setProcessing(false)
    if (res.success && res.data) {
      setLastResult(res.data)
      showNotice('success', res.message)
    } else if (!res.message.includes('dibatalkan')) {
      showNotice('error', res.message)
    }
  }

  const handlePickSplitPdf = async (): Promise<void> => {
    const picked = await pickSinglePdf(setSplitFile)
    if (picked) {
      if (picked.pageCount >= 2) {
        const mid = Math.ceil(picked.pageCount / 2)
        setRangesText(`1-${mid}, ${mid + 1}-${picked.pageCount}`)
      } else {
        setRangesText('1')
      }
    }
  }

  const handleRunSplit = async (): Promise<void> => {
    if (!splitFile) return
    setProcessing(true)
    const res = await window.laStudio.pdfToolkit.split(splitFile.filePath, splitMode, rangesText)
    setProcessing(false)
    if (res.success && res.data) {
      setLastResult(res.data)
      showNotice('success', res.message)
    } else if (!res.message.includes('dibatalkan')) {
      showNotice('error', res.message)
    }
  }

  const handlePickImages = async (): Promise<void> => {
    const res = await window.laStudio.pdfToolkit.pickImages()
    if (res.success && res.data) {
      setImageFiles((prev) => {
        const seen = new Set(prev.map((f) => f.filePath.toLowerCase()))
        const added = res.data!.filter((f) => !seen.has(f.filePath.toLowerCase()))
        return [...prev, ...added]
      })
    } else if (!res.message.includes('dibatalkan')) {
      showNotice('error', res.message)
    }
  }

  const handleRunImagesToPdf = async (): Promise<void> => {
    setProcessing(true)
    const res = await window.laStudio.pdfToolkit.imagesToPdf(
      imageFiles.map((f) => f.filePath),
      pageSize,
      orientation
    )
    setProcessing(false)
    if (res.success && res.data) {
      setLastResult(res.data)
      showNotice('success', res.message)
    } else if (!res.message.includes('dibatalkan')) {
      showNotice('error', res.message)
    }
  }

  const handleRunCompress = async (): Promise<void> => {
    if (!compressFile) return
    setProcessing(true)
    const res = await window.laStudio.pdfToolkit.compress(compressFile.filePath)
    setProcessing(false)
    if (res.success && res.data) {
      setLastResult(res.data)
      showNotice('success', res.message)
    } else if (!res.message.includes('dibatalkan')) {
      showNotice('error', res.message)
    }
  }

  const handleRunWatermark = async (): Promise<void> => {
    if (!watermarkFile) return
    setProcessing(true)
    const res = await window.laStudio.pdfToolkit.watermark({
      filePath: watermarkFile.filePath,
      text: watermarkText,
      opacity: watermarkOpacity,
      fontSize: watermarkFontSize,
      style: watermarkStyle,
      color: watermarkColor
    })
    setProcessing(false)
    if (res.success && res.data) {
      setLastResult(res.data)
      showNotice('success', res.message)
    } else if (!res.message.includes('dibatalkan')) {
      showNotice('error', res.message)
    }
  }

  const handleRunPageNumbers = async (): Promise<void> => {
    if (!pageNumFile) return
    setProcessing(true)
    const res = await window.laStudio.pdfToolkit.pageNumbers({
      filePath: pageNumFile.filePath,
      position: pageNumPosition,
      format: pageNumFormat,
      startNumber: pageNumStart,
      fontSize: pageNumFontSize
    })
    setProcessing(false)
    if (res.success && res.data) {
      setLastResult(res.data)
      showNotice('success', res.message)
    } else if (!res.message.includes('dibatalkan')) {
      showNotice('error', res.message)
    }
  }

  const handleRunOrganize = async (): Promise<void> => {
    if (!organizeFile) return
    setProcessing(true)
    const res = await window.laStudio.pdfToolkit.organize({
      filePath: organizeFile.filePath,
      rotateDegrees,
      rotatePagesText,
      deletePagesText
    })
    setProcessing(false)
    if (res.success && res.data) {
      setLastResult(res.data)
      showNotice('success', res.message)
    } else if (!res.message.includes('dibatalkan')) {
      showNotice('error', res.message)
    }
  }

  const handlePickOcrImage = async (): Promise<void> => {
    const res = await window.laStudio.ocr.pickImage()
    if (res.success && res.data) {
      setOcrImage(res.data)
      setOcrResult(null)
      setOcrEditedText('')
    } else if (!res.message.includes('dibatalkan')) {
      showNotice('error', res.message)
    }
  }

  const handleRunOcr = async (): Promise<void> => {
    if (!ocrImage) return
    setOcrRunning(true)
    setOcrProgress({ status: tr('Memulai mesin OCR...', 'Initializing OCR...'), progress: 5 })
    const unsub = window.laStudio.ocr.onProgress((ev) => {
      setOcrProgress(ev)
    })
    const res = await window.laStudio.ocr.recognize(ocrImage.filePath, ocrLang)
    unsub()
    setOcrRunning(false)
    setOcrProgress(null)
    if (res.success && res.data) {
      setOcrResult(res.data)
      setOcrEditedText(res.data.text)
      showNotice('success', res.message)
    } else {
      showNotice('error', res.message)
    }
  }

  const handleCopyOcrText = async (): Promise<void> => {
    if (!ocrEditedText) return
    await navigator.clipboard.writeText(ocrEditedText)
    showNotice('success', tr('Teks OCR disalin ke clipboard.', 'OCR text copied to clipboard.'))
  }

  const handleSaveOcrText = async (): Promise<void> => {
    if (!ocrEditedText || !ocrImage) return
    const baseName = ocrImage.fileName.replace(/\.[^.]+$/, '')
    const res = await window.laStudio.ocr.saveText(ocrEditedText, `${baseName}-ocr.txt`)
    if (res.success) showNotice('success', res.message)
    else if (!res.message.includes('dibatalkan')) showNotice('error', res.message)
  }

  const handleSendOcrToArchive = (): void => {
    if (!ocrResult) return
    sendOcrDraftToArchives({
      archiveCode: ocrResult.extractedFields.documentNumber,
      description: ocrResult.extractedFields.subject || ocrEditedText.slice(0, 140),
      year: ocrResult.extractedFields.year || new Date().getFullYear(),
      notes: ocrEditedText.slice(0, 400),
      attachment: {
        filePath: ocrResult.filePath,
        fileName: ocrResult.fileName,
        sizeBytes: ocrResult.sizeBytes
      }
    })
  }

  const handleAttachResultToArchive = async (): Promise<void> => {
    if (!lastResult || !selectedArchiveId) return
    const archiveId = Number(selectedArchiveId)
    if (!Number.isFinite(archiveId)) return

    setAttaching(true)
    const files = lastResult.outputFiles.map((f) => ({
      filePath: f.fullPath,
      fileName: f.originalName,
      sizeBytes: f.sizeBytes
    }))
    const res = await window.laStudio.archives.addAttachments(archiveId, files)
    setAttaching(false)

    if (res.success) {
      showNotice('success', res.message)
    } else {
      showNotice('error', res.message)
    }
  }

  const tabs: Array<{ id: ToolkitTab; label: string; icon: typeof FileStack }> = [
    { id: 'merge', label: tr('Gabung PDF', 'Merge PDF'), icon: FileStack },
    { id: 'split', label: tr('Pisah PDF', 'Split PDF'), icon: Scissors },
    { id: 'images', label: tr('Gambar ke PDF', 'Images to PDF'), icon: ImageIcon },
    { id: 'compress', label: tr('Kompresi', 'Optimize'), icon: Minimize2 },
    { id: 'watermark', label: tr('Watermark', 'Watermark'), icon: Stamp },
    { id: 'page-numbers', label: tr('Nomor Halaman', 'Page Numbers'), icon: Hash },
    { id: 'organize', label: tr('Rotasi & Hapus', 'Rotate & Delete'), icon: RotateCw },
    { id: 'ocr', label: tr('OCR Scan (ID/EN)', 'OCR Scan (ID/EN)'), icon: ScanText }
  ]

  const watermarkPresets = ['ARSIP DIGITAL', 'SALINAN', 'RAHASIA', 'CONFIDENTIAL', 'COPY']

  return (
    <div className="space-y-5">
      {/* Offline Privacy Banner */}
      <div className="flex items-center justify-between gap-3 rounded-xl border border-[var(--la-border)] bg-[var(--la-surface-subtle)] px-4 py-2.5 text-xs text-[var(--la-ink-secondary)]">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 shrink-0 text-[var(--la-archives)]" />
          <span>
            <strong>{tr('100% Offline & Privat:', '100% Offline & Private:')}</strong>{' '}
            {tr(
              'Seluruh pemrosesan PDF dilakukan lokal di komputer Anda — dokumen instansi tidak pernah diunggah ke internet.',
              'All PDF processing runs locally on your computer — institutional documents are never uploaded online.'
            )}
          </span>
        </div>
      </div>

      {notice && (
        <div
          className={cn(
            'flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-medium',
            notice.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-300'
              : 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-300'
          )}
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span className="break-all">{notice.text}</span>
        </div>
      )}

      {/* Tabs */}
      <div className="inline-flex flex-wrap gap-1 rounded-xl border border-[var(--la-border)] bg-[var(--la-surface)] p-1">
        {tabs.map((item) => {
          const Icon = item.icon
          const active = tab === item.id
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors',
                active
                  ? 'bg-[var(--la-ink)] text-[var(--la-surface)]'
                  : 'text-[var(--la-ink-secondary)] hover:text-[var(--la-ink)]'
              )}
            >
              <Icon className="h-3.5 w-3.5" />
              {item.label}
            </button>
          )
        })}
      </div>

      {/* TAB 1: MERGE PDF */}
      {tab === 'merge' && (
        <div className="la-panel space-y-4 rounded-xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-[var(--la-ink)]">
                {tr('Gabungkan Beberapa File PDF', 'Merge Multiple PDF Files')}
              </h2>
              <p className="text-xs text-[var(--la-ink-muted)]">
                {tr(
                  'Pilih 2 atau lebih file PDF, atur urutannya dengan tombol naik/turun, lalu gabung menjadi 1 dokumen PDF.',
                  'Select 2 or more PDF files, reorder them with up/down buttons, then merge into 1 PDF document.'
                )}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void handlePickMergePdfs()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--la-border)] bg-[var(--la-surface-subtle)] px-3 py-2 text-xs font-medium text-[var(--la-ink)] hover:border-[var(--la-border-strong)]"
              >
                <FilePlus2 className="h-3.5 w-3.5 text-[var(--la-utility)]" />
                {tr('Tambah PDF', 'Add PDFs')}
              </button>
              <button
                type="button"
                disabled={processing || mergeFiles.length < 2}
                onClick={() => void handleRunMerge()}
                className="la-btn-3d inline-flex items-center gap-1.5 rounded-lg bg-[var(--la-ink)] px-4 py-2 text-xs font-semibold text-[var(--la-surface)] disabled:opacity-50"
              >
                <FileStack className="h-3.5 w-3.5" />
                {processing
                  ? tr('Menggabungkan...', 'Merging...')
                  : tr(`Gabung ${mergeFiles.length} PDF`, `Merge ${mergeFiles.length} PDFs`)}
              </button>
            </div>
          </div>

          {mergeFiles.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[var(--la-border)] py-12 text-center text-xs text-[var(--la-ink-muted)]">
              {tr('Belum ada file PDF dipilih. Klik', 'No PDF files selected yet. Click')}{' '}
              <strong>{tr('Tambah PDF', 'Add PDFs')}</strong> {tr('untuk memulai.', 'to begin.')}
            </div>
          ) : (
            <div className="divide-y divide-[var(--la-border)] rounded-xl border border-[var(--la-border)]">
              {mergeFiles.map((file, idx) => (
                <div
                  key={file.filePath}
                  className="flex items-center justify-between gap-3 px-4 py-2.5 text-xs"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[var(--la-surface-subtle)] font-mono text-[11px] font-bold text-[var(--la-ink-muted)]">
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <div className="truncate font-semibold text-[var(--la-ink)]">
                        {file.fileName}
                      </div>
                      <div className="text-[11px] text-[var(--la-ink-muted)]">
                        {file.pageCount} {tr('halaman', 'pages')} • {formatBytes(file.sizeBytes)}
                      </div>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => setMergeFiles((prev) => moveItem(prev, idx, idx - 1))}
                      className="rounded p-1.5 text-[var(--la-ink-muted)] hover:bg-[var(--la-surface-subtle)] hover:text-[var(--la-ink)] disabled:opacity-30"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === mergeFiles.length - 1}
                      onClick={() => setMergeFiles((prev) => moveItem(prev, idx, idx + 1))}
                      className="rounded p-1.5 text-[var(--la-ink-muted)] hover:bg-[var(--la-surface-subtle)] hover:text-[var(--la-ink)] disabled:opacity-30"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setMergeFiles((prev) => prev.filter((f) => f.filePath !== file.filePath))
                      }
                      className="rounded p-1.5 text-[var(--la-ink-muted)] hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: SPLIT PDF */}
      {tab === 'split' && (
        <div className="la-panel space-y-4 rounded-xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-[var(--la-ink)]">
                {tr('Pisah File PDF (Split)', 'Split PDF Document')}
              </h2>
              <p className="text-xs text-[var(--la-ink-muted)]">
                {tr(
                  'Pecah hasil scan 1 boks tebal menjadi beberapa berkas PDF berdasarkan rentang halaman atau per halaman.',
                  'Split a large scanned PDF into multiple files by page ranges or individual pages.'
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void handlePickSplitPdf()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--la-border)] bg-[var(--la-surface-subtle)] px-3 py-2 text-xs font-medium text-[var(--la-ink)]"
            >
              <FilePlus2 className="h-3.5 w-3.5 text-[var(--la-utility)]" />
              {splitFile
                ? tr('Ganti File PDF', 'Change PDF File')
                : tr('Pilih File PDF', 'Select PDF File')}
            </button>
          </div>

          {splitFile && (
            <div className="space-y-4 rounded-xl border border-[var(--la-border)] bg-[var(--la-surface-subtle)]/60 p-4">
              <div className="text-xs">
                <div className="font-semibold text-[var(--la-ink)]">{splitFile.fileName}</div>
                <div className="text-[11px] text-[var(--la-ink-muted)]">
                  {tr('Total', 'Total')} {splitFile.pageCount} {tr('halaman', 'pages')} •{' '}
                  {formatBytes(splitFile.sizeBytes)}
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-[var(--la-border)] bg-[var(--la-surface)] p-3 text-xs">
                  <input
                    type="radio"
                    name="splitMode"
                    checked={splitMode === 'ranges'}
                    onChange={() => setSplitMode('ranges')}
                    className="accent-[var(--la-accent)]"
                  />
                  <div>
                    <div className="font-semibold text-[var(--la-ink)]">
                      {tr('Berdasarkan Rentang Halaman', 'By Page Ranges')}
                    </div>
                    <div className="text-[11px] text-[var(--la-ink-muted)]">
                      {tr('Contoh: 1-5, 6-12, 13-20', 'Example: 1-5, 6-12, 13-20')}
                    </div>
                  </div>
                </label>

                <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-[var(--la-border)] bg-[var(--la-surface)] p-3 text-xs">
                  <input
                    type="radio"
                    name="splitMode"
                    checked={splitMode === 'every-page'}
                    onChange={() => setSplitMode('every-page')}
                    className="accent-[var(--la-accent)]"
                  />
                  <div>
                    <div className="font-semibold text-[var(--la-ink)]">
                      {tr('Pisah Per 1 Halaman', 'Split Every Single Page')}
                    </div>
                    <div className="text-[11px] text-[var(--la-ink-muted)]">
                      {tr(
                        `Menghasilkan ${splitFile.pageCount} file PDF terpisah`,
                        `Produces ${splitFile.pageCount} separate PDF files`
                      )}
                    </div>
                  </div>
                </label>
              </div>

              {splitMode === 'ranges' && (
                <div>
                  <label className="block text-xs font-medium text-[var(--la-ink-secondary)]">
                    {tr('Rentang Halaman (pisahkan dengan koma)', 'Page Ranges (comma-separated)')}
                  </label>
                  <input
                    type="text"
                    value={rangesText}
                    onChange={(e) => setRangesText(e.target.value)}
                    placeholder={tr('Contoh: 1-5, 6-12, 13-20', 'Example: 1-5, 6-12, 13-20')}
                    className="la-input mt-1 w-full rounded-lg bg-[var(--la-surface)] px-3 py-2 font-mono text-xs"
                  />
                </div>
              )}

              <button
                type="button"
                disabled={processing}
                onClick={() => void handleRunSplit()}
                className="la-btn-3d inline-flex items-center gap-1.5 rounded-lg bg-[var(--la-ink)] px-4 py-2 text-xs font-semibold text-[var(--la-surface)] disabled:opacity-50"
              >
                <Scissors className="h-3.5 w-3.5" />
                {processing
                  ? tr('Memecah PDF...', 'Splitting PDF...')
                  : tr('Pilih Folder & Pisah PDF', 'Choose Folder & Split PDF')}
              </button>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: IMAGES TO PDF */}
      {tab === 'images' && (
        <div className="la-panel space-y-4 rounded-xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-[var(--la-ink)]">
                {tr(
                  'Konversi Gambar Scan (JPG / PNG) ke PDF',
                  'Convert Scanned Images (JPG / PNG) to PDF'
                )}
              </h2>
              <p className="text-xs text-[var(--la-ink-muted)]">
                {tr(
                  'Susun foto dokumen atau hasil scan JPG/PNG menjadi 1 file PDF ukuran A4, F4 (Folio), atau ukuran asli.',
                  'Combine document photos or JPG/PNG scans into 1 PDF in A4, F4 (Folio), or original image size.'
                )}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void handlePickImages()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--la-border)] bg-[var(--la-surface-subtle)] px-3 py-2 text-xs font-medium text-[var(--la-ink)]"
              >
                <ImageIcon className="h-3.5 w-3.5 text-[var(--la-utility)]" />
                {tr('Tambah Gambar', 'Add Images')}
              </button>
              <button
                type="button"
                disabled={processing || imageFiles.length === 0}
                onClick={() => void handleRunImagesToPdf()}
                className="la-btn-3d inline-flex items-center gap-1.5 rounded-lg bg-[var(--la-ink)] px-4 py-2 text-xs font-semibold text-[var(--la-surface)] disabled:opacity-50"
              >
                {processing
                  ? tr('Mengonversi...', 'Converting...')
                  : tr(
                      `Buat PDF (${imageFiles.length} Gambar)`,
                      `Create PDF (${imageFiles.length} Images)`
                    )}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs">
            <div className="flex items-center gap-2">
              <span className="text-[var(--la-ink-muted)]">
                {tr('Ukuran Kertas:', 'Paper Size:')}
              </span>
              <select
                value={pageSize}
                onChange={(e) => setPageSize(e.target.value as PdfPageSizePreset)}
                className="la-input rounded-lg px-2.5 py-1.5 text-xs"
              >
                <option value="a4">A4 (210 × 297 mm)</option>
                <option value="f4">F4 / Folio (215 × 330 mm)</option>
                <option value="original">{tr('Ukuran Asli Gambar', 'Original Image Size')}</option>
              </select>
            </div>
            {pageSize !== 'original' && (
              <div className="flex items-center gap-2">
                <span className="text-[var(--la-ink-muted)]">
                  {tr('Orientasi:', 'Orientation:')}
                </span>
                <select
                  value={orientation}
                  onChange={(e) => setOrientation(e.target.value as PdfOrientation)}
                  className="la-input rounded-lg px-2.5 py-1.5 text-xs"
                >
                  <option value="portrait">{tr('Portrait (Tegak)', 'Portrait')}</option>
                  <option value="landscape">{tr('Landscape (Mendatar)', 'Landscape')}</option>
                </select>
              </div>
            )}
          </div>

          {imageFiles.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[var(--la-border)] py-12 text-center text-xs text-[var(--la-ink-muted)]">
              {tr('Belum ada gambar dipilih. Klik', 'No images selected yet. Click')}{' '}
              <strong>{tr('Tambah Gambar', 'Add Images')}</strong>{' '}
              {tr('untuk memilih file JPG atau PNG.', 'to choose JPG or PNG files.')}
            </div>
          ) : (
            <div className="divide-y divide-[var(--la-border)] rounded-xl border border-[var(--la-border)]">
              {imageFiles.map((img, idx) => (
                <div
                  key={img.filePath}
                  className="flex items-center justify-between gap-3 px-4 py-2 text-xs"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[var(--la-surface-subtle)] font-mono text-[11px] font-bold text-[var(--la-ink-muted)]">
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <div className="truncate font-semibold text-[var(--la-ink)]">
                        {img.fileName}
                      </div>
                      <div className="text-[11px] text-[var(--la-ink-muted)]">
                        {formatBytes(img.sizeBytes)}
                      </div>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => setImageFiles((prev) => moveItem(prev, idx, idx - 1))}
                      className="rounded p-1.5 text-[var(--la-ink-muted)] hover:text-[var(--la-ink)] disabled:opacity-30"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === imageFiles.length - 1}
                      onClick={() => setImageFiles((prev) => moveItem(prev, idx, idx + 1))}
                      className="rounded p-1.5 text-[var(--la-ink-muted)] hover:text-[var(--la-ink)] disabled:opacity-30"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setImageFiles((prev) => prev.filter((f) => f.filePath !== img.filePath))
                      }
                      className="rounded p-1.5 text-[var(--la-ink-muted)] hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: LIGHT COMPRESS */}
      {tab === 'compress' && (
        <div className="la-panel space-y-4 rounded-xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-[var(--la-ink)]">
                {tr(
                  'Kompresi Ringan & Optimasi Struktur PDF',
                  'Light Compression & PDF Structure Optimization'
                )}
              </h2>
              <p className="text-xs text-[var(--la-ink-muted)]">
                {tr(
                  'Menghapus objek tak terpakai, riwayat revisi bertumpuk, dan mengaktifkan Object Streams tanpa menurunkan ketajaman teks.',
                  'Removes unused objects and incremental history while enabling Object Streams without degrading text sharpness.'
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void pickSinglePdf(setCompressFile)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--la-border)] bg-[var(--la-surface-subtle)] px-3 py-2 text-xs font-medium text-[var(--la-ink)]"
            >
              <FilePlus2 className="h-3.5 w-3.5 text-[var(--la-utility)]" />
              {compressFile
                ? tr('Ganti File PDF', 'Change PDF File')
                : tr('Pilih File PDF', 'Select PDF File')}
            </button>
          </div>

          {compressFile && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--la-border)] bg-[var(--la-surface-subtle)]/60 p-4">
              <div className="text-xs">
                <div className="font-semibold text-[var(--la-ink)]">{compressFile.fileName}</div>
                <div className="text-[11px] text-[var(--la-ink-muted)]">
                  {compressFile.pageCount} {tr('halaman', 'pages')} •{' '}
                  {tr('Ukuran asli:', 'Original size:')}{' '}
                  <strong>{formatBytes(compressFile.sizeBytes)}</strong>
                </div>
              </div>
              <button
                type="button"
                disabled={processing}
                onClick={() => void handleRunCompress()}
                className="la-btn-3d inline-flex items-center gap-1.5 rounded-lg bg-[var(--la-ink)] px-4 py-2 text-xs font-semibold text-[var(--la-surface)] disabled:opacity-50"
              >
                <Minimize2 className="h-3.5 w-3.5" />
                {processing
                  ? tr('Mengoptimalkan...', 'Optimizing...')
                  : tr('Optimalkan & Simpan PDF', 'Optimize & Save PDF')}
              </button>
            </div>
          )}
        </div>
      )}

      {/* TAB 5: WATERMARK */}
      {tab === 'watermark' && (
        <div className="la-panel space-y-4 rounded-xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-[var(--la-ink)]">
                {tr('Stempel Watermark Teks PDF', 'Apply Text Watermark to PDF')}
              </h2>
              <p className="text-xs text-[var(--la-ink-muted)]">
                {tr(
                  'Tambahkan stempel transparan seperti ARSIP DIGITAL, SALINAN, atau RAHASIA ke seluruh halaman PDF.',
                  'Stamp transparent text such as ARSIP DIGITAL, COPY, or CONFIDENTIAL across every PDF page.'
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void pickSinglePdf(setWatermarkFile)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--la-border)] bg-[var(--la-surface-subtle)] px-3 py-2 text-xs font-medium text-[var(--la-ink)]"
            >
              <FilePlus2 className="h-3.5 w-3.5 text-[var(--la-utility)]" />
              {watermarkFile
                ? tr('Ganti File PDF', 'Change PDF File')
                : tr('Pilih File PDF', 'Select PDF File')}
            </button>
          </div>

          <div className="space-y-4 rounded-xl border border-[var(--la-border)] bg-[var(--la-surface-subtle)]/50 p-4">
            {watermarkFile && (
              <div className="text-xs">
                <div className="font-semibold text-[var(--la-ink)]">{watermarkFile.fileName}</div>
                <div className="text-[11px] text-[var(--la-ink-muted)]">
                  {watermarkFile.pageCount} {tr('halaman', 'pages')} •{' '}
                  {formatBytes(watermarkFile.sizeBytes)}
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-[var(--la-ink-secondary)]">
                {tr('Teks Watermark', 'Watermark Text')}
              </label>
              <input
                type="text"
                value={watermarkText}
                onChange={(e) => setWatermarkText(e.target.value)}
                placeholder="ARSIP DIGITAL"
                className="la-input mt-1 w-full rounded-lg bg-[var(--la-surface)] px-3 py-2 text-xs font-semibold"
              />
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {watermarkPresets.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setWatermarkText(preset)}
                    className="rounded-md border border-[var(--la-border)] bg-[var(--la-surface)] px-2 py-0.5 text-[10px] font-medium text-[var(--la-ink-secondary)] hover:border-[var(--la-border-strong)] hover:text-[var(--la-ink)]"
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="block text-xs font-medium text-[var(--la-ink-secondary)]">
                  {tr('Gaya Stempel', 'Stamp Style')}
                </label>
                <select
                  value={watermarkStyle}
                  onChange={(e) => setWatermarkStyle(e.target.value as PdfWatermarkStyle)}
                  className="la-input mt-1 w-full rounded-lg bg-[var(--la-surface)] px-2.5 py-2 text-xs"
                >
                  <option value="diagonal">
                    {tr('Diagonal Tengah (45°)', 'Center Diagonal (45°)')}
                  </option>
                  <option value="top-stamp">
                    {tr('Stempel Kotak Kanan Atas', 'Top-Right Box Stamp')}
                  </option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--la-ink-secondary)]">
                  {tr('Warna', 'Color')}
                </label>
                <select
                  value={watermarkColor}
                  onChange={(e) => setWatermarkColor(e.target.value as PdfWatermarkColor)}
                  className="la-input mt-1 w-full rounded-lg bg-[var(--la-surface)] px-2.5 py-2 text-xs"
                >
                  <option value="gray">{tr('Abu-abu Netral', 'Neutral Gray')}</option>
                  <option value="red">{tr('Merah Stempel', 'Stamp Red')}</option>
                  <option value="blue">{tr('Biru Arsip', 'Archive Blue')}</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--la-ink-secondary)]">
                  {tr('Ukuran Font', 'Font Size')} ({watermarkFontSize}pt)
                </label>
                <input
                  type="range"
                  min={16}
                  max={68}
                  value={watermarkFontSize}
                  onChange={(e) => setWatermarkFontSize(Number(e.target.value))}
                  className="mt-2.5 w-full accent-[var(--la-accent)]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--la-ink-secondary)]">
                  {tr('Transparansi', 'Opacity')} ({Math.round(watermarkOpacity * 100)}%)
                </label>
                <input
                  type="range"
                  min={8}
                  max={60}
                  value={Math.round(watermarkOpacity * 100)}
                  onChange={(e) => setWatermarkOpacity(Number(e.target.value) / 100)}
                  className="mt-2.5 w-full accent-[var(--la-accent)]"
                />
              </div>
            </div>

            <button
              type="button"
              disabled={processing || !watermarkFile || !watermarkText.trim()}
              onClick={() => void handleRunWatermark()}
              className="la-btn-3d inline-flex items-center gap-1.5 rounded-lg bg-[var(--la-ink)] px-4 py-2 text-xs font-semibold text-[var(--la-surface)] disabled:opacity-50"
            >
              <Stamp className="h-3.5 w-3.5" />
              {processing
                ? tr('Menerapkan Watermark...', 'Applying Watermark...')
                : tr('Terapkan Watermark & Simpan PDF', 'Apply Watermark & Save PDF')}
            </button>
          </div>
        </div>
      )}

      {/* TAB 6: PAGE NUMBERS */}
      {tab === 'page-numbers' && (
        <div className="la-panel space-y-4 rounded-xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-[var(--la-ink)]">
                {tr('Tambah Nomor Halaman Otomatis', 'Add Automatic Page Numbers')}
              </h2>
              <p className="text-xs text-[var(--la-ink-muted)]">
                {tr(
                  'Beri nomor halaman rapi pada bundel scan arsip atau dokumen laporan sebelum diarsipkan.',
                  'Stamp clean page numbering onto scanned archive bundles or reports before filing.'
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void pickSinglePdf(setPageNumFile)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--la-border)] bg-[var(--la-surface-subtle)] px-3 py-2 text-xs font-medium text-[var(--la-ink)]"
            >
              <FilePlus2 className="h-3.5 w-3.5 text-[var(--la-utility)]" />
              {pageNumFile
                ? tr('Ganti File PDF', 'Change PDF File')
                : tr('Pilih File PDF', 'Select PDF File')}
            </button>
          </div>

          <div className="space-y-4 rounded-xl border border-[var(--la-border)] bg-[var(--la-surface-subtle)]/50 p-4">
            {pageNumFile && (
              <div className="text-xs">
                <div className="font-semibold text-[var(--la-ink)]">{pageNumFile.fileName}</div>
                <div className="text-[11px] text-[var(--la-ink-muted)]">
                  {pageNumFile.pageCount} {tr('halaman', 'pages')} •{' '}
                  {formatBytes(pageNumFile.sizeBytes)}
                </div>
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="block text-xs font-medium text-[var(--la-ink-secondary)]">
                  {tr('Format Nomor', 'Number Format')}
                </label>
                <select
                  value={pageNumFormat}
                  onChange={(e) => setPageNumFormat(e.target.value as PdfPageNumberFormat)}
                  className="la-input mt-1 w-full rounded-lg bg-[var(--la-surface)] px-2.5 py-2 text-xs"
                >
                  <option value="number-only">1, 2, 3...</option>
                  <option value="of-total">1 / 10</option>
                  <option value="halaman-id">Halaman 1 dari 10</option>
                  <option value="page-en">Page 1 of 10</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--la-ink-secondary)]">
                  {tr('Posisi', 'Position')}
                </label>
                <select
                  value={pageNumPosition}
                  onChange={(e) => setPageNumPosition(e.target.value as PdfPageNumberPosition)}
                  className="la-input mt-1 w-full rounded-lg bg-[var(--la-surface)] px-2.5 py-2 text-xs"
                >
                  <option value="bottom-center">{tr('Bawah Tengah', 'Bottom Center')}</option>
                  <option value="bottom-right">{tr('Bawah Kanan', 'Bottom Right')}</option>
                  <option value="top-right">{tr('Atas Kanan', 'Top Right')}</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--la-ink-secondary)]">
                  {tr('Mulai dari Angka', 'Start Number')}
                </label>
                <input
                  type="number"
                  min={1}
                  value={pageNumStart}
                  onChange={(e) => setPageNumStart(Math.max(1, Number(e.target.value) || 1))}
                  className="la-input mt-1 w-full rounded-lg bg-[var(--la-surface)] px-2.5 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--la-ink-secondary)]">
                  {tr('Ukuran Font (pt)', 'Font Size (pt)')}
                </label>
                <input
                  type="number"
                  min={8}
                  max={20}
                  value={pageNumFontSize}
                  onChange={(e) =>
                    setPageNumFontSize(Math.min(20, Math.max(8, Number(e.target.value) || 10)))
                  }
                  className="la-input mt-1 w-full rounded-lg bg-[var(--la-surface)] px-2.5 py-2 text-xs"
                />
              </div>
            </div>

            <button
              type="button"
              disabled={processing || !pageNumFile}
              onClick={() => void handleRunPageNumbers()}
              className="la-btn-3d inline-flex items-center gap-1.5 rounded-lg bg-[var(--la-ink)] px-4 py-2 text-xs font-semibold text-[var(--la-surface)] disabled:opacity-50"
            >
              <Hash className="h-3.5 w-3.5" />
              {processing
                ? tr('Menambahkan Nomor...', 'Adding Page Numbers...')
                : tr('Tambahkan Nomor & Simpan PDF', 'Add Page Numbers & Save PDF')}
            </button>
          </div>
        </div>
      )}

      {/* TAB 7: ROTATE & DELETE PAGES */}
      {tab === 'organize' && (
        <div className="la-panel space-y-4 rounded-xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-[var(--la-ink)]">
                {tr('Rotasi & Hapus Halaman PDF', 'Rotate & Delete PDF Pages')}
              </h2>
              <p className="text-xs text-[var(--la-ink-muted)]">
                {tr(
                  'Perbaiki orientasi halaman hasil scan yang miring/terbalik dan hapus halaman kosong sekaligus.',
                  'Fix sideways or upside-down scanned pages and remove blank/unwanted pages in one pass.'
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void pickSinglePdf(setOrganizeFile)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--la-border)] bg-[var(--la-surface-subtle)] px-3 py-2 text-xs font-medium text-[var(--la-ink)]"
            >
              <FilePlus2 className="h-3.5 w-3.5 text-[var(--la-utility)]" />
              {organizeFile
                ? tr('Ganti File PDF', 'Change PDF File')
                : tr('Pilih File PDF', 'Select PDF File')}
            </button>
          </div>

          <div className="space-y-4 rounded-xl border border-[var(--la-border)] bg-[var(--la-surface-subtle)]/50 p-4">
            {organizeFile && (
              <div className="text-xs">
                <div className="font-semibold text-[var(--la-ink)]">{organizeFile.fileName}</div>
                <div className="text-[11px] text-[var(--la-ink-muted)]">
                  {tr('Total', 'Total')} {organizeFile.pageCount} {tr('halaman', 'pages')} •{' '}
                  {formatBytes(organizeFile.sizeBytes)}
                </div>
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-[var(--la-ink-secondary)]">
                  {tr('Sudut Rotasi (Searah Jarum Jam)', 'Rotation Angle (Clockwise)')}
                </label>
                <select
                  value={rotateDegrees}
                  onChange={(e) => setRotateDegrees(Number(e.target.value) as PdfRotationDegrees)}
                  className="la-input mt-1 w-full rounded-lg bg-[var(--la-surface)] px-2.5 py-2 text-xs"
                >
                  <option value={0}>{tr('Jangan Putar (0°)', 'Do Not Rotate (0°)')}</option>
                  <option value={90}>{tr('Putar 90° Kanan', 'Rotate 90° Clockwise')}</option>
                  <option value={180}>{tr('Putar 180° (Terbalik)', 'Rotate 180° (Flip)')}</option>
                  <option value={270}>
                    {tr('Putar 270° (90° Kiri)', 'Rotate 270° (90° Left)')}
                  </option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--la-ink-secondary)]">
                  {tr(
                    'Halaman yang Diputar (kosongkan = semua)',
                    'Pages to Rotate (leave empty = all)'
                  )}
                </label>
                <input
                  type="text"
                  disabled={rotateDegrees === 0}
                  value={rotatePagesText}
                  onChange={(e) => setRotatePagesText(e.target.value)}
                  placeholder={tr('Contoh: 2, 4-6 (atau kosong)', 'Example: 2, 4-6 (or empty)')}
                  className="la-input mt-1 w-full rounded-lg bg-[var(--la-surface)] px-3 py-2 font-mono text-xs disabled:opacity-50"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--la-ink-secondary)]">
                {tr(
                  'Halaman yang Dihapus — opsional (contoh: 1, 5-7)',
                  'Pages to Delete — optional (e.g. 1, 5-7)'
                )}
              </label>
              <input
                type="text"
                value={deletePagesText}
                onChange={(e) => setDeletePagesText(e.target.value)}
                placeholder={tr(
                  'Kosongkan jika tidak ingin menghapus halaman',
                  'Leave empty to keep all pages'
                )}
                className="la-input mt-1 w-full rounded-lg bg-[var(--la-surface)] px-3 py-2 font-mono text-xs"
              />
            </div>

            <button
              type="button"
              disabled={
                processing || !organizeFile || (rotateDegrees === 0 && !deletePagesText.trim())
              }
              onClick={() => void handleRunOrganize()}
              className="la-btn-3d inline-flex items-center gap-1.5 rounded-lg bg-[var(--la-ink)] px-4 py-2 text-xs font-semibold text-[var(--la-surface)] disabled:opacity-50"
            >
              <RotateCw className="h-3.5 w-3.5" />
              {processing
                ? tr('Memproses Halaman...', 'Processing Pages...')
                : tr('Terapkan & Simpan PDF', 'Apply & Save PDF')}
            </button>
          </div>
        </div>
      )}

      {/* TAB 8: OCR OFFLINE */}
      {tab === 'ocr' && (
        <div className="la-panel space-y-4 rounded-xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-[var(--la-ink)]">
                {tr('OCR Offline — Ekstrak Teks dari Hasil Scan', 'Offline OCR — Extract Text from Scans')}
              </h2>
              <p className="text-xs text-[var(--la-ink-muted)]">
                {tr(
                  'Baca teks dari hasil scan surat/dokumen (JPG/PNG) secara lokal (ID/EN) dan isi otomatis form arsip.',
                  'Read text from scanned letters/documents (JPG/PNG) locally (ID/EN) and auto-fill archive records.'
                )}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={ocrLang}
                disabled={ocrRunning}
                onChange={(e) => setOcrLang(e.target.value as OcrLanguage)}
                className="la-input rounded-lg px-2.5 py-2 text-xs font-medium"
              >
                <option value="ind">{tr('Bahasa Indonesia (ind)', 'Indonesian (ind)')}</option>
                <option value="eng">{tr('Bahasa Inggris (eng)', 'English (eng)')}</option>
                <option value="ind+eng">{tr('Indonesia + Inggris', 'Indonesian + English')}</option>
              </select>
              <button
                type="button"
                disabled={ocrRunning}
                onClick={() => void handlePickOcrImage()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--la-border)] bg-[var(--la-surface-subtle)] px-3 py-2 text-xs font-medium text-[var(--la-ink)]"
              >
                <ImageIcon className="h-3.5 w-3.5 text-[var(--la-utility)]" />
                {ocrImage ? tr('Ganti Gambar', 'Change Image') : tr('Pilih Gambar Scan', 'Select Scan Image')}
              </button>
            </div>
          </div>

          {ocrImage && (
            <div className="space-y-3 rounded-xl border border-[var(--la-border)] bg-[var(--la-surface-subtle)]/50 p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs">
                  <div className="font-semibold text-[var(--la-ink)]">{ocrImage.fileName}</div>
                  <div className="text-[11px] text-[var(--la-ink-muted)]">
                    {formatBytes(ocrImage.sizeBytes)} • {ocrLang.toUpperCase()}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={ocrRunning}
                  onClick={() => void handleRunOcr()}
                  className="la-btn-3d inline-flex items-center gap-1.5 rounded-lg bg-[var(--la-ink)] px-4 py-2 text-xs font-semibold text-[var(--la-surface)] disabled:opacity-50"
                >
                  {ocrRunning ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <ScanText className="h-3.5 w-3.5" />
                  )}
                  {ocrRunning
                    ? tr('Memindai Teks...', 'Recognizing Text...')
                    : tr('Jalankan OCR Sekarang', 'Run OCR Now')}
                </button>
              </div>

              {ocrProgress && (
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px] text-[var(--la-ink-muted)]">
                    <span className="capitalize">{ocrProgress.status}</span>
                    <span className="font-mono font-semibold">{ocrProgress.progress}%</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--la-border)]">
                    <div
                      className="h-full rounded-full bg-[var(--la-accent)] transition-all duration-150"
                      style={{ width: `${Math.min(100, Math.max(4, ocrProgress.progress))}%` }}
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {ocrResult && (
            <div className="space-y-3 rounded-xl border border-indigo-200/80 bg-indigo-50/30 p-4 dark:border-indigo-900/60 dark:bg-indigo-950/20">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                  <h3 className="text-xs font-semibold text-[var(--la-ink)]">
                    {tr('Hasil Ekstraksi OCR', 'OCR Extraction Result')}
                  </h3>
                  <span className="rounded bg-emerald-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                    {ocrResult.confidence}% {tr('akurasi', 'confidence')}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => void handleCopyOcrText()}
                    className="inline-flex items-center gap-1 rounded-md border border-[var(--la-border)] bg-[var(--la-surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--la-ink)] hover:border-[var(--la-border-strong)]"
                  >
                    <Copy className="h-3 w-3" />
                    {tr('Salin Teks', 'Copy Text')}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleSaveOcrText()}
                    className="inline-flex items-center gap-1 rounded-md border border-[var(--la-border)] bg-[var(--la-surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--la-ink)] hover:border-[var(--la-border-strong)]"
                  >
                    <Download className="h-3 w-3" />
                    {tr('Simpan .txt', 'Save .txt')}
                  </button>
                </div>
              </div>

              {/* Detected metadata chips */}
              <div className="flex flex-wrap gap-2 text-[11px]">
                <span className="rounded-md border border-[var(--la-border)] bg-[var(--la-surface)] px-2 py-1 text-[var(--la-ink-secondary)]">
                  <strong>{tr('Nomor:', 'Doc No.:')}</strong>{' '}
                  <span className="font-mono">{ocrResult.extractedFields.documentNumber || '—'}</span>
                </span>
                <span className="rounded-md border border-[var(--la-border)] bg-[var(--la-surface)] px-2 py-1 text-[var(--la-ink-secondary)]">
                  <strong>{tr('Tahun:', 'Year:')}</strong>{' '}
                  <span className="font-mono">{ocrResult.extractedFields.year ?? '—'}</span>
                </span>
                <span className="max-w-md truncate rounded-md border border-[var(--la-border)] bg-[var(--la-surface)] px-2 py-1 text-[var(--la-ink-secondary)]">
                  <strong>{tr('Perihal:', 'Subject:')}</strong>{' '}
                  {ocrResult.extractedFields.subject || '—'}
                </span>
              </div>

              <textarea
                rows={7}
                value={ocrEditedText}
                onChange={(e) => setOcrEditedText(e.target.value)}
                className="la-input w-full rounded-lg bg-[var(--la-surface)] p-3 font-mono text-xs leading-relaxed"
              />

              {hasArchives && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleSendOcrToArchive}
                    className="la-btn-3d inline-flex items-center gap-1.5 rounded-lg bg-[var(--la-archives)] px-3.5 py-2 text-xs font-semibold text-white"
                  >
                    {tr('Buat Berkas Arsip dari Hasil OCR', 'Create Archive Record from OCR')}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Next-Step Workflow Handoff Card */}
      {lastResult && lastResult.outputFiles.length > 0 && (
        <div className="la-panel space-y-3 rounded-xl border-2 border-emerald-200 bg-emerald-50/40 p-4 dark:border-emerald-900/60 dark:bg-emerald-950/20">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              <h3 className="text-xs font-semibold text-[var(--la-ink)]">
                {tr(
                  `Output Siap (${lastResult.outputFiles.length} file) — Alur Lanjut Otomatis`,
                  `Output Ready (${lastResult.outputFiles.length} files) — Next-Step Workflow`
                )}
              </h3>
            </div>
            {lastResult.originalBytes && lastResult.outputBytes && (
              <span className="font-mono text-[11px] text-emerald-700 dark:text-emerald-300">
                {formatBytes(lastResult.originalBytes)} → {formatBytes(lastResult.outputBytes)}
              </span>
            )}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {lastResult.outputFiles.slice(0, 6).map((f) => (
              <button
                key={f.fullPath}
                type="button"
                onClick={() => void window.laStudio.archives.openAttachment(f.fullPath)}
                className="inline-flex items-center gap-1 rounded-md border border-[var(--la-border)] bg-[var(--la-surface)] px-2 py-1 font-mono text-[11px] text-[var(--la-ink)] hover:border-emerald-500"
              >
                <ExternalLink className="h-3 w-3 text-emerald-600" />
                <span className="max-w-[200px] truncate">{f.originalName}</span>
              </button>
            ))}
            {lastResult.outputFiles.length > 6 && (
              <span className="self-center text-[11px] text-[var(--la-ink-muted)]">
                +{lastResult.outputFiles.length - 6} {tr('file lainnya', 'more files')}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5 border-t border-[var(--la-border)] pt-3">
            <button
              type="button"
              onClick={() => sendFilesToRenamer(lastResult.outputFiles)}
              className="la-btn-3d inline-flex items-center gap-1.5 rounded-lg bg-[var(--la-ink)] px-3.5 py-2 text-xs font-semibold text-[var(--la-surface)]"
            >
              {tr('Kirim ke Batch Renamer', 'Send to Batch Renamer')}
              <ArrowRight className="h-3.5 w-3.5" />
            </button>

            {hasArchives && archives.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={selectedArchiveId}
                  onChange={(e) => setSelectedArchiveId(e.target.value)}
                  className="la-input max-w-xs rounded-lg bg-[var(--la-surface)] px-2.5 py-1.5 text-xs"
                >
                  <option value="">
                    {tr(
                      '-- Pilih berkas arsip untuk ditautkan --',
                      '-- Select archive record to attach --'
                    )}
                  </option>
                  {archives.slice(0, 50).map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.classificationCode || 'UMUM'} • {a.description.slice(0, 48)} ({a.year})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={!selectedArchiveId || attaching}
                  onClick={() => void handleAttachResultToArchive()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--la-archives)] px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50"
                >
                  <Paperclip className="h-3.5 w-3.5" />
                  {attaching
                    ? tr('Menautkan...', 'Attaching...')
                    : tr('Tautkan ke Daftar Arsip', 'Attach to Archive Register')}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

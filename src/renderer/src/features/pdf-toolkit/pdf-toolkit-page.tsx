import { useCallback, useEffect, useState } from 'react'
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  ExternalLink,
  FilePlus2,
  FileStack,
  Image as ImageIcon,
  Minimize2,
  Paperclip,
  Scissors,
  ShieldCheck,
  Trash2
} from 'lucide-react'
import type {
  ArchiveRecord,
  ImageFileEntry,
  PdfFileEntry,
  PdfOperationResult,
  PdfOrientation,
  PdfPageSizePreset
} from '../../../../shared/types'
import { useAppStore } from '../../stores/use-app-store'
import { cn } from '../../utils/cn'

type ToolkitTab = 'merge' | 'split' | 'images' | 'compress'

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

export function PdfToolkitPage(): React.JSX.Element {
  const { settings, sendFilesToRenamer } = useAppStore()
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

  const handlePickMergePdfs = async (): Promise<void> => {
    const res = await window.laStudio.pdfToolkit.pickPdfs(true)
    if (res.success && res.data) {
      setMergeFiles((prev) => {
        const seen = new Set(prev.map((f) => f.filePath.toLowerCase()))
        const added = res.data!.filter((f) => !seen.has(f.filePath.toLowerCase()))
        return [...prev, ...added]
      })
    } else if (res.message !== 'Pemilihan file dibatalkan.') {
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
    const res = await window.laStudio.pdfToolkit.pickPdfs(false)
    if (res.success && res.data && res.data[0]) {
      const picked = res.data[0]
      setSplitFile(picked)
      if (picked.pageCount >= 2) {
        const mid = Math.ceil(picked.pageCount / 2)
        setRangesText(`1-${mid}, ${mid + 1}-${picked.pageCount}`)
      } else {
        setRangesText('1')
      }
    } else if (res.message !== 'Pemilihan file dibatalkan.') {
      showNotice('error', res.message)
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
    } else if (res.message !== 'Pemilihan gambar dibatalkan.') {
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

  const handlePickCompressPdf = async (): Promise<void> => {
    const res = await window.laStudio.pdfToolkit.pickPdfs(false)
    if (res.success && res.data && res.data[0]) {
      setCompressFile(res.data[0])
    } else if (res.message !== 'Pemilihan file dibatalkan.') {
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
    { id: 'merge', label: 'Gabung PDF (Merge)', icon: FileStack },
    { id: 'split', label: 'Pisah PDF (Split)', icon: Scissors },
    { id: 'images', label: 'Gambar ke PDF', icon: ImageIcon },
    { id: 'compress', label: 'Kompresi Ringan', icon: Minimize2 }
  ]

  return (
    <div className="space-y-5">
      {/* Offline Privacy Banner */}
      <div className="flex items-center justify-between gap-3 rounded-xl border border-[var(--la-border)] bg-[var(--la-surface-subtle)] px-4 py-2.5 text-xs text-[var(--la-ink-secondary)]">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 shrink-0 text-[var(--la-archives)]" />
          <span>
            <strong>100% Offline & Privat:</strong> Seluruh pemrosesan PDF dilakukan lokal di
            komputer Anda — dokumen instansi tidak pernah diunggah ke internet.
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
                'inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors',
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
                Gabungkan Beberapa File PDF
              </h2>
              <p className="text-xs text-[var(--la-ink-muted)]">
                Pilih 2 atau lebih file PDF, atur urutannya dengan tombol naik/turun, lalu gabung
                menjadi 1 dokumen PDF.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void handlePickMergePdfs()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--la-border)] bg-[var(--la-surface-subtle)] px-3 py-2 text-xs font-medium text-[var(--la-ink)] hover:border-[var(--la-border-strong)]"
              >
                <FilePlus2 className="h-3.5 w-3.5 text-[var(--la-utility)]" />
                Tambah PDF
              </button>
              <button
                type="button"
                disabled={processing || mergeFiles.length < 2}
                onClick={() => void handleRunMerge()}
                className="la-btn-3d inline-flex items-center gap-1.5 rounded-lg bg-[var(--la-ink)] px-4 py-2 text-xs font-semibold text-[var(--la-surface)] disabled:opacity-50"
              >
                <FileStack className="h-3.5 w-3.5" />
                {processing ? 'Menggabungkan...' : `Gabung ${mergeFiles.length} PDF`}
              </button>
            </div>
          </div>

          {mergeFiles.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[var(--la-border)] py-12 text-center text-xs text-[var(--la-ink-muted)]">
              Belum ada file PDF dipilih. Klik <strong>Tambah PDF</strong> untuk memulai.
            </div>
          ) : (
            <div className="divide-y divide-[var(--la-border)] rounded-xl border border-[var(--la-border)]">
              {mergeFiles.map((file, idx) => (
                <div key={file.filePath} className="flex items-center justify-between gap-3 px-4 py-2.5 text-xs">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[var(--la-surface-subtle)] font-mono text-[11px] font-bold text-[var(--la-ink-muted)]">
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <div className="truncate font-semibold text-[var(--la-ink)]">{file.fileName}</div>
                      <div className="text-[11px] text-[var(--la-ink-muted)]">
                        {file.pageCount} halaman • {formatBytes(file.sizeBytes)}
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
              <h2 className="text-sm font-semibold text-[var(--la-ink)]">Pisah File PDF (Split)</h2>
              <p className="text-xs text-[var(--la-ink-muted)]">
                Pecah hasil scan 1 boks tebal menjadi beberapa berkas PDF berdasarkan rentang
                halaman atau per halaman.
              </p>
            </div>
            <button
              type="button"
              onClick={() => void handlePickSplitPdf()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--la-border)] bg-[var(--la-surface-subtle)] px-3 py-2 text-xs font-medium text-[var(--la-ink)]"
            >
              <FilePlus2 className="h-3.5 w-3.5 text-[var(--la-utility)]" />
              {splitFile ? 'Ganti File PDF' : 'Pilih File PDF'}
            </button>
          </div>

          {splitFile && (
            <div className="space-y-4 rounded-xl border border-[var(--la-border)] bg-[var(--la-surface-subtle)]/60 p-4">
              <div className="flex items-center justify-between text-xs">
                <div>
                  <div className="font-semibold text-[var(--la-ink)]">{splitFile.fileName}</div>
                  <div className="text-[11px] text-[var(--la-ink-muted)]">
                    Total {splitFile.pageCount} halaman • {formatBytes(splitFile.sizeBytes)}
                  </div>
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
                    <div className="font-semibold text-[var(--la-ink)]">Berdasarkan Rentang Halaman</div>
                    <div className="text-[11px] text-[var(--la-ink-muted)]">
                      Contoh: 1-5, 6-12, 13-20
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
                    <div className="font-semibold text-[var(--la-ink)]">Pisah Per 1 Halaman</div>
                    <div className="text-[11px] text-[var(--la-ink-muted)]">
                      Menghasilkan {splitFile.pageCount} file PDF terpisah
                    </div>
                  </div>
                </label>
              </div>

              {splitMode === 'ranges' && (
                <div>
                  <label className="block text-xs font-medium text-[var(--la-ink-secondary)]">
                    Rentang Halaman (pisahkan dengan koma)
                  </label>
                  <input
                    type="text"
                    value={rangesText}
                    onChange={(e) => setRangesText(e.target.value)}
                    placeholder="Contoh: 1-5, 6-12, 13-20"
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
                {processing ? 'Memecah PDF...' : 'Pilih Folder & Pisah PDF'}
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
                Konversi Gambar Scan (JPG / PNG) ke PDF
              </h2>
              <p className="text-xs text-[var(--la-ink-muted)]">
                Susun foto dokumen atau hasil scan JPG/PNG menjadi 1 file PDF ukuran A4, F4
                (Folio), atau ukuran asli.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void handlePickImages()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--la-border)] bg-[var(--la-surface-subtle)] px-3 py-2 text-xs font-medium text-[var(--la-ink)]"
              >
                <ImageIcon className="h-3.5 w-3.5 text-[var(--la-utility)]" />
                Tambah Gambar
              </button>
              <button
                type="button"
                disabled={processing || imageFiles.length === 0}
                onClick={() => void handleRunImagesToPdf()}
                className="la-btn-3d inline-flex items-center gap-1.5 rounded-lg bg-[var(--la-ink)] px-4 py-2 text-xs font-semibold text-[var(--la-surface)] disabled:opacity-50"
              >
                {processing ? 'Mengonversi...' : `Buat PDF (${imageFiles.length} Gambar)`}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs">
            <div className="flex items-center gap-2">
              <span className="text-[var(--la-ink-muted)]">Ukuran Kertas:</span>
              <select
                value={pageSize}
                onChange={(e) => setPageSize(e.target.value as PdfPageSizePreset)}
                className="la-input rounded-lg px-2.5 py-1.5 text-xs"
              >
                <option value="a4">A4 (210 × 297 mm)</option>
                <option value="f4">F4 / Folio (215 × 330 mm)</option>
                <option value="original">Ukuran Asli Gambar</option>
              </select>
            </div>
            {pageSize !== 'original' && (
              <div className="flex items-center gap-2">
                <span className="text-[var(--la-ink-muted)]">Orientasi:</span>
                <select
                  value={orientation}
                  onChange={(e) => setOrientation(e.target.value as PdfOrientation)}
                  className="la-input rounded-lg px-2.5 py-1.5 text-xs"
                >
                  <option value="portrait">Portrait (Tegak)</option>
                  <option value="landscape">Landscape (Mendatar)</option>
                </select>
              </div>
            )}
          </div>

          {imageFiles.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[var(--la-border)] py-12 text-center text-xs text-[var(--la-ink-muted)]">
              Belum ada gambar dipilih. Klik <strong>Tambah Gambar</strong> untuk memilih file JPG
              atau PNG.
            </div>
          ) : (
            <div className="divide-y divide-[var(--la-border)] rounded-xl border border-[var(--la-border)]">
              {imageFiles.map((img, idx) => (
                <div key={img.filePath} className="flex items-center justify-between gap-3 px-4 py-2 text-xs">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[var(--la-surface-subtle)] font-mono text-[11px] font-bold text-[var(--la-ink-muted)]">
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <div className="truncate font-semibold text-[var(--la-ink)]">{img.fileName}</div>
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
                Kompresi Ringan & Optimasi Struktur PDF
              </h2>
              <p className="text-xs text-[var(--la-ink-muted)]">
                Menghapus objek tak terpakai, riwayat revisi bertumpuk, dan mengaktifkan Object
                Streams tanpa menurunkan ketajaman teks.
              </p>
            </div>
            <button
              type="button"
              onClick={() => void handlePickCompressPdf()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--la-border)] bg-[var(--la-surface-subtle)] px-3 py-2 text-xs font-medium text-[var(--la-ink)]"
            >
              <FilePlus2 className="h-3.5 w-3.5 text-[var(--la-utility)]" />
              {compressFile ? 'Ganti File PDF' : 'Pilih File PDF'}
            </button>
          </div>

          {compressFile && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--la-border)] bg-[var(--la-surface-subtle)]/60 p-4">
              <div className="text-xs">
                <div className="font-semibold text-[var(--la-ink)]">{compressFile.fileName}</div>
                <div className="text-[11px] text-[var(--la-ink-muted)]">
                  {compressFile.pageCount} halaman • Ukuran asli:{' '}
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
                {processing ? 'Mengoptimalkan...' : 'Optimalkan & Simpan PDF'}
              </button>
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
                Output Siap ({lastResult.outputFiles.length} file) — Alur Lanjut Otomatis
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
                +{lastResult.outputFiles.length - 6} file lainnya
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5 border-t border-[var(--la-border)] pt-3">
            <button
              type="button"
              onClick={() => sendFilesToRenamer(lastResult.outputFiles)}
              className="la-btn-3d inline-flex items-center gap-1.5 rounded-lg bg-[var(--la-ink)] px-3.5 py-2 text-xs font-semibold text-[var(--la-surface)]"
            >
              Kirim ke Batch Renamer
              <ArrowRight className="h-3.5 w-3.5" />
            </button>

            {hasArchives && archives.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={selectedArchiveId}
                  onChange={(e) => setSelectedArchiveId(e.target.value)}
                  className="la-input max-w-xs rounded-lg bg-[var(--la-surface)] px-2.5 py-1.5 text-xs"
                >
                  <option value="">-- Pilih berkas arsip untuk ditautkan --</option>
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
                  {attaching ? 'Menautkan...' : 'Tautkan ke Daftar Arsip'}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

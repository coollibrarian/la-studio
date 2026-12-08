import { useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  Loader2,
  ScanBarcode,
  Search,
  Trash2,
  X
} from 'lucide-react'
import type {
  BatchDuplicateMode,
  BookInput
} from '../../../../shared/types'
import { cn } from '../../utils/cn'
import { generateCallNumber, generateDefaultBarcode } from '../../utils/ddc-helper'
import { useLang } from '../../utils/i18n'

interface BatchIsbnModalProps {
  open: boolean
  nextSequence: number
  onClose: () => void
  onSaved: (message: string) => Promise<void>
}

interface EditableBatchRow {
  isbn: string
  found: boolean
  existsInCatalog: boolean
  source: string
  statusMessage: string
  title: string
  author: string
  publisher: string
  publishYear: string
  ddcClass: string
  copies: number
}

type InputMode = 'scanner' | 'paste'

export function BatchIsbnModal({
  open,
  nextSequence,
  onClose,
  onSaved
}: BatchIsbnModalProps): React.JSX.Element | null {
  const { tr } = useLang()
  const [inputMode, setInputMode] = useState<InputMode>('scanner')
  const [scannerInput, setScannerInput] = useState('')
  const [pasteText, setPasteText] = useState('')
  const [scannedList, setScannedList] = useState<string[]>([])
  const [lastScanFeedback, setLastScanFeedback] = useState('')

  const [fetching, setFetching] = useState(false)
  const [progress, setProgress] = useState<{ completed: number; total: number; current: string }>({
    completed: 0,
    total: 0,
    current: ''
  })
  const [rows, setRows] = useState<EditableBatchRow[]>([])
  const [duplicateMode, setDuplicateMode] = useState<BatchDuplicateMode>('increment-copies')
  const [saving, setSaving] = useState(false)
  const [errorText, setErrorText] = useState('')

  const scannerRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    if (!open) return
    setScannerInput('')
    setPasteText('')
    setScannedList([])
    setLastScanFeedback('')
    setFetching(false)
    setProgress({ completed: 0, total: 0, current: '' })
    setRows([])
    setDuplicateMode('increment-copies')
    setErrorText('')
  }, [open])

  useEffect(() => {
    if (open && inputMode === 'scanner' && rows.length === 0 && !fetching) {
      window.setTimeout(() => scannerRef.current?.focus(), 60)
    }
  }, [open, inputMode, rows.length, fetching])

  const parsedPasteIsbns = useMemo(
    () =>
      Array.from(
        new Set(
          pasteText
            .split(/[\r\n,;]+/)
            .map((line) => line.replace(/[^0-9Xx]/g, '').toUpperCase())
            .filter((isbn) => isbn.length > 0)
        )
      ),
    [pasteText]
  )

  const queuedIsbns = inputMode === 'scanner' ? scannedList : parsedPasteIsbns

  const readyRows = useMemo(() => rows.filter((r) => r.title.trim().length > 0), [rows])
  const missingTitleCount = rows.length - readyRows.length

  if (!open) return null

  const handleScannerKeyDown = (e: React.KeyboardEvent<HTMLInputElement>): void => {
    if (e.key !== 'Enter') return
    e.preventDefault()
    const clean = scannerInput.replace(/[^0-9Xx]/g, '').toUpperCase()
    setScannerInput('')
    if (!clean) return

    if (scannedList.includes(clean)) {
      setLastScanFeedback(
        tr(
          `ISBN ${clean} sudah ada dalam daftar antrean.`,
          `ISBN ${clean} is already in the queue.`
        )
      )
      return
    }
    setScannedList((prev) => [...prev, clean])
    setLastScanFeedback(
      tr(
        `Ditambahkan: ${clean} (Total ${scannedList.length + 1} ISBN)`,
        `Added: ${clean} (Total ${scannedList.length + 1} ISBNs)`
      )
    )
  }

  const handleStartLookup = async (): Promise<void> => {
    if (queuedIsbns.length === 0) {
      setErrorText(
        tr(
          'Masukkan atau scan minimal 1 ISBN terlebih dahulu.',
          'Enter or scan at least 1 ISBN first.'
        )
      )
      return
    }

    setErrorText('')
    setFetching(true)
    setRows([])
    setProgress({ completed: 0, total: queuedIsbns.length, current: queuedIsbns[0] ?? '' })

    const unsubscribe = window.laStudio.library.onBatchIsbnProgress((p) => {
      setProgress({ completed: p.completed, total: p.total, current: p.currentIsbn })
      setRows((prev) => [
        ...prev,
        {
          isbn: p.item.isbn,
          found: p.item.found,
          existsInCatalog: p.item.existsInCatalog,
          source: p.item.source,
          statusMessage: p.item.message,
          title: p.item.title,
          author: p.item.author,
          publisher: p.item.publisher,
          publishYear: p.item.publishYear,
          ddcClass: '',
          copies: 1
        }
      ])
    })

    try {
      const res = await window.laStudio.library.batchLookupIsbn(queuedIsbns)
      if (!res.success) {
        setErrorText(res.message)
      }
    } finally {
      unsubscribe()
      setFetching(false)
    }
  }

  const updateRowField = <K extends keyof EditableBatchRow>(
    index: number,
    field: K,
    value: EditableBatchRow[K]
  ): void => {
    setRows((prev) => prev.map((row, idx) => (idx === index ? { ...row, [field]: value } : row)))
  }

  const removeRow = (index: number): void => {
    setRows((prev) => prev.filter((_, idx) => idx !== index))
  }

  const handleSaveAll = async (): Promise<void> => {
    if (readyRows.length === 0) {
      setErrorText(
        tr(
          'Belum ada baris yang memiliki Judul Buku. Lengkapi judul terlebih dahulu.',
          'No rows have a Book Title yet. Please fill in titles first.'
        )
      )
      return
    }

    setSaving(true)
    setErrorText('')

    const payload: BookInput[] = readyRows.map((row, idx) => {
      const ddc = row.ddcClass.trim()
      return {
        isbn: row.isbn.trim(),
        title: row.title.trim(),
        author: row.author.trim(),
        publisher: row.publisher.trim(),
        publishYear: row.publishYear.trim(),
        ddcClass: ddc,
        callNumber: ddc ? generateCallNumber(ddc, row.author, row.title) : '',
        barcode: generateDefaultBarcode(nextSequence + idx),
        copies: Math.max(1, Math.floor(row.copies || 1)),
        notes: '',
        customMetadata: []
      }
    })

    const res = await window.laStudio.library.batchSaveBooks(payload, duplicateMode)
    setSaving(false)

    if (res.success) {
      await onSaved(res.message)
      onClose()
    } else {
      setErrorText(res.message)
    }
  }

  const progressPct =
    progress.total > 0 ? Math.min(100, Math.round((progress.completed / progress.total) * 100)) : 0

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-[2px]">
      <div className="la-panel flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-[var(--la-border)] px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--la-library-soft)] text-[var(--la-library)]">
              <ScanBarcode className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2 className="text-[15px] font-semibold text-[var(--la-ink)]">
                {tr(
                  'Tambah Massal — Batch ISBN & USB Barcode Scanner',
                  'Bulk Add — Batch ISBN & USB Barcode Scanner'
                )}
              </h2>
              <p className="text-xs text-[var(--la-ink-muted)]">
                {tr(
                  'Scan beruntun 20–50 buku dengan USB scanner atau paste daftar ISBN sekaligus untuk tarik metadata otomatis.',
                  'Continuously scan 20–50 books with a USB scanner or paste a list of ISBNs to auto-fetch metadata.'
                )}
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={fetching || saving}
            onClick={onClose}
            aria-label={tr('Tutup', 'Close')}
            className="rounded-lg p-1.5 text-[var(--la-ink-muted)] hover:bg-[var(--la-surface-subtle)] hover:text-[var(--la-ink)] disabled:opacity-50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
          {/* Input Mode Switcher */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex rounded-lg border border-[var(--la-border)] bg-[var(--la-surface-subtle)] p-0.5">
              <button
                type="button"
                disabled={fetching}
                onClick={() => setInputMode('scanner')}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors',
                  inputMode === 'scanner'
                    ? 'bg-[var(--la-surface)] text-[var(--la-ink)] shadow-xs'
                    : 'text-[var(--la-ink-muted)] hover:text-[var(--la-ink)]'
                )}
              >
                <ScanBarcode className="h-3.5 w-3.5 text-[var(--la-library)]" />
                {tr('Mode USB Barcode Scanner', 'USB Barcode Scanner Mode')} ({scannedList.length})
              </button>
              <button
                type="button"
                disabled={fetching}
                onClick={() => setInputMode('paste')}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors',
                  inputMode === 'paste'
                    ? 'bg-[var(--la-surface)] text-[var(--la-ink)] shadow-xs'
                    : 'text-[var(--la-ink-muted)] hover:text-[var(--la-ink)]'
                )}
              >
                <ClipboardList className="h-3.5 w-3.5 text-[var(--la-library)]" />
                {tr('Paste Daftar ISBN', 'Paste ISBN List')} ({parsedPasteIsbns.length})
              </button>
            </div>

            <button
              type="button"
              disabled={fetching || queuedIsbns.length === 0}
              onClick={() => void handleStartLookup()}
              className="la-btn-3d inline-flex items-center gap-1.5 rounded-lg bg-[var(--la-library)] px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
            >
              {fetching ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Search className="h-3.5 w-3.5" />
              )}
              {fetching
                ? tr(
                    `Mencari (${progress.completed}/${progress.total})...`,
                    `Looking up (${progress.completed}/${progress.total})...`
                  )
                : tr(
                    `Cari Metadata (${queuedIsbns.length} ISBN)`,
                    `Fetch Metadata (${queuedIsbns.length} ISBNs)`
                  )}
            </button>
          </div>

          {/* Scanner OR Paste Area */}
          {inputMode === 'scanner' ? (
            <div className="rounded-xl border border-[var(--la-border)] bg-[var(--la-library-soft)]/50 p-4">
              <label className="block text-xs font-semibold text-[var(--la-library)]">
                {tr(
                  'Arahkan kursor di bawah lalu tembak barcode ISBN (otomatis Enter)',
                  'Place cursor below and scan ISBN barcode (auto-Enter)'
                )}
              </label>
              <div className="mt-2 flex gap-2">
                <input
                  ref={scannerRef}
                  type="text"
                  disabled={fetching}
                  value={scannerInput}
                  onChange={(e) => setScannerInput(e.target.value)}
                  onKeyDown={handleScannerKeyDown}
                  placeholder={tr(
                    'Scan barcode ISBN 10 / 13 digit lalu tekan Enter...',
                    'Scan 10 / 13-digit ISBN barcode then press Enter...'
                  )}
                  className="la-input flex-1 rounded-lg bg-[var(--la-surface)] px-3 py-2.5 font-mono text-sm"
                />
                {scannedList.length > 0 && (
                  <button
                    type="button"
                    disabled={fetching}
                    onClick={() => {
                      setScannedList([])
                      setLastScanFeedback('')
                    }}
                    className="rounded-lg border border-[var(--la-border)] bg-[var(--la-surface)] px-3 py-2 text-xs font-medium text-[var(--la-ink-secondary)] hover:text-rose-600"
                  >
                    {tr('Bersihkan', 'Clear')}
                  </button>
                )}
              </div>
              {lastScanFeedback && (
                <p className="mt-1.5 text-[11px] font-medium text-[var(--la-ink-secondary)]">
                  {lastScanFeedback}
                </p>
              )}
              {scannedList.length > 0 && (
                <div className="mt-3 flex max-h-24 flex-wrap gap-1.5 overflow-y-auto">
                  {scannedList.map((code) => (
                    <span
                      key={code}
                      className="inline-flex items-center gap-1 rounded-md border border-[var(--la-border)] bg-[var(--la-surface)] px-2 py-0.5 font-mono text-[11px] font-medium text-[var(--la-ink)]"
                    >
                      {code}
                      <button
                        type="button"
                        disabled={fetching}
                        onClick={() => setScannedList((prev) => prev.filter((c) => c !== code))}
                        className="text-[var(--la-ink-muted)] hover:text-rose-600"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-xl border border-[var(--la-border)] bg-[var(--la-surface-subtle)] p-4">
              <label className="block text-xs font-semibold text-[var(--la-ink)]">
                {tr(
                  'Paste daftar ISBN (satu ISBN per baris, atau pisahkan dengan koma)',
                  'Paste ISBN list (one ISBN per line, or comma-separated)'
                )}
              </label>
              <textarea
                rows={4}
                disabled={fetching}
                value={pasteText}
                onChange={(e) => setPasteText(e.target.value)}
                placeholder={'9786022916628\n9789792248616\n9786020332956'}
                className="la-input mt-2 w-full rounded-lg bg-[var(--la-surface)] px-3 py-2 font-mono text-xs"
              />
            </div>
          )}

          {/* Progress bar */}
          {fetching && (
            <div className="rounded-xl border border-[var(--la-border)] bg-[var(--la-surface-subtle)] p-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[var(--la-ink)]">
                  {tr('Mengambil metadata ISBN:', 'Fetching ISBN metadata:')}{' '}
                  <strong className="font-mono">{progress.current}</strong>
                </span>
                <span className="font-mono font-semibold text-[var(--la-library)] tabular-nums">
                  {progress.completed} / {progress.total} ({progressPct}%)
                </span>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[var(--la-border)]">
                <div
                  className="h-full rounded-full bg-[var(--la-library)] transition-all duration-200"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>
          )}

          {/* Results preview & inline editor */}
          {rows.length > 0 && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-3 text-xs">
                  <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-400">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {tr('Siap Simpan:', 'Ready to Save:')} {readyRows.length}
                  </span>
                  {missingTitleCount > 0 && (
                    <span className="inline-flex items-center gap-1 font-medium text-amber-700 dark:text-amber-400">
                      <AlertTriangle className="h-3.5 w-3.5" />
                      {tr('Perlu Lengkapi Manual:', 'Needs Manual Entry:')} {missingTitleCount}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2 text-xs">
                  <span className="text-[var(--la-ink-muted)]">
                    {tr('Jika ISBN sudah ada:', 'If ISBN already exists:')}
                  </span>
                  <select
                    value={duplicateMode}
                    onChange={(e) => setDuplicateMode(e.target.value as BatchDuplicateMode)}
                    className="la-input rounded-lg px-2.5 py-1 text-xs"
                  >
                    <option value="increment-copies">
                      {tr('Tambah Eksemplar (+copies)', 'Increment Copies (+copies)')}
                    </option>
                    <option value="skip">{tr('Lewati Duplikat', 'Skip Duplicates')}</option>
                    <option value="allow">{tr('Tetap Simpan Baru', 'Save as New Anyway')}</option>
                  </select>
                </div>
              </div>

              <div className="max-h-72 overflow-auto rounded-xl border border-[var(--la-border)]">
                <table className="w-full border-collapse text-left text-[11px]">
                  <thead className="sticky top-0 bg-[var(--la-surface-subtle)]">
                    <tr className="border-b border-[var(--la-border)] text-[10px] font-semibold tracking-wider text-[var(--la-ink-muted)] uppercase">
                      <th className="px-2.5 py-2">{tr('ISBN & Status', 'ISBN & Status')}</th>
                      <th className="px-2.5 py-2">{tr('Judul Buku *', 'Book Title *')}</th>
                      <th className="px-2.5 py-2">{tr('Pengarang', 'Author')}</th>
                      <th className="px-2.5 py-2">{tr('Penerbit / Thn', 'Publisher / Year')}</th>
                      <th className="w-20 px-2.5 py-2">DDC</th>
                      <th className="w-16 px-2.5 py-2 text-center">{tr('Eks', 'Copies')}</th>
                      <th className="w-8 px-2 py-2" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--la-border)]">
                    {rows.map((row, idx) => (
                      <tr
                        key={`${row.isbn}-${idx}`}
                        className={cn(!row.title.trim() && 'bg-amber-50/40 dark:bg-amber-950/20')}
                      >
                        <td className="px-2.5 py-2 align-top whitespace-nowrap">
                          <div className="font-mono font-semibold text-[var(--la-ink)]">
                            {row.isbn}
                          </div>
                          <div className="mt-0.5 flex flex-wrap gap-1">
                            <span
                              className={cn(
                                'rounded px-1.5 py-0.5 text-[9px] font-semibold',
                                row.title.trim()
                                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                                  : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                              )}
                            >
                              {row.title.trim()
                                ? tr('Siap Simpan', 'Ready to Save')
                                : tr('Lengkapi Manual', 'Fill Manually')}
                            </span>
                            {row.existsInCatalog && (
                              <span className="rounded bg-indigo-100 px-1.5 py-0.5 text-[9px] font-semibold text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300">
                                {tr('Sudah Ada', 'Already Exists')}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-2 py-1.5 align-top">
                          <input
                            type="text"
                            value={row.title}
                            onChange={(e) => updateRowField(idx, 'title', e.target.value)}
                            placeholder={tr('Isi judul buku...', 'Enter book title...')}
                            className="la-input w-48 rounded px-2 py-1 text-xs"
                          />
                        </td>
                        <td className="px-2 py-1.5 align-top">
                          <input
                            type="text"
                            value={row.author}
                            onChange={(e) => updateRowField(idx, 'author', e.target.value)}
                            placeholder={tr('Pengarang', 'Author')}
                            className="la-input w-36 rounded px-2 py-1 text-xs"
                          />
                        </td>
                        <td className="px-2 py-1.5 align-top">
                          <div className="flex gap-1">
                            <input
                              type="text"
                              value={row.publisher}
                              onChange={(e) => updateRowField(idx, 'publisher', e.target.value)}
                              placeholder={tr('Penerbit', 'Publisher')}
                              className="la-input w-28 rounded px-2 py-1 text-xs"
                            />
                            <input
                              type="text"
                              value={row.publishYear}
                              onChange={(e) => updateRowField(idx, 'publishYear', e.target.value)}
                              placeholder={tr('Thn', 'Year')}
                              className="la-input w-14 rounded px-1.5 py-1 text-xs"
                            />
                          </div>
                        </td>
                        <td className="px-2 py-1.5 align-top">
                          <input
                            type="text"
                            value={row.ddcClass}
                            onChange={(e) => updateRowField(idx, 'ddcClass', e.target.value)}
                            placeholder="813"
                            className="la-input w-16 rounded px-2 py-1 font-mono text-xs"
                          />
                        </td>
                        <td className="px-2 py-1.5 align-top">
                          <input
                            type="number"
                            min={1}
                            value={row.copies}
                            onChange={(e) =>
                              updateRowField(idx, 'copies', Math.max(1, Number(e.target.value) || 1))
                            }
                            className="la-input w-14 rounded px-1.5 py-1 text-center text-xs"
                          />
                        </td>
                        <td className="px-1.5 py-2 align-top">
                          <button
                            type="button"
                            onClick={() => removeRow(idx)}
                            title={tr('Hapus baris', 'Remove row')}
                            className="rounded p-1 text-[var(--la-ink-muted)] hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {errorText && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300">
              {errorText}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-[var(--la-border)] px-6 py-4">
          <span className="text-[11px] text-[var(--la-ink-muted)]">
            {tr(
              'Antrean fetch ramah rate-limit API • Penyimpanan ke SQLite dalam 1 transaksi.',
              'API rate-limit friendly fetch queue • Saved to SQLite in 1 transaction.'
            )}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={fetching || saving}
              onClick={onClose}
              className="rounded-lg border border-[var(--la-border)] bg-[var(--la-surface-subtle)] px-4 py-2 text-xs font-medium text-[var(--la-ink-secondary)] hover:text-[var(--la-ink)] disabled:opacity-50"
            >
              {tr('Batal', 'Cancel')}
            </button>
            <button
              type="button"
              disabled={fetching || saving || readyRows.length === 0}
              onClick={() => void handleSaveAll()}
              className="la-btn-3d inline-flex items-center gap-1.5 rounded-lg bg-[var(--la-ink)] px-4 py-2 text-xs font-semibold text-[var(--la-surface)] disabled:opacity-50"
            >
              {saving
                ? tr('Menyimpan...', 'Saving...')
                : tr(
                    `Simpan Semua (${readyRows.length} Buku)`,
                    `Save All (${readyRows.length} Books)`
                  )}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

import { useEffect, useMemo, useState } from 'react'
import { BookmarkCheck, Loader2, Plus, Search, Tags, Trash2, X } from 'lucide-react'
import type {
  BookInput,
  BookRecord,
  CustomMetadataField,
  DdcDictionaryEntry
} from '../../../../shared/types'
import { IconCallNumberStamp } from '../../components/ui/studio-icons'
import { cn } from '../../utils/cn'
import { useLang } from '../../utils/i18n'
import {
  DDC_CATALOG,
  generateCallNumber,
  generateDefaultBarcode,
  SCHOOL_DDC_PRESETS
} from '../../utils/ddc-helper'
import { suggestDdcClasses } from '../../utils/smart-assist'

interface BookFormModalProps {
  open: boolean
  editingBook: BookRecord | null
  nextSequence: number
  onClose: () => void
  onSaved: (message: string) => Promise<void>
}

const EMPTY_FORM: BookInput = {
  isbn: '',
  title: '',
  author: '',
  publisher: '',
  publishYear: '',
  ddcClass: '',
  callNumber: '',
  barcode: '',
  copies: 1,
  notes: '',
  customMetadata: []
}

const SUGGESTED_METADATA_FIELDS: Array<{
  keyId: string
  keyEn: string
  placeholderId: string
  placeholderEn: string
}> = [
  {
    keyId: 'Edisi',
    keyEn: 'Edition',
    placeholderId: 'Contoh: Cetakan ke-2 / Edisi Revisi',
    placeholderEn: 'e.g., 2nd Printing / Revised Edition'
  },
  {
    keyId: 'Tempat Terbit',
    keyEn: 'Place of Publication',
    placeholderId: 'Contoh: Jakarta',
    placeholderEn: 'e.g., New York'
  },
  {
    keyId: 'Bahasa',
    keyEn: 'Language',
    placeholderId: 'Contoh: Indonesia / Inggris',
    placeholderEn: 'e.g., English / Indonesian'
  },
  {
    keyId: 'Kolasi',
    keyEn: 'Collation',
    placeholderId: 'Contoh: xii, 240 hlm.; 21 cm',
    placeholderEn: 'e.g., xii, 240 pp.; 21 cm'
  },
  {
    keyId: 'Subjek',
    keyEn: 'Subject',
    placeholderId: 'Contoh: Fiksi Indonesia / Matematika',
    placeholderEn: 'e.g., Fiction / Mathematics'
  },
  {
    keyId: 'Judul Seri',
    keyEn: 'Series Title',
    placeholderId: 'Contoh: Seri Olimpiade Sains',
    placeholderEn: 'e.g., Science Olympiad Series'
  },
  {
    keyId: 'Sumber Perolehan',
    keyEn: 'Acquisition Source',
    placeholderId: 'Contoh: Dana BOS 2026 / Hibah',
    placeholderEn: 'e.g., Grant 2026 / Donation'
  },
  {
    keyId: 'Lokasi Rak',
    keyEn: 'Shelf Location',
    placeholderId: 'Contoh: Rak A2 — Fiksi',
    placeholderEn: 'e.g., Shelf A2 — Fiction'
  }
]

export function BookFormModal({
  open,
  editingBook,
  nextSequence,
  onClose,
  onSaved
}: BookFormModalProps): React.JSX.Element | null {
  const { isEn, tr } = useLang()
  const [form, setForm] = useState<BookInput>(EMPTY_FORM)
  const [customDdc, setCustomDdc] = useState<DdcDictionaryEntry[]>([])
  const [showDdcSuggestions, setShowDdcSuggestions] = useState(false)
  const [lookingUp, setLookingUp] = useState(false)
  const [lookupStatus, setLookupStatus] = useState<{
    type: 'info' | 'success' | 'error'
    text: string
  } | null>(null)
  const [saving, setSaving] = useState(false)
  const [errorText, setErrorText] = useState('')

  useEffect(() => {
    if (!open) return
    setLookupStatus(null)
    setErrorText('')
    setShowDdcSuggestions(false)

    void window.laStudio.dictionary.listDdc().then((res) => {
      if (res.success && res.data) {
        setCustomDdc(res.data)
      }
    })

    if (editingBook) {
      setForm({
        isbn: editingBook.isbn,
        title: editingBook.title,
        author: editingBook.author,
        publisher: editingBook.publisher,
        publishYear: editingBook.publishYear,
        ddcClass: editingBook.ddcClass,
        callNumber: editingBook.callNumber,
        barcode: editingBook.barcode,
        copies: editingBook.copies,
        notes: editingBook.notes,
        customMetadata: editingBook.customMetadata.map((m) => ({ ...m }))
      })
    } else {
      setForm({
        ...EMPTY_FORM,
        barcode: generateDefaultBarcode(nextSequence),
        customMetadata: []
      })
    }
  }, [open, editingBook, nextSequence])

  const mergedDdcList = useMemo(() => {
    const customCodes = new Set(customDdc.map((c) => c.code.toUpperCase()))
    return [
      ...customDdc.map((item) => ({
        code: item.code,
        label: item.label,
        examples: item.examples,
        isCustom: true
      })),
      ...DDC_CATALOG.filter((p) => !customCodes.has(p.code.toUpperCase())).map((p) => ({
        code: p.code,
        label: p.label,
        examples: p.examples,
        isCustom: false
      }))
    ]
  }, [customDdc])

  const ddcSuggestions = useMemo(() => {
    const q = form.ddcClass.trim().toLowerCase()
    if (!q) return mergedDdcList.slice(0, 8)
    return mergedDdcList
      .filter(
        (item) =>
          item.code.toLowerCase().includes(q) ||
          item.label.toLowerCase().includes(q) ||
          item.examples.toLowerCase().includes(q)
      )
      .slice(0, 8)
  }, [mergedDdcList, form.ddcClass])

  if (!open) return null

  const applyDdcCode = (code: string): void => {
    setForm((prev) => ({
      ...prev,
      ddcClass: code,
      callNumber: generateCallNumber(code, prev.author, prev.title)
    }))
    setShowDdcSuggestions(false)
  }

  const handleLookupIsbn = async (): Promise<void> => {
    const clean = form.isbn.trim()
    if (!clean) {
      setLookupStatus({
        type: 'error',
        text: tr('Masukkan nomor ISBN terlebih dahulu.', 'Please enter an ISBN number first.')
      })
      return
    }

    setLookingUp(true)
    setLookupStatus({
      type: 'info',
      text: tr('Mencari data buku berdasarkan ISBN...', 'Looking up book metadata by ISBN...')
    })
    const res = await window.laStudio.library.lookupIsbn(clean)
    setLookingUp(false)

    if (res.success && res.data) {
      const found = res.data
      setForm((prev) => {
        const nextTitle = found.title || prev.title
        const nextAuthor = found.author || prev.author
        const autoCall = prev.ddcClass
          ? generateCallNumber(prev.ddcClass, nextAuthor, nextTitle)
          : prev.callNumber
        return {
          ...prev,
          isbn: found.isbn,
          title: nextTitle,
          author: nextAuthor,
          publisher: found.publisher || prev.publisher,
          publishYear: found.publishYear || prev.publishYear,
          callNumber: autoCall
        }
      })
      setLookupStatus({ type: 'success', text: res.message })
    } else {
      setLookupStatus({ type: 'error', text: res.message })
    }
  }

  const smartDdcRecommendations = useMemo(
    () => suggestDdcClasses(`${form.title} ${form.notes}`, customDdc, 3),
    [form.title, form.notes, customDdc]
  )

  const handleAutoCallNumber = (): void => {
    const generated = generateCallNumber(form.ddcClass, form.author, form.title)
    setForm((prev) => ({ ...prev, callNumber: generated }))
  }

  const handleAddMetadataRow = (presetKey = ''): void => {
    setForm((prev) => {
      if (
        presetKey &&
        prev.customMetadata.some((m) => m.key.toLowerCase() === presetKey.toLowerCase())
      ) {
        return prev
      }
      return {
        ...prev,
        customMetadata: [...prev.customMetadata, { key: presetKey, value: '' }]
      }
    })
  }

  const handleUpdateMetadataRow = (
    index: number,
    field: keyof CustomMetadataField,
    value: string
  ): void => {
    setForm((prev) => ({
      ...prev,
      customMetadata: prev.customMetadata.map((item, idx) =>
        idx === index ? { ...item, [field]: value } : item
      )
    }))
  }

  const handleRemoveMetadataRow = (index: number): void => {
    setForm((prev) => ({
      ...prev,
      customMetadata: prev.customMetadata.filter((_, idx) => idx !== index)
    }))
  }

  const getValuePlaceholder = (key: string): string => {
    const normalized = key.trim().toLowerCase()
    const match = SUGGESTED_METADATA_FIELDS.find(
      (s) => s.keyId.toLowerCase() === normalized || s.keyEn.toLowerCase() === normalized
    )
    if (match) return isEn ? match.placeholderEn : match.placeholderId
    return tr('Isi nilai metadata...', 'Enter metadata value...')
  }

  const handleSubmit = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    if (!form.title.trim()) {
      setErrorText(tr('Judul buku wajib diisi.', 'Book title is required.'))
      return
    }

    setSaving(true)
    setErrorText('')

    const res = editingBook
      ? await window.laStudio.library.updateBook(editingBook.id, form)
      : await window.laStudio.library.createBook(form)

    setSaving(false)

    if (res.success) {
      await onSaved(res.message)
      onClose()
    } else {
      setErrorText(res.message)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]">
      <div className="la-panel flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl">
        {/* Modal header */}
        <div className="flex items-center justify-between border-b border-[var(--la-border)] px-6 py-4">
          <div>
            <h2 className="text-[15px] font-semibold tracking-[-0.01em] text-[var(--la-ink)]">
              {editingBook
                ? tr('Edit Data Buku', 'Edit Book Details')
                : tr('Tambah Buku ke Katalog', 'Add Book to Catalog')}
            </h2>
            <p className="text-xs text-[var(--la-ink-muted)]">
              {tr(
                'Cari cepat via ISBN (online), isi manual (offline), dan tambahkan metadata kustom jika dibutuhkan.',
                'Quick lookup via ISBN (online), enter manually (offline), and add custom metadata if needed.'
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={tr('Tutup dialog', 'Close dialog')}
            className="rounded-lg p-1.5 text-[var(--la-ink-muted)] transition-colors hover:bg-[var(--la-surface-subtle)] hover:text-[var(--la-ink)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Form body */}
        <form onSubmit={(e) => void handleSubmit(e)} className="overflow-y-auto px-6 py-5">
          {/* ISBN Lookup bar */}
          <div className="rounded-xl border border-[var(--la-border)] bg-[var(--la-library-soft)] p-3.5">
            <label className="block text-xs font-semibold text-[var(--la-library)]">
              {tr(
                'ISBN (10 / 13 digit) — Tarik Metadata Otomatis',
                'ISBN (10 / 13 digits) — Auto-Fetch Metadata'
              )}
            </label>
            <div className="mt-2 flex gap-2">
              <input
                type="text"
                value={form.isbn}
                onChange={(e) => setForm((prev) => ({ ...prev, isbn: e.target.value }))}
                placeholder={tr('Contoh: 9786022916628', 'e.g., 9786022916628')}
                className="la-input flex-1 rounded-lg bg-[var(--la-surface)] px-3 py-2 font-mono text-sm"
              />
              <button
                type="button"
                disabled={lookingUp}
                onClick={() => void handleLookupIsbn()}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[var(--la-library)] px-3.5 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-60"
              >
                {lookingUp ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Search className="h-3.5 w-3.5" />
                )}
                {tr('Cari ISBN', 'Lookup ISBN')}
              </button>
            </div>
            {lookupStatus && (
              <p
                className={
                  lookupStatus.type === 'success'
                    ? 'mt-2 text-xs font-medium text-[var(--la-archives)]'
                    : lookupStatus.type === 'error'
                      ? 'mt-2 text-xs text-[var(--la-utility)]'
                      : 'mt-2 text-xs text-[var(--la-ink-secondary)]'
                }
              >
                {lookupStatus.text}
              </p>
            )}
          </div>

          {/* Core book fields */}
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[var(--la-ink-secondary)]">
                {tr('Judul Buku', 'Book Title')} <span className="text-[var(--la-danger)]">*</span>
              </label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
                placeholder={tr('Masukkan judul lengkap buku', 'Enter full book title')}
                className="la-input mt-1 w-full rounded-lg px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--la-ink-secondary)]">
                {tr('Pengarang', 'Author')}
              </label>
              <input
                type="text"
                value={form.author}
                onChange={(e) => setForm((prev) => ({ ...prev, author: e.target.value }))}
                placeholder={tr('Contoh: Andrea Hirata', 'e.g., Andrea Hirata')}
                className="la-input mt-1 w-full rounded-lg px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--la-ink-secondary)]">
                {tr('Penerbit', 'Publisher')}
              </label>
              <input
                type="text"
                value={form.publisher}
                onChange={(e) => setForm((prev) => ({ ...prev, publisher: e.target.value }))}
                placeholder={tr('Contoh: Bentang Pustaka', 'e.g., Penguin Books')}
                className="la-input mt-1 w-full rounded-lg px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--la-ink-secondary)]">
                {tr('Tahun Terbit', 'Publication Year')}
              </label>
              <input
                type="text"
                value={form.publishYear}
                onChange={(e) => setForm((prev) => ({ ...prev, publishYear: e.target.value }))}
                placeholder={tr('Contoh: 2024', 'e.g., 2024')}
                className="la-input mt-1 w-full rounded-lg px-3 py-2 text-sm tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--la-ink-secondary)]">
                {tr('Jumlah Eksemplar', 'Number of Copies')}
              </label>
              <input
                type="number"
                min={1}
                value={form.copies}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, copies: Math.max(1, Number(e.target.value) || 1) }))
                }
                className="la-input mt-1 w-full rounded-lg px-3 py-2 text-sm tabular-nums"
              />
            </div>

            <div className="relative">
              <label className="flex items-center justify-between text-xs font-medium text-[var(--la-ink-secondary)]">
                <span>{tr('Klasifikasi DDC', 'DDC Classification')}</span>
                <span className="inline-flex items-center gap-0.5 text-[10px] font-normal text-[var(--la-library)]">
                  <BookmarkCheck className="h-2.5 w-2.5" />
                  Smart DDC Assist
                </span>
              </label>
              {smartDdcRecommendations.length > 0 && (
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5 rounded-lg border border-sky-200/80 bg-sky-50/70 px-2.5 py-1.5 dark:border-sky-900/60 dark:bg-sky-950/30">
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-sky-800 dark:text-sky-300">
                    <BookmarkCheck className="h-3 w-3" />
                    {tr('Saran DDC:', 'Suggested DDC:')}
                  </span>
                  {smartDdcRecommendations.map((sug) => (
                    <button
                      key={sug.code}
                      type="button"
                      onClick={() => applyDdcCode(sug.code)}
                      title={sug.label}
                      className="inline-flex items-center gap-1 rounded-md border border-sky-200 bg-white px-2 py-0.5 text-[10px] font-medium text-sky-900 transition-colors hover:border-sky-400 hover:bg-sky-100 dark:border-sky-800 dark:bg-slate-900 dark:text-sky-200 dark:hover:bg-sky-900/60"
                    >
                      <span className="font-mono font-bold">{sug.code}</span>
                      <span className="max-w-[140px] truncate">{sug.label.replace(/^[^—]+—\s*/, '')}</span>
                    </button>
                  ))}
                </div>
              )}
              <div className="mt-1 flex gap-2">
                <input
                  type="text"
                  value={form.ddcClass}
                  onFocus={() => setShowDdcSuggestions(true)}
                  onBlur={() => window.setTimeout(() => setShowDdcSuggestions(false), 160)}
                  onChange={(e) => {
                    setForm((prev) => ({ ...prev, ddcClass: e.target.value }))
                    setShowDdcSuggestions(true)
                  }}
                  placeholder={tr('Ketik 813 / topik...', 'Type 813 / topic...')}
                  className="la-input w-32 rounded-lg px-3 py-2 font-mono text-sm"
                />
                <select
                  value=""
                  onChange={(e) => {
                    const code = e.target.value
                    if (!code) return
                    applyDdcCode(code)
                  }}
                  className="la-input min-w-0 flex-1 rounded-lg px-2.5 py-2 text-xs"
                >
                  <option value="">{tr('Pilih cepat kelas DDC...', 'Quick-pick DDC class...')}</option>
                  {customDdc.length > 0 && (
                    <optgroup label={tr('Kamus DDC Instansi (Kustom)', 'Institution DDC Dictionary (Custom)')}>
                      {customDdc.map((item) => (
                        <option key={`custom-${item.id}`} value={item.code}>
                          {item.code} — {item.label}
                        </option>
                      ))}
                    </optgroup>
                  )}
                  <optgroup label={tr('Preset DDC Populer', 'Popular DDC Presets')}>
                    {SCHOOL_DDC_PRESETS.map((preset) => (
                      <option key={preset.code} value={preset.code}>
                        {preset.label}
                      </option>
                    ))}
                  </optgroup>
                </select>
              </div>
              {showDdcSuggestions && ddcSuggestions.length > 0 && (
                <div className="absolute top-full left-0 z-30 mt-1 max-h-52 w-80 overflow-y-auto rounded-xl border border-[var(--la-border)] bg-[var(--la-surface)] py-1 shadow-xl">
                  {ddcSuggestions.map((item) => (
                    <button
                      key={`${item.isCustom ? 'c' : 'b'}-${item.code}`}
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault()
                        applyDdcCode(item.code)
                      }}
                      className="flex w-full flex-col gap-0.5 px-3 py-2 text-left text-xs transition-colors hover:bg-[var(--la-library-soft)]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono font-bold text-[var(--la-ink)]">
                          {item.code}
                        </span>
                        <span
                          className={cn(
                            'rounded px-1.5 py-0.5 text-[9px] font-semibold uppercase',
                            item.isCustom
                              ? 'bg-[var(--la-library-soft)] text-[var(--la-library)]'
                              : 'bg-[var(--la-surface-subtle)] text-[var(--la-ink-muted)]'
                          )}
                        >
                          {item.isCustom ? tr('Kustom', 'Custom') : tr('Bawaan', 'Built-in')}
                        </span>
                      </div>
                      <span className="truncate text-[11px] text-[var(--la-ink-secondary)]">
                        {item.label}
                      </span>
                      {item.examples && (
                        <span className="truncate text-[10px] text-[var(--la-ink-muted)]">
                          {item.examples}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--la-ink-secondary)]">
                {tr('Nomor Panggil (Call Number)', 'Call Number')}
              </label>
              <div className="mt-1 flex gap-1.5">
                <input
                  type="text"
                  value={form.callNumber}
                  onChange={(e) => setForm((prev) => ({ ...prev, callNumber: e.target.value }))}
                  placeholder={tr('Contoh: 813 HIR l', 'e.g., 813 HIR l')}
                  className="la-input min-w-0 flex-1 rounded-lg px-3 py-2 font-mono text-sm"
                />
                <button
                  type="button"
                  onClick={handleAutoCallNumber}
                  title={tr(
                    'Susun Nomor Panggil otomatis dari DDC, Pengarang & Judul',
                    'Auto-generate Call Number from DDC, Author & Title'
                  )}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[var(--la-border)] bg-[var(--la-surface-subtle)] px-2.5 py-2 text-xs font-medium text-[var(--la-ink-secondary)] transition-colors hover:border-[var(--la-border-strong)] hover:text-[var(--la-ink)]"
                >
                  <IconCallNumberStamp className="h-3.5 w-3.5 text-[var(--la-library)]" />
                  Auto
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--la-ink-secondary)]">
                {tr('Kode Eksemplar / Barcode', 'Item Code / Barcode')}
              </label>
              <input
                type="text"
                value={form.barcode}
                onChange={(e) => setForm((prev) => ({ ...prev, barcode: e.target.value }))}
                placeholder={tr('Contoh: B00001', 'e.g., B00001')}
                className="la-input mt-1 w-full rounded-lg px-3 py-2 font-mono text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--la-ink-secondary)]">
                {tr('Catatan (opsional)', 'Notes (optional)')}
              </label>
              <input
                type="text"
                value={form.notes}
                onChange={(e) => setForm((prev) => ({ ...prev, notes: e.target.value }))}
                placeholder={tr(
                  'Contoh: Bantuan BOS 2026 / Kondisi baik',
                  'e.g., Grant 2026 / Good condition'
                )}
                className="la-input mt-1 w-full rounded-lg px-3 py-2 text-sm"
              />
            </div>
          </div>

          {/* Custom / Extra Metadata Editor */}
          <div className="mt-6 rounded-xl border border-[var(--la-border)] bg-[var(--la-surface-subtle)]/60 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Tags className="h-4 w-4 text-[var(--la-library)]" />
                <div>
                  <h3 className="text-xs font-semibold text-[var(--la-ink)]">
                    {tr('Metadata Tambahan (Kustom)', 'Additional Metadata (Custom)')}
                  </h3>
                  <p className="text-[11px] text-[var(--la-ink-muted)]">
                    {tr(
                      'Tambahkan field lain di luar bawaan. Otomatis ikut terekspor ke SLiMS & Excel.',
                      'Add extra fields beyond defaults. Automatically exported to SLiMS & Excel.'
                    )}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleAddMetadataRow('')}
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--la-border)] bg-[var(--la-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--la-ink-secondary)] transition-colors hover:border-[var(--la-border-strong)] hover:text-[var(--la-ink)]"
              >
                <Plus className="h-3.5 w-3.5" />
                {tr('Tambah Field Bebas', 'Add Custom Field')}
              </button>
            </div>

            {/* Quick-add common library metadata chips */}
            <div className="mt-3 flex flex-wrap gap-1.5">
              {SUGGESTED_METADATA_FIELDS.map((item) => {
                const displayKey = isEn ? item.keyEn : item.keyId
                const alreadyAdded = form.customMetadata.some(
                  (m) =>
                    m.key.toLowerCase() === item.keyId.toLowerCase() ||
                    m.key.toLowerCase() === item.keyEn.toLowerCase()
                )
                return (
                  <button
                    key={item.keyId}
                    type="button"
                    disabled={alreadyAdded}
                    onClick={() => handleAddMetadataRow(displayKey)}
                    className="rounded-md border border-[var(--la-border)] bg-[var(--la-surface)] px-2 py-1 text-[11px] font-medium text-[var(--la-ink-secondary)] transition-colors hover:border-[var(--la-library)] hover:text-[var(--la-library)] disabled:cursor-default disabled:opacity-45"
                  >
                    + {displayKey}
                  </button>
                )
              })}
            </div>

            {/* Editable key-value metadata rows */}
            {form.customMetadata.length > 0 && (
              <div className="mt-3 space-y-2 border-t border-[var(--la-border)] pt-3">
                {form.customMetadata.map((item, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={item.key}
                      onChange={(e) => handleUpdateMetadataRow(idx, 'key', e.target.value)}
                      placeholder={tr('Nama metadata (mis. Edisi)', 'Field name (e.g., Edition)')}
                      className="la-input w-40 shrink-0 rounded-lg bg-[var(--la-surface)] px-2.5 py-1.5 text-xs font-medium sm:w-44"
                    />
                    <input
                      type="text"
                      value={item.value}
                      onChange={(e) => handleUpdateMetadataRow(idx, 'value', e.target.value)}
                      placeholder={getValuePlaceholder(item.key)}
                      className="la-input min-w-0 flex-1 rounded-lg bg-[var(--la-surface)] px-2.5 py-1.5 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveMetadataRow(idx)}
                      title={tr('Hapus metadata ini', 'Remove this metadata field')}
                      className="rounded-lg p-1.5 text-[var(--la-ink-muted)] transition-colors hover:bg-[var(--la-danger-soft)] hover:text-[var(--la-danger)]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {errorText && (
            <p className="mt-4 rounded-lg bg-[var(--la-danger-soft)] px-3 py-2 text-xs font-medium text-[var(--la-danger)]">
              {errorText}
            </p>
          )}

          {/* Footer actions */}
          <div className="mt-6 flex items-center justify-end gap-2 border-t border-[var(--la-border)] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[var(--la-border)] bg-[var(--la-surface-subtle)] px-4 py-2 text-xs font-medium text-[var(--la-ink-secondary)] transition-colors hover:border-[var(--la-border-strong)] hover:text-[var(--la-ink)]"
            >
              {tr('Batal', 'Cancel')}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--la-ink)] px-4 py-2 text-xs font-semibold text-[var(--la-surface)] transition-opacity hover:opacity-90 disabled:opacity-60"
            >
              {saving
                ? tr('Menyimpan...', 'Saving...')
                : editingBook
                  ? tr('Simpan Perubahan', 'Save Changes')
                  : tr('Simpan ke Katalog', 'Save to Catalog')}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

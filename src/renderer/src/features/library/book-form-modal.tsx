import { useEffect, useMemo, useState } from 'react'
import { Loader2, Plus, Search, Sparkles, Tags, Trash2, X } from 'lucide-react'
import type {
  BookInput,
  BookRecord,
  CustomMetadataField,
  DdcDictionaryEntry
} from '../../../../shared/types'
import { IconCallNumberStamp } from '../../components/ui/studio-icons'
import { cn } from '../../utils/cn'
import {
  DDC_CATALOG,
  generateCallNumber,
  generateDefaultBarcode,
  SCHOOL_DDC_PRESETS
} from '../../utils/ddc-helper'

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

const SUGGESTED_METADATA_FIELDS: Array<{ key: string; placeholder: string }> = [
  { key: 'Edisi', placeholder: 'Contoh: Cetakan ke-2 / Edisi Revisi' },
  { key: 'Tempat Terbit', placeholder: 'Contoh: Jakarta' },
  { key: 'Bahasa', placeholder: 'Contoh: Indonesia / Inggris' },
  { key: 'Kolasi', placeholder: 'Contoh: xii, 240 hlm.; 21 cm' },
  { key: 'Subjek', placeholder: 'Contoh: Fiksi Indonesia / Matematika' },
  { key: 'Judul Seri', placeholder: 'Contoh: Seri Olimpiade Sains' },
  { key: 'Sumber Perolehan', placeholder: 'Contoh: Dana BOS 2026 / Hibah' },
  { key: 'Lokasi Rak', placeholder: 'Contoh: Rak A2 — Fiksi' }
]

export function BookFormModal({
  open,
  editingBook,
  nextSequence,
  onClose,
  onSaved
}: BookFormModalProps): React.JSX.Element | null {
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
      setLookupStatus({ type: 'error', text: 'Masukkan nomor ISBN terlebih dahulu.' })
      return
    }

    setLookingUp(true)
    setLookupStatus({ type: 'info', text: 'Mencari data buku berdasarkan ISBN...' })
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
    const match = SUGGESTED_METADATA_FIELDS.find(
      (s) => s.key.toLowerCase() === key.trim().toLowerCase()
    )
    return match ? match.placeholder : 'Isi nilai metadata...'
  }

  const handleSubmit = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    if (!form.title.trim()) {
      setErrorText('Judul buku wajib diisi.')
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
              {editingBook ? 'Edit Data Buku' : 'Tambah Buku ke Katalog'}
            </h2>
            <p className="text-xs text-[var(--la-ink-muted)]">
              Cari cepat via ISBN (online), isi manual (offline), dan tambahkan metadata kustom jika
              dibutuhkan.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog"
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
              ISBN (10 / 13 digit) — Tarik Metadata Otomatis
            </label>
            <div className="mt-2 flex gap-2">
              <input
                type="text"
                value={form.isbn}
                onChange={(e) => setForm((prev) => ({ ...prev, isbn: e.target.value }))}
                placeholder="Contoh: 9786022916628"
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
                Cari ISBN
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
                Judul Buku <span className="text-[var(--la-danger)]">*</span>
              </label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
                placeholder="Masukkan judul lengkap buku"
                className="la-input mt-1 w-full rounded-lg px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--la-ink-secondary)]">
                Pengarang
              </label>
              <input
                type="text"
                value={form.author}
                onChange={(e) => setForm((prev) => ({ ...prev, author: e.target.value }))}
                placeholder="Contoh: Andrea Hirata"
                className="la-input mt-1 w-full rounded-lg px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--la-ink-secondary)]">
                Penerbit
              </label>
              <input
                type="text"
                value={form.publisher}
                onChange={(e) => setForm((prev) => ({ ...prev, publisher: e.target.value }))}
                placeholder="Contoh: Bentang Pustaka"
                className="la-input mt-1 w-full rounded-lg px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--la-ink-secondary)]">
                Tahun Terbit
              </label>
              <input
                type="text"
                value={form.publishYear}
                onChange={(e) => setForm((prev) => ({ ...prev, publishYear: e.target.value }))}
                placeholder="Contoh: 2024"
                className="la-input mt-1 w-full rounded-lg px-3 py-2 text-sm tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--la-ink-secondary)]">
                Jumlah Eksemplar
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
                <span>Klasifikasi DDC</span>
                <span className="inline-flex items-center gap-0.5 text-[10px] font-normal text-[var(--la-library)]">
                  <Sparkles className="h-2.5 w-2.5" />
                  Autocomplete
                </span>
              </label>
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
                  placeholder="Ketik 813 / topik..."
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
                  <option value="">Pilih cepat kelas DDC...</option>
                  {customDdc.length > 0 && (
                    <optgroup label="Kamus DDC Instansi (Kustom)">
                      {customDdc.map((item) => (
                        <option key={`custom-${item.id}`} value={item.code}>
                          {item.code} — {item.label}
                        </option>
                      ))}
                    </optgroup>
                  )}
                  <optgroup label="Preset DDC Populer">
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
                          {item.isCustom ? 'Kustom' : 'Bawaan'}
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
                Nomor Panggil (Call Number)
              </label>
              <div className="mt-1 flex gap-1.5">
                <input
                  type="text"
                  value={form.callNumber}
                  onChange={(e) => setForm((prev) => ({ ...prev, callNumber: e.target.value }))}
                  placeholder="Contoh: 813 HIR l"
                  className="la-input min-w-0 flex-1 rounded-lg px-3 py-2 font-mono text-sm"
                />
                <button
                  type="button"
                  onClick={handleAutoCallNumber}
                  title="Susun Nomor Panggil otomatis dari DDC, Pengarang & Judul"
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[var(--la-border)] bg-[var(--la-surface-subtle)] px-2.5 py-2 text-xs font-medium text-[var(--la-ink-secondary)] transition-colors hover:border-[var(--la-border-strong)] hover:text-[var(--la-ink)]"
                >
                  <IconCallNumberStamp className="h-3.5 w-3.5 text-[var(--la-library)]" />
                  Auto
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--la-ink-secondary)]">
                Kode Eksemplar / Barcode
              </label>
              <input
                type="text"
                value={form.barcode}
                onChange={(e) => setForm((prev) => ({ ...prev, barcode: e.target.value }))}
                placeholder="Contoh: B00001"
                className="la-input mt-1 w-full rounded-lg px-3 py-2 font-mono text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--la-ink-secondary)]">
                Catatan (opsional)
              </label>
              <input
                type="text"
                value={form.notes}
                onChange={(e) => setForm((prev) => ({ ...prev, notes: e.target.value }))}
                placeholder="Contoh: Bantuan BOS 2026 / Kondisi baik"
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
                    Metadata Tambahan (Kustom)
                  </h3>
                  <p className="text-[11px] text-[var(--la-ink-muted)]">
                    Tambahkan field lain di luar bawaan. Otomatis ikut terekspor ke SLiMS & Excel.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleAddMetadataRow('')}
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--la-border)] bg-[var(--la-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--la-ink-secondary)] transition-colors hover:border-[var(--la-border-strong)] hover:text-[var(--la-ink)]"
              >
                <Plus className="h-3.5 w-3.5" />
                Tambah Field Bebas
              </button>
            </div>

            {/* Quick-add common library metadata chips */}
            <div className="mt-3 flex flex-wrap gap-1.5">
              {SUGGESTED_METADATA_FIELDS.map((item) => {
                const alreadyAdded = form.customMetadata.some(
                  (m) => m.key.toLowerCase() === item.key.toLowerCase()
                )
                return (
                  <button
                    key={item.key}
                    type="button"
                    disabled={alreadyAdded}
                    onClick={() => handleAddMetadataRow(item.key)}
                    className="rounded-md border border-[var(--la-border)] bg-[var(--la-surface)] px-2 py-1 text-[11px] font-medium text-[var(--la-ink-secondary)] transition-colors hover:border-[var(--la-library)] hover:text-[var(--la-library)] disabled:cursor-default disabled:opacity-45"
                  >
                    + {item.key}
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
                      placeholder="Nama metadata (mis. Edisi)"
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
                      title="Hapus metadata ini"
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
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--la-ink)] px-4 py-2 text-xs font-semibold text-[var(--la-surface)] transition-opacity hover:opacity-90 disabled:opacity-60"
            >
              {saving ? 'Menyimpan...' : editingBook ? 'Simpan Perubahan' : 'Simpan ke Katalog'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

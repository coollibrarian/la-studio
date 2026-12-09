import { useEffect, useMemo, useState } from 'react'
import {
  BookmarkCheck,
  CalendarClock,
  ExternalLink,
  Loader2,
  Paperclip,
  Plus,
  ScanText,
  Trash2,
  X
} from 'lucide-react'
import type {
  ArchiveAttachment,
  ArchiveDevelopmentLevel,
  ArchiveFinalAction,
  ArchiveInput,
  ArchiveRecord,
  JraDictionaryEntry,
  OcrLanguage,
  PendingOcrArchiveDraft
} from '../../../../shared/types'
import { cn } from '../../utils/cn'
import { useLang } from '../../utils/i18n'
import { calculateJra, OFFICE_JRA_PRESETS } from '../../utils/jra-calculator'
import { suggestJraSchedules } from '../../utils/smart-assist'
import {
  formatDevelopmentLevel,
  formatFinalAction,
  formatJraBadge
} from './archive-report-template'

interface ArchiveFormModalProps {
  open: boolean
  editingArchive: ArchiveRecord | null
  initialDraft?: PendingOcrArchiveDraft | null
  nextSequence: number
  onClose: () => void
  onSaved: (message: string) => Promise<void>
}

const DEVELOPMENT_LEVELS: ArchiveDevelopmentLevel[] = [
  'Asli',
  'Copy',
  'Salinan',
  'Tembusan',
  'Asli & Copy'
]

const FINAL_ACTIONS: ArchiveFinalAction[] = ['Musnah', 'Permanen', 'Dinilai Kembali']

const EN_PRESET_NAMES: Record<string, string> = {
  KU: 'KU — Finance (Vouchers, Receipts, Cash Reports)',
  KP: 'KP — Personnel / HR (Decrees, Leave, Attendance)',
  HK: 'HK — Legal & Policy (Executive Decrees, MoU)',
  TU: 'TU — General Administration & Routine Correspondence',
  PL: 'PL — Equipment, Inventory & Assets',
  PR: 'PR — Planning & Work Programs',
  OT: 'OT — Organization & Governance',
  UM: 'UM — General Affairs & Facilities'
}

function createInitialForm(sequence: number): ArchiveInput {
  const year = new Date().getFullYear()
  return {
    archiveCode: `ARS-${year}-${String(sequence).padStart(3, '0')}`,
    classificationCode: 'TU',
    description: '',
    year,
    itemCount: 1,
    developmentLevel: 'Asli',
    boxNumber: 'B-01',
    folderNumber: String(sequence).padStart(2, '0'),
    rackLocation: 'R-01',
    retentionActive: 1,
    retentionInactive: 2,
    finalAction: 'Musnah',
    notes: ''
  }
}

export function ArchiveFormModal({
  open,
  editingArchive,
  initialDraft,
  nextSequence,
  onClose,
  onSaved
}: ArchiveFormModalProps): React.JSX.Element | null {
  const { lang, isEn, tr } = useLang()
  const [form, setForm] = useState<ArchiveInput>(() => createInitialForm(nextSequence))
  const [customJra, setCustomJra] = useState<JraDictionaryEntry[]>([])
  const [showJraSuggestions, setShowJraSuggestions] = useState(false)
  const [existingAttachments, setExistingAttachments] = useState<ArchiveAttachment[]>([])
  const [pendingFiles, setPendingFiles] = useState<
    Array<{ filePath: string; fileName: string; sizeBytes: number }>
  >([])
  const [ocrScanning, setOcrScanning] = useState(false)
  const [ocrProgressText, setOcrProgressText] = useState('')
  const [ocrLang, setOcrLang] = useState<OcrLanguage>('ind')
  const [saving, setSaving] = useState(false)
  const [errorText, setErrorText] = useState('')

  useEffect(() => {
    if (!open) return
    setErrorText('')
    setShowJraSuggestions(false)
    setPendingFiles([])
    setOcrScanning(false)
    setOcrProgressText('')

    void window.laStudio.dictionary.listJra().then((res) => {
      if (res.success && res.data) {
        setCustomJra(res.data)
      }
    })

    if (editingArchive) {
      void window.laStudio.archives.listAttachments(editingArchive.id).then((res) => {
        if (res.success && res.data) setExistingAttachments(res.data)
        else setExistingAttachments([])
      })
      setForm({
        archiveCode: editingArchive.archiveCode,
        classificationCode: editingArchive.classificationCode,
        description: editingArchive.description,
        year: editingArchive.year,
        itemCount: editingArchive.itemCount,
        developmentLevel: editingArchive.developmentLevel,
        boxNumber: editingArchive.boxNumber,
        folderNumber: editingArchive.folderNumber,
        rackLocation: editingArchive.rackLocation,
        retentionActive: editingArchive.retentionActive,
        retentionInactive: editingArchive.retentionInactive,
        finalAction: editingArchive.finalAction,
        notes: editingArchive.notes
      })
    } else if (initialDraft) {
      setExistingAttachments([])
      const base = createInitialForm(nextSequence)
      setForm({
        ...base,
        archiveCode: initialDraft.archiveCode || base.archiveCode,
        description: initialDraft.description || '',
        year: initialDraft.year || base.year,
        notes: initialDraft.notes || ''
      })
      if (initialDraft.attachment) {
        setPendingFiles([initialDraft.attachment])
      }
    } else {
      setExistingAttachments([])
      setForm(createInitialForm(nextSequence))
    }
  }, [open, editingArchive, initialDraft, nextSequence])

  const mergedJraList = useMemo(() => {
    const customCodes = new Set(customJra.map((c) => c.classificationCode.toUpperCase()))
    const combined: Array<{
      code: string
      name: string
      retentionActive: number
      retentionInactive: number
      finalAction: ArchiveFinalAction
      examples: string
      isCustom: boolean
    }> = [
      ...customJra.map((item) => ({
        code: item.classificationCode,
        name: item.seriesName,
        retentionActive: item.retentionActive,
        retentionInactive: item.retentionInactive,
        finalAction: item.finalAction,
        examples: item.notes,
        isCustom: true
      })),
      ...OFFICE_JRA_PRESETS.filter((p) => !customCodes.has(p.code.toUpperCase())).map((p) => ({
        code: p.code,
        name: isEn ? (EN_PRESET_NAMES[p.code] ?? p.name) : p.name,
        retentionActive: p.retentionActive,
        retentionInactive: p.retentionInactive,
        finalAction: p.finalAction,
        examples: p.examples,
        isCustom: false
      }))
    ]
    return combined
  }, [customJra, isEn])

  const jraSuggestions = useMemo(() => {
    const q = form.classificationCode.trim().toLowerCase()
    if (!q) return mergedJraList.slice(0, 8)
    return mergedJraList
      .filter(
        (item) =>
          item.code.toLowerCase().includes(q) ||
          item.name.toLowerCase().includes(q) ||
          item.examples.toLowerCase().includes(q)
      )
      .slice(0, 8)
  }, [mergedJraList, form.classificationCode])

  const liveJra = useMemo(
    () =>
      calculateJra(form.year, form.retentionActive, form.retentionInactive, form.finalAction),
    [form.year, form.retentionActive, form.retentionInactive, form.finalAction]
  )

  if (!open) return null

  const applyPreset = (code: string): void => {
    const found = mergedJraList.find((p) => p.code === code)
    if (!found) return
    setForm((prev) => ({
      ...prev,
      classificationCode: found.code,
      retentionActive: found.retentionActive,
      retentionInactive: found.retentionInactive,
      finalAction: found.finalAction
    }))
    setShowJraSuggestions(false)
  }

  const handleSubmit = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    if (!form.description.trim()) {
      setErrorText(
        tr('Uraian informasi arsip wajib diisi.', 'Record description is required.')
      )
      return
    }

    setSaving(true)
    setErrorText('')

    const res = editingArchive
      ? await window.laStudio.archives.update(editingArchive.id, form)
      : await window.laStudio.archives.create(form)

    if (res.success && res.data && pendingFiles.length > 0) {
      await window.laStudio.archives.addAttachments(res.data.id, pendingFiles)
    }

    setSaving(false)

    if (res.success) {
      await onSaved(res.message)
      onClose()
    } else {
      setErrorText(res.message)
    }
  }

  const handlePickAttachments = async (): Promise<void> => {
    const res = await window.laStudio.archives.pickAttachmentFiles()
    if (res.success && res.data) {
      setPendingFiles((prev) => {
        const seen = new Set([
          ...existingAttachments.map((a) => a.filePath.toLowerCase()),
          ...prev.map((p) => p.filePath.toLowerCase())
        ])
        const unique = res.data!.filter((f) => !seen.has(f.filePath.toLowerCase()))
        return [...prev, ...unique]
      })
    }
  }

  const handleDeleteExistingAttachment = async (attachmentId: number): Promise<void> => {
    const res = await window.laStudio.archives.deleteAttachment(attachmentId)
    if (res.success) {
      setExistingAttachments((prev) => prev.filter((a) => a.id !== attachmentId))
    }
  }

  const smartJraRecommendations = useMemo(
    () => suggestJraSchedules(form.description, customJra, 3),
    [form.description, customJra]
  )

  const handleScanOcrAutoFill = async (): Promise<void> => {
    const picked = await window.laStudio.ocr.pickImage()
    if (!picked.success || !picked.data) {
      if (!picked.message.includes('dibatalkan')) setErrorText(picked.message)
      return
    }
    setErrorText('')
    setOcrScanning(true)
    setOcrProgressText(tr('Menyiapkan mesin OCR...', 'Starting OCR engine...'))

    const unsub = window.laStudio.ocr.onProgress((p) => {
      setOcrProgressText(`${p.status} (${p.progress}%)`)
    })

    const res = await window.laStudio.ocr.recognize(picked.data.filePath, ocrLang)
    unsub()
    setOcrScanning(false)
    setOcrProgressText('')

    if (res.success && res.data) {
      const { extractedFields, filePath, fileName, sizeBytes, text } = res.data
      setForm((prev) => ({
        ...prev,
        archiveCode: extractedFields.documentNumber || prev.archiveCode,
        year: extractedFields.year || prev.year,
        description: extractedFields.subject || prev.description,
        notes: prev.notes || text.slice(0, 300)
      }))
      setPendingFiles((prev) => {
        if (prev.some((f) => f.filePath.toLowerCase() === filePath.toLowerCase())) return prev
        return [...prev, { filePath, fileName, sizeBytes }]
      })
    } else {
      setErrorText(res.message)
    }
  }

  const handleOpenFile = async (filePath: string): Promise<void> => {
    const res = await window.laStudio.archives.openAttachment(filePath)
    if (!res.success) {
      setErrorText(res.message)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-slate-900">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              {editingArchive
                ? tr('Edit Berkas Arsip', 'Edit Archive Record')
                : tr('Tambah Berkas Arsip', 'Add Archive Record')}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {tr(
                'Gunakan preset JRA umum instansi agar masa retensi langsung terhitung otomatis.',
                'Use institutional Records Retention Schedule (JRA) presets to calculate retention automatically.'
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={(e) => void handleSubmit(e)} className="overflow-y-auto px-6 py-5">
          {/* OCR Offline Auto-Fill Bar */}
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-indigo-200/80 bg-indigo-50/60 px-3.5 py-2.5 dark:border-indigo-900/60 dark:bg-indigo-950/30">
            <div className="flex items-center gap-2 text-xs text-indigo-900 dark:text-indigo-200">
              <ScanText className="h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" />
              <span>
                <strong>{tr('OCR Auto-Fill:', 'OCR Auto-Fill:')}</strong>{' '}
                {ocrScanning
                  ? ocrProgressText
                  : tr(
                      'Pindai gambar surat/SK (JPG/PNG) untuk isi otomatis uraian, nomor & tahun.',
                      'Scan a document image (JPG/PNG) to auto-fill description, number & year.'
                    )}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <select
                value={ocrLang}
                disabled={ocrScanning}
                onChange={(e) => setOcrLang(e.target.value as OcrLanguage)}
                className="rounded-md border border-indigo-200 bg-white px-2 py-1 text-[11px] font-medium text-indigo-900 dark:border-indigo-800 dark:bg-slate-900 dark:text-indigo-200"
              >
                <option value="ind">ID</option>
                <option value="eng">EN</option>
                <option value="ind+eng">ID+EN</option>
              </select>
              <button
                type="button"
                disabled={ocrScanning}
                onClick={() => void handleScanOcrAutoFill()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
              >
                {ocrScanning ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <ScanText className="h-3.5 w-3.5" />
                )}
                {ocrScanning
                  ? tr('Memindai...', 'Scanning...')
                  : tr('Scan Gambar', 'Scan Image')}
              </button>
            </div>
          </div>

          {/* Quick JRA preset bar */}
          <div className="rounded-xl border border-emerald-100 bg-emerald-50/50 p-3.5 dark:border-emerald-900/50 dark:bg-emerald-950/30">
            <label className="block text-xs font-semibold text-emerald-900 dark:text-emerald-200">
              {tr(
                'Pilih Cepat Kategori & JRA Umum Instansi (Opsional)',
                'Quick Select Category & Retention Preset (Optional)'
              )}
            </label>
            <select
              value=""
              onChange={(e) => applyPreset(e.target.value)}
              className="mt-2 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              <option value="">
                {tr(
                  '-- Pilih kategori untuk mengisi kode & retensi otomatis --',
                  '-- Select a category to auto-fill code & retention --'
                )}
              </option>
              {customJra.length > 0 && (
                <optgroup
                  label={tr(
                    'Kamus JRA Instansi (Kustom)',
                    'Custom Institutional JRA Dictionary'
                  )}
                >
                  {customJra.map((item) => (
                    <option key={`custom-${item.id}`} value={item.classificationCode}>
                      {item.classificationCode} — {item.seriesName} ({item.retentionActive}{' '}
                      {tr('th Aktif', 'yr Active')} + {item.retentionInactive}{' '}
                      {tr('th Inaktif', 'yr Inactive')} →{' '}
                      {formatFinalAction(item.finalAction, lang)})
                    </option>
                  ))}
                </optgroup>
              )}
              <optgroup label={tr('Preset JRA Bawaan', 'Built-in JRA Presets')}>
                {OFFICE_JRA_PRESETS.map((preset) => (
                  <option key={preset.code} value={preset.code}>
                    {isEn ? (EN_PRESET_NAMES[preset.code] ?? preset.name) : preset.name} (
                    {preset.retentionActive} {tr('th Aktif', 'yr Active')} +{' '}
                    {preset.retentionInactive} {tr('th Inaktif', 'yr Inactive')} →{' '}
                    {formatFinalAction(preset.finalAction, lang)})
                  </option>
                ))}
              </optgroup>
            </select>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                {tr('Nomor Berkas', 'File Number')}
              </label>
              <input
                type="text"
                value={form.archiveCode}
                onChange={(e) => setForm((p) => ({ ...p, archiveCode: e.target.value }))}
                placeholder="ARS-2026-001"
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div className="relative">
              <label className="flex items-center justify-between text-xs font-medium text-slate-700 dark:text-slate-300">
                <span>{tr('Kode Klasifikasi', 'Classification Code')}</span>
                <span className="inline-flex items-center gap-0.5 text-[10px] font-normal text-emerald-600 dark:text-emerald-400">
                  <BookmarkCheck className="h-2.5 w-2.5" />
                  Auto JRA
                </span>
              </label>
              <input
                type="text"
                value={form.classificationCode}
                onFocus={() => setShowJraSuggestions(true)}
                onBlur={() => window.setTimeout(() => setShowJraSuggestions(false), 160)}
                onChange={(e) => {
                  setForm((p) => ({ ...p, classificationCode: e.target.value }))
                  setShowJraSuggestions(true)
                }}
                placeholder={tr(
                  'Ketik kode/kata kunci: KU.01 / Anggaran',
                  'Type code/keyword: KU.01 / Budget'
                )}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              {showJraSuggestions && jraSuggestions.length > 0 && (
                <div className="absolute top-full left-0 z-30 mt-1 max-h-52 w-72 overflow-y-auto rounded-xl border border-slate-200 bg-white py-1 shadow-xl dark:border-slate-700 dark:bg-slate-900">
                  {jraSuggestions.map((item) => (
                    <button
                      key={`${item.isCustom ? 'c' : 'b'}-${item.code}`}
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault()
                        applyPreset(item.code)
                      }}
                      className="flex w-full flex-col gap-0.5 px-3 py-2 text-left text-xs transition-colors hover:bg-emerald-50 dark:hover:bg-emerald-950/50"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono font-bold text-slate-900 dark:text-white">
                          {item.code}
                        </span>
                        <span
                          className={cn(
                            'rounded px-1.5 py-0.5 text-[9px] font-semibold uppercase',
                            item.isCustom
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                              : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                          )}
                        >
                          {item.isCustom ? tr('Kustom', 'Custom') : tr('Bawaan', 'Built-in')}
                        </span>
                      </div>
                      <span className="truncate text-[11px] text-slate-700 dark:text-slate-300">
                        {item.name}
                      </span>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400">
                        {tr('Aktif', 'Active')} {item.retentionActive} {tr('th', 'yr')} +{' '}
                        {tr('Inaktif', 'Inactive')} {item.retentionInactive} {tr('th', 'yr')} →{' '}
                        {formatFinalAction(item.finalAction, lang)}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                {tr('Kurun Waktu (Tahun)', 'Year')} <span className="text-rose-500">*</span>
              </label>
              <input
                type="number"
                min={1950}
                max={2100}
                required
                value={form.year}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    year: Number(e.target.value) || new Date().getFullYear()
                  }))
                }
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div className="sm:col-span-3">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                {tr('Uraian Informasi Arsip', 'Record Description')}{' '}
                <span className="text-rose-500">*</span>
              </label>
              <textarea
                rows={2}
                required
                value={form.description}
                onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                placeholder={tr(
                  'Contoh: Berkas SPJ Kegiatan Rapat Kerja Tahunan Semester I',
                  'Example: Annual Work Meeting Financial Report Semester I'
                )}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              {smartJraRecommendations.length > 0 && (
                <div className="mt-2 flex flex-wrap items-center gap-1.5 rounded-lg border border-emerald-200/80 bg-emerald-50/70 px-2.5 py-1.5 dark:border-emerald-900/60 dark:bg-emerald-950/30">
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-800 dark:text-emerald-300">
                    <BookmarkCheck className="h-3 w-3" />
                    {tr('Smart JRA Assist:', 'Smart JRA Assist:')}
                  </span>
                  {smartJraRecommendations.map((sug) => (
                    <button
                      key={sug.classificationCode}
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          classificationCode: sug.classificationCode,
                          retentionActive: sug.retentionActive,
                          retentionInactive: sug.retentionInactive,
                          finalAction: sug.finalAction
                        }))
                      }
                      className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-white px-2 py-0.5 text-[10px] font-medium text-emerald-900 transition-colors hover:border-emerald-400 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-slate-900 dark:text-emerald-200 dark:hover:bg-emerald-900/60"
                    >
                      <span className="font-mono font-bold">{sug.classificationCode}</span>
                      <span className="text-[9px] text-emerald-700 dark:text-emerald-400">
                        ({sug.retentionActive}+{sug.retentionInactive}{' '}
                        {tr('th', 'yr')} · {formatFinalAction(sug.finalAction, lang)})
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                {tr('Jumlah (Berkas/Item)', 'Quantity (Files/Items)')}
              </label>
              <input
                type="number"
                min={1}
                value={form.itemCount}
                onChange={(e) =>
                  setForm((p) => ({ ...p, itemCount: Math.max(1, Number(e.target.value) || 1) }))
                }
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                {tr('Tingkat Perkembangan', 'Document Form / Originality')}
              </label>
              <select
                value={form.developmentLevel}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    developmentLevel: e.target.value as ArchiveDevelopmentLevel
                  }))
                }
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                {DEVELOPMENT_LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {formatDevelopmentLevel(lvl, lang)}
                  </option>
                ))}
              </select>
            </div>

            {/* Physical location */}
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                {tr('Lokasi Rak / Lemari', 'Rack Location')}
              </label>
              <input
                type="text"
                value={form.rackLocation}
                onChange={(e) => setForm((p) => ({ ...p, rackLocation: e.target.value }))}
                placeholder={tr('Contoh: R-01', 'Example: R-01')}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                {tr('Nomor Boks', 'Box Number')}
              </label>
              <input
                type="text"
                value={form.boxNumber}
                onChange={(e) => setForm((p) => ({ ...p, boxNumber: e.target.value }))}
                placeholder={tr('Contoh: B-01', 'Example: B-01')}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                {tr('Nomor Map / Folder', 'Folder Number')}
              </label>
              <input
                type="text"
                value={form.folderNumber}
                onChange={(e) => setForm((p) => ({ ...p, folderNumber: e.target.value }))}
                placeholder={tr('Contoh: 01', 'Example: 01')}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            {/* JRA Retention inputs */}
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                {tr('Retensi Aktif (Tahun)', 'Active Retention (Years)')}
              </label>
              <input
                type="number"
                min={0}
                max={50}
                value={form.retentionActive}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    retentionActive: Math.max(0, Number(e.target.value) || 0)
                  }))
                }
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                {tr('Retensi Inaktif (Tahun)', 'Inactive Retention (Years)')}
              </label>
              <input
                type="number"
                min={0}
                max={50}
                value={form.retentionInactive}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    retentionInactive: Math.max(0, Number(e.target.value) || 0)
                  }))
                }
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                {tr('Nasib Akhir (JRA)', 'Final Action (JRA)')}
              </label>
              <select
                value={form.finalAction}
                onChange={(e) =>
                  setForm((p) => ({ ...p, finalAction: e.target.value as ArchiveFinalAction }))
                }
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                {FINAL_ACTIONS.map((action) => (
                  <option key={action} value={action}>
                    {formatFinalAction(action, lang)}
                  </option>
                ))}
              </select>
            </div>

            {/* Live JRA Preview Banner */}
            <div className="sm:col-span-3">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs dark:border-slate-700 dark:bg-slate-950/60">
                <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                  <CalendarClock className="h-4 w-4 text-emerald-500" />
                  <span>
                    {tr('Simulasi JRA: Aktif s.d.', 'JRA Simulation: Active until')}{' '}
                    <strong>{liveJra.activeUntilYear}</strong> •{' '}
                    {tr('Inaktif s.d.', 'Inactive until')}{' '}
                    <strong>{liveJra.inactiveUntilYear}</strong>
                  </span>
                </div>
                <span
                  className={cn(
                    'rounded-full px-2.5 py-0.5 text-[11px] font-semibold',
                    liveJra.status === 'aktif' &&
                      'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300',
                    liveJra.status === 'inaktif' &&
                      'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300',
                    liveJra.status === 'tindak-lanjut' &&
                      (form.finalAction === 'Permanen'
                        ? 'bg-sky-100 text-sky-800 dark:bg-sky-950/70 dark:text-sky-300'
                        : 'bg-rose-100 text-rose-800 dark:bg-rose-950/70 dark:text-rose-300')
                  )}
                >
                  {formatJraBadge(liveJra, form.finalAction, lang)}
                </span>
              </div>
            </div>

            <div className="sm:col-span-3">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                {tr('Keterangan Tambahan (opsional)', 'Additional Notes (optional)')}
              </label>
              <input
                type="text"
                value={form.notes}
                onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
                placeholder={tr(
                  'Contoh: Kondisi kertas baik, tersimpan dalam map ordner biru',
                  'Example: Paper in good condition, stored in blue binder'
                )}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            {/* Digital Attachments Section */}
            <div className="sm:col-span-3">
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/40">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Paperclip className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                    <div>
                      <div className="text-xs font-semibold text-slate-900 dark:text-white">
                        {tr(
                          'Lampiran File Digital (PDF / Hasil Scan)',
                          'Digital Attachments (PDF / Scanned Files)'
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {tr(
                          'Menyimpan tautan path lokal (database tetap ringan). Klik file untuk membuka langsung.',
                          'Stores local file path links (keeps database lightweight). Click a file to open it directly.'
                        )}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handlePickAttachments()}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:border-emerald-500 hover:text-emerald-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    {tr('Pilih File Lokal', 'Attach Local Files')}
                  </button>
                </div>

                {(existingAttachments.length > 0 || pendingFiles.length > 0) && (
                  <div className="mt-3 space-y-1.5">
                    {existingAttachments.map((att) => (
                      <div
                        key={att.id}
                        className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                      >
                        <button
                          type="button"
                          onClick={() => void handleOpenFile(att.filePath)}
                          className="flex min-w-0 flex-1 items-center gap-1.5 text-left font-medium text-emerald-700 hover:underline dark:text-emerald-400"
                        >
                          <ExternalLink className="h-3 w-3 shrink-0" />
                          <span className="truncate">{att.fileName}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteExistingAttachment(att.id)}
                          title={tr('Lepas tautan file', 'Remove file link')}
                          className="rounded p-1 text-slate-400 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                    {pendingFiles.map((file) => (
                      <div
                        key={file.filePath}
                        className="flex items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50/50 px-2.5 py-1.5 text-xs dark:border-emerald-900 dark:bg-emerald-950/30"
                      >
                        <span className="truncate font-medium text-slate-800 dark:text-slate-200">
                          {file.fileName}{' '}
                          <span className="text-[10px] text-emerald-600 dark:text-emerald-400">
                            {tr('(baru)', '(new)')}
                          </span>
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setPendingFiles((prev) =>
                              prev.filter((p) => p.filePath !== file.filePath)
                            )
                          }
                          className="rounded p-1 text-slate-400 hover:text-rose-600"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {errorText && (
            <p className="mt-4 rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
              {errorText}
            </p>
          )}

          {/* Footer */}
          <div className="mt-6 flex items-center justify-end gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {tr('Batal', 'Cancel')}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-60"
            >
              {saving
                ? tr('Menyimpan...', 'Saving...')
                : editingArchive
                  ? tr('Simpan Perubahan', 'Save Changes')
                  : tr('Simpan Berkas', 'Save Record')}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

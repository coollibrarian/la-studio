import { useEffect, useMemo, useState } from 'react'
import { CalendarClock, X } from 'lucide-react'
import type {
  ArchiveDevelopmentLevel,
  ArchiveFinalAction,
  ArchiveInput,
  ArchiveRecord
} from '../../../../shared/types'
import { cn } from '../../utils/cn'
import { calculateJra, OFFICE_JRA_PRESETS } from '../../utils/jra-calculator'

interface ArchiveFormModalProps {
  open: boolean
  editingArchive: ArchiveRecord | null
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
  nextSequence,
  onClose,
  onSaved
}: ArchiveFormModalProps): React.JSX.Element | null {
  const [form, setForm] = useState<ArchiveInput>(() => createInitialForm(nextSequence))
  const [saving, setSaving] = useState(false)
  const [errorText, setErrorText] = useState('')

  useEffect(() => {
    if (!open) return
    setErrorText('')

    if (editingArchive) {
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
    } else {
      setForm(createInitialForm(nextSequence))
    }
  }, [open, editingArchive, nextSequence])

  const liveJra = useMemo(
    () =>
      calculateJra(form.year, form.retentionActive, form.retentionInactive, form.finalAction),
    [form.year, form.retentionActive, form.retentionInactive, form.finalAction]
  )

  if (!open) return null

  const applyPreset = (code: string): void => {
    const found = OFFICE_JRA_PRESETS.find((p) => p.code === code)
    if (!found) return
    setForm((prev) => ({
      ...prev,
      classificationCode: found.code,
      retentionActive: found.retentionActive,
      retentionInactive: found.retentionInactive,
      finalAction: found.finalAction
    }))
  }

  const handleSubmit = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    if (!form.description.trim()) {
      setErrorText('Uraian informasi arsip wajib diisi.')
      return
    }

    setSaving(true)
    setErrorText('')

    const res = editingArchive
      ? await window.laStudio.archives.update(editingArchive.id, form)
      : await window.laStudio.archives.create(form)

    setSaving(false)

    if (res.success) {
      await onSaved(res.message)
      onClose()
    } else {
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
              {editingArchive ? 'Edit Berkas Arsip' : 'Tambah Berkas Arsip'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Gunakan preset JRA umum instansi agar masa retensi langsung terhitung otomatis.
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
          {/* Quick JRA preset bar */}
          <div className="rounded-xl border border-emerald-100 bg-emerald-50/50 p-3.5 dark:border-emerald-900/50 dark:bg-emerald-950/30">
            <label className="block text-xs font-semibold text-emerald-900 dark:text-emerald-200">
              Pilih Cepat Kategori & JRA Umum Instansi (Opsional)
            </label>
            <select
              value=""
              onChange={(e) => applyPreset(e.target.value)}
              className="mt-2 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              <option value="">-- Pilih kategori untuk mengisi kode & retensi otomatis --</option>
              {OFFICE_JRA_PRESETS.map((preset) => (
                <option key={preset.code} value={preset.code}>
                  {preset.name} ({preset.retentionActive} th Aktif + {preset.retentionInactive} th
                  Inaktif → {preset.finalAction})
                </option>
              ))}
            </select>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Nomor Berkas
              </label>
              <input
                type="text"
                value={form.archiveCode}
                onChange={(e) => setForm((p) => ({ ...p, archiveCode: e.target.value }))}
                placeholder="ARS-2026-001"
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Kode Klasifikasi
              </label>
              <input
                type="text"
                value={form.classificationCode}
                onChange={(e) => setForm((p) => ({ ...p, classificationCode: e.target.value }))}
                placeholder="Contoh: KU.01 / KP / TU"
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Kurun Waktu (Tahun) <span className="text-rose-500">*</span>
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
                Uraian Informasi Arsip <span className="text-rose-500">*</span>
              </label>
              <textarea
                rows={2}
                required
                value={form.description}
                onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                placeholder="Contoh: Berkas SPJ Kegiatan Rapat Kerja Tahunan Semester I"
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Jumlah (Berkas/Item)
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
                Tingkat Perkembangan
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
                    {lvl}
                  </option>
                ))}
              </select>
            </div>

            {/* Physical location */}
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Lokasi Rak / Lemari
              </label>
              <input
                type="text"
                value={form.rackLocation}
                onChange={(e) => setForm((p) => ({ ...p, rackLocation: e.target.value }))}
                placeholder="Contoh: R-01"
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Nomor Boks
              </label>
              <input
                type="text"
                value={form.boxNumber}
                onChange={(e) => setForm((p) => ({ ...p, boxNumber: e.target.value }))}
                placeholder="Contoh: B-01"
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Nomor Map / Folder
              </label>
              <input
                type="text"
                value={form.folderNumber}
                onChange={(e) => setForm((p) => ({ ...p, folderNumber: e.target.value }))}
                placeholder="Contoh: 01"
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            {/* JRA Retention inputs */}
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Retensi Aktif (Tahun)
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
                Retensi Inaktif (Tahun)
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
                Nasib Akhir (JRA)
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
                    {action}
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
                    Simulasi JRA: Aktif s.d. <strong>{liveJra.activeUntilYear}</strong> • Inaktif
                    s.d. <strong>{liveJra.inactiveUntilYear}</strong>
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
                  {liveJra.badgeLabel}
                </span>
              </div>
            </div>

            <div className="sm:col-span-3">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Keterangan Tambahan (opsional)
              </label>
              <input
                type="text"
                value={form.notes}
                onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
                placeholder="Contoh: Kondisi kertas baik, tersimpan dalam map ordner biru"
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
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
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-60"
            >
              {saving ? 'Menyimpan...' : editingArchive ? 'Simpan Perubahan' : 'Simpan Berkas'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

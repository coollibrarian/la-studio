import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  BookMarked,
  CheckCircle2,
  Download,
  FolderArchive,
  Plus,
  Search,
  Trash2,
  Upload
} from 'lucide-react'
import type {
  ArchiveFinalAction,
  DdcDictionaryEntry,
  JraDictionaryEntry
} from '../../../../shared/types'
import { cn } from '../../utils/cn'
import { useLang } from '../../utils/i18n'

type DictTab = 'jra' | 'ddc'

const FINAL_ACTIONS: ArchiveFinalAction[] = ['Musnah', 'Permanen', 'Dinilai Kembali']

export function DictionaryManagerCard(): React.JSX.Element {
  const { tr } = useLang()
  const [tab, setTab] = useState<DictTab>('jra')
  const [ddcItems, setDdcItems] = useState<DdcDictionaryEntry[]>([])
  const [jraItems, setJraItems] = useState<JraDictionaryEntry[]>([])
  const [search, setSearch] = useState('')
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  // Manual JRA form
  const [jraCode, setJraCode] = useState('')
  const [jraSeries, setJraSeries] = useState('')
  const [jraActive, setJraActive] = useState(2)
  const [jraInactive, setJraInactive] = useState(3)
  const [jraAction, setJraAction] = useState<ArchiveFinalAction>('Musnah')

  // Manual DDC form
  const [ddcCode, setDdcCode] = useState('')
  const [ddcLabel, setDdcLabel] = useState('')
  const [ddcExamples, setDdcExamples] = useState('')

  const showNotice = useCallback((type: 'success' | 'error', text: string) => {
    setNotice({ type, text })
    window.setTimeout(() => setNotice(null), 4500)
  }, [])

  const loadDictionaries = useCallback(async () => {
    const [ddcRes, jraRes] = await Promise.all([
      window.laStudio.dictionary.listDdc(),
      window.laStudio.dictionary.listJra()
    ])
    if (ddcRes.success && ddcRes.data) setDdcItems(ddcRes.data)
    if (jraRes.success && jraRes.data) setJraItems(jraRes.data)
  }, [])

  useEffect(() => {
    void loadDictionaries()
  }, [loadDictionaries])

  const filteredJra = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return jraItems
    return jraItems.filter(
      (item) =>
        item.classificationCode.toLowerCase().includes(q) ||
        item.seriesName.toLowerCase().includes(q) ||
        item.notes.toLowerCase().includes(q)
    )
  }, [jraItems, search])

  const filteredDdc = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return ddcItems
    return ddcItems.filter(
      (item) =>
        item.code.toLowerCase().includes(q) ||
        item.label.toLowerCase().includes(q) ||
        item.examples.toLowerCase().includes(q)
    )
  }, [ddcItems, search])

  const formatFinalAction = (action: ArchiveFinalAction): string => {
    if (action === 'Permanen') return tr('Permanen', 'Permanent')
    if (action === 'Dinilai Kembali') return tr('Dinilai Kembali', 'Re-evaluate')
    return tr('Musnah', 'Dispose')
  }

  const handleAddJra = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    if (!jraCode.trim() || !jraSeries.trim()) {
      showNotice(
        'error',
        tr(
          'Kode klasifikasi dan nama seri arsip wajib diisi.',
          'Classification code and archive series name are required.'
        )
      )
      return
    }
    const res = await window.laStudio.dictionary.upsertJra({
      classificationCode: jraCode.trim(),
      seriesName: jraSeries.trim(),
      retentionActive: jraActive,
      retentionInactive: jraInactive,
      finalAction: jraAction,
      notes: ''
    })
    if (res.success) {
      setJraCode('')
      setJraSeries('')
      await loadDictionaries()
      showNotice('success', res.message)
    } else {
      showNotice('error', res.message)
    }
  }

  const handleAddDdc = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    if (!ddcCode.trim() || !ddcLabel.trim()) {
      showNotice(
        'error',
        tr('Kode DDC dan nama kelas wajib diisi.', 'DDC code and class name are required.')
      )
      return
    }
    const res = await window.laStudio.dictionary.upsertDdc({
      code: ddcCode.trim(),
      label: ddcLabel.trim(),
      examples: ddcExamples.trim()
    })
    if (res.success) {
      setDdcCode('')
      setDdcLabel('')
      setDdcExamples('')
      await loadDictionaries()
      showNotice('success', res.message)
    } else {
      showNotice('error', res.message)
    }
  }

  const handleImportCsv = async (): Promise<void> => {
    const res =
      tab === 'jra'
        ? await window.laStudio.dictionary.importJraCsv()
        : await window.laStudio.dictionary.importDdcCsv()

    if (res.success) {
      await loadDictionaries()
      showNotice('success', res.message)
    } else if (!res.message.includes('dibatalkan')) {
      showNotice('error', res.message)
    }
  }

  const handleDownloadTemplate = async (): Promise<void> => {
    const res =
      tab === 'jra'
        ? await window.laStudio.dictionary.downloadJraTemplate()
        : await window.laStudio.dictionary.downloadDdcTemplate()

    if (res.success && res.data) {
      showNotice('success', `${res.message} (${res.data.filePath})`)
    } else if (!res.message.includes('dibatalkan')) {
      showNotice('error', res.message)
    }
  }

  const handleDeleteEntry = async (id: number): Promise<void> => {
    const res =
      tab === 'jra'
        ? await window.laStudio.dictionary.deleteJra(id)
        : await window.laStudio.dictionary.deleteDdc(id)

    if (res.success) {
      await loadDictionaries()
    } else {
      showNotice('error', res.message)
    }
  }

  const handleClearAll = async (): Promise<void> => {
    const label =
      tab === 'jra'
        ? tr('Kamus JRA kustom', 'custom JRA Dictionary')
        : tr('Kamus DDC kustom', 'custom DDC Dictionary')
    const confirmed = window.confirm(
      tr(
        `Hapus semua entri ${label}? Kamus bawaan LA Studio tetap tersedia.`,
        `Delete all ${label} entries? Built-in LA Studio dictionaries will remain available.`
      )
    )
    if (!confirmed) return

    const res =
      tab === 'jra'
        ? await window.laStudio.dictionary.clearJra()
        : await window.laStudio.dictionary.clearDdc()

    if (res.success) {
      await loadDictionaries()
      showNotice('success', res.message)
    } else {
      showNotice('error', res.message)
    }
  }

  const activeCount = tab === 'jra' ? jraItems.length : ddcItems.length

  return (
    <div className="la-panel rounded-xl p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-[var(--la-ink)]">
            {tr(
              'Kamus Kode Klasifikasi JRA & DDC Kustom',
              'Custom JRA & DDC Classification Dictionaries'
            )}
          </h2>
          <p className="mt-1 text-xs text-[var(--la-ink-muted)]">
            {tr(
              'Impor CSV kamus instansi atau tambah manual agar form input arsip & buku otomatis menampilkan saran autocomplete.',
              'Import your institution CSV dictionary or add entries manually so archive & book forms automatically suggest completions.'
            )}
          </p>
        </div>

        <div className="inline-flex rounded-lg border border-[var(--la-border)] bg-[var(--la-surface-subtle)] p-0.5">
          <button
            type="button"
            onClick={() => {
              setTab('jra')
              setSearch('')
            }}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors',
              tab === 'jra'
                ? 'bg-[var(--la-surface)] text-[var(--la-ink)] shadow-xs'
                : 'text-[var(--la-ink-muted)] hover:text-[var(--la-ink)]'
            )}
          >
            <FolderArchive className="h-3.5 w-3.5 text-[var(--la-archives)]" />
            {tr('Kamus JRA', 'JRA Dictionary')} ({jraItems.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('ddc')
              setSearch('')
            }}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors',
              tab === 'ddc'
                ? 'bg-[var(--la-surface)] text-[var(--la-ink)] shadow-xs'
                : 'text-[var(--la-ink-muted)] hover:text-[var(--la-ink)]'
            )}
          >
            <BookMarked className="h-3.5 w-3.5 text-[var(--la-library)]" />
            {tr('Kamus DDC', 'DDC Dictionary')} ({ddcItems.length})
          </button>
        </div>
      </div>

      {notice && (
        <div
          className={cn(
            'mt-3 flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium',
            notice.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-300'
              : 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-300'
          )}
        >
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
          <span className="break-all">{notice.text}</span>
        </div>
      )}

      {/* Action buttons */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void handleImportCsv()}
            className="la-btn-3d inline-flex items-center gap-1.5 rounded-lg bg-[var(--la-ink)] px-3 py-1.5 text-xs font-semibold text-[var(--la-surface)]"
          >
            <Upload className="h-3.5 w-3.5" />
            {tab === 'jra'
              ? tr('Impor CSV Kamus JRA', 'Import JRA Dictionary CSV')
              : tr('Impor CSV Kamus DDC', 'Import DDC Dictionary CSV')}
          </button>
          <button
            type="button"
            onClick={() => void handleDownloadTemplate()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--la-border)] bg-[var(--la-surface-subtle)] px-3 py-1.5 text-xs font-medium text-[var(--la-ink-secondary)] hover:text-[var(--la-ink)]"
          >
            <Download className="h-3.5 w-3.5" />
            {tr('Template CSV', 'CSV Template')}
          </button>
        </div>

        {activeCount > 0 && (
          <button
            type="button"
            onClick={() => void handleClearAll()}
            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-medium text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
          >
            <Trash2 className="h-3.5 w-3.5" />
            {tr('Hapus Semua Kustom', 'Clear All Custom')}
          </button>
        )}
      </div>

      {/* Manual quick-add form */}
      {tab === 'jra' ? (
        <form
          onSubmit={(e) => void handleAddJra(e)}
          className="mt-4 rounded-xl border border-[var(--la-border)] bg-[var(--la-surface-subtle)]/70 p-3"
        >
          <div className="grid gap-2 sm:grid-cols-12">
            <input
              type="text"
              value={jraCode}
              onChange={(e) => setJraCode(e.target.value)}
              placeholder={tr('Kode (KU.01)', 'Code (KU.01)')}
              className="la-input rounded-lg bg-[var(--la-surface)] px-2.5 py-1.5 font-mono text-xs sm:col-span-2"
            />
            <input
              type="text"
              value={jraSeries}
              onChange={(e) => setJraSeries(e.target.value)}
              placeholder={tr(
                'Nama seri arsip (mis. Anggaran Tahunan)',
                'Archive series name (e.g. Annual Budget)'
              )}
              className="la-input rounded-lg bg-[var(--la-surface)] px-2.5 py-1.5 text-xs sm:col-span-4"
            />
            <input
              type="number"
              min={0}
              max={50}
              value={jraActive}
              onChange={(e) => setJraActive(Math.max(0, Number(e.target.value) || 0))}
              title={tr('Retensi Aktif (Tahun)', 'Active Retention (Years)')}
              placeholder={tr('Aktif', 'Active')}
              className="la-input rounded-lg bg-[var(--la-surface)] px-2 py-1.5 text-xs sm:col-span-1"
            />
            <input
              type="number"
              min={0}
              max={50}
              value={jraInactive}
              onChange={(e) => setJraInactive(Math.max(0, Number(e.target.value) || 0))}
              title={tr('Retensi Inaktif (Tahun)', 'Inactive Retention (Years)')}
              placeholder={tr('Inaktif', 'Inactive')}
              className="la-input rounded-lg bg-[var(--la-surface)] px-2 py-1.5 text-xs sm:col-span-1"
            />
            <select
              value={jraAction}
              onChange={(e) => setJraAction(e.target.value as ArchiveFinalAction)}
              className="la-input rounded-lg bg-[var(--la-surface)] px-2 py-1.5 text-xs sm:col-span-2"
            >
              {FINAL_ACTIONS.map((act) => (
                <option key={act} value={act}>
                  {formatFinalAction(act)}
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1 rounded-lg bg-[var(--la-archives)] px-2.5 py-1.5 text-xs font-semibold text-white hover:opacity-90 sm:col-span-2"
            >
              <Plus className="h-3.5 w-3.5" />
              {tr('Tambah', 'Add')}
            </button>
          </div>
          <p className="mt-1.5 text-[10px] text-[var(--la-ink-muted)]">
            {tr('Format kolom CSV', 'CSV column format')}:{' '}
            <span className="font-mono">kode_klasifikasi, nama_seri, retensi_aktif, retensi_inaktif, nasib_akhir</span>
          </p>
        </form>
      ) : (
        <form
          onSubmit={(e) => void handleAddDdc(e)}
          className="mt-4 rounded-xl border border-[var(--la-border)] bg-[var(--la-surface-subtle)]/70 p-3"
        >
          <div className="grid gap-2 sm:grid-cols-12">
            <input
              type="text"
              value={ddcCode}
              onChange={(e) => setDdcCode(e.target.value)}
              placeholder={tr('Kode (2X1)', 'Code (2X1)')}
              className="la-input rounded-lg bg-[var(--la-surface)] px-2.5 py-1.5 font-mono text-xs sm:col-span-2"
            />
            <input
              type="text"
              value={ddcLabel}
              onChange={(e) => setDdcLabel(e.target.value)}
              placeholder={tr('Nama kelas / subjek DDC', 'DDC class / subject name')}
              className="la-input rounded-lg bg-[var(--la-surface)] px-2.5 py-1.5 text-xs sm:col-span-4"
            />
            <input
              type="text"
              value={ddcExamples}
              onChange={(e) => setDdcExamples(e.target.value)}
              placeholder={tr(
                'Contoh topik / kata kunci (opsional)',
                'Example topics / keywords (optional)'
              )}
              className="la-input rounded-lg bg-[var(--la-surface)] px-2.5 py-1.5 text-xs sm:col-span-4"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1 rounded-lg bg-[var(--la-library)] px-2.5 py-1.5 text-xs font-semibold text-white hover:opacity-90 sm:col-span-2"
            >
              <Plus className="h-3.5 w-3.5" />
              {tr('Tambah', 'Add')}
            </button>
          </div>
          <p className="mt-1.5 text-[10px] text-[var(--la-ink-muted)]">
            {tr('Format kolom CSV', 'CSV column format')}:{' '}
            <span className="font-mono">kode_ddc, nama_kelas, contoh_topik</span>
          </p>
        </form>
      )}

      {/* Search + list */}
      {activeCount > 0 ? (
        <div className="mt-4 space-y-2.5">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[var(--la-ink-muted)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                tab === 'jra'
                  ? tr('Cari kode atau seri arsip...', 'Search archive code or series...')
                  : tr('Cari kode atau subjek DDC...', 'Search DDC code or subject...')
              }
              className="la-input w-full rounded-lg py-1.5 pr-3 pl-8 text-xs"
            />
          </div>

          <div className="max-h-56 divide-y divide-[var(--la-border)] overflow-y-auto rounded-lg border border-[var(--la-border)]">
            {tab === 'jra'
              ? filteredJra.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 px-3 py-2 text-xs hover:bg-[var(--la-surface-subtle)]/60"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="rounded bg-[var(--la-archives-soft)] px-1.5 py-0.5 font-mono text-[11px] font-bold text-[var(--la-archives)]">
                          {item.classificationCode}
                        </span>
                        <span className="truncate font-medium text-[var(--la-ink)]">
                          {item.seriesName}
                        </span>
                      </div>
                      <div className="mt-0.5 text-[11px] text-[var(--la-ink-muted)]">
                        {tr('Aktif', 'Active')} {item.retentionActive} {tr('th', 'yr')} •{' '}
                        {tr('Inaktif', 'Inactive')} {item.retentionInactive} {tr('th', 'yr')} →{' '}
                        <strong>{formatFinalAction(item.finalAction)}</strong>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleDeleteEntry(item.id)}
                      title={tr('Hapus entri', 'Delete entry')}
                      className="shrink-0 rounded-md p-1 text-[var(--la-ink-muted)] hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50 dark:hover:text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))
              : filteredDdc.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 px-3 py-2 text-xs hover:bg-[var(--la-surface-subtle)]/60"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="rounded bg-[var(--la-library-soft)] px-1.5 py-0.5 font-mono text-[11px] font-bold text-[var(--la-library)]">
                          {item.code}
                        </span>
                        <span className="truncate font-medium text-[var(--la-ink)]">
                          {item.label}
                        </span>
                      </div>
                      {item.examples && (
                        <div className="mt-0.5 truncate text-[11px] text-[var(--la-ink-muted)]">
                          {item.examples}
                        </div>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleDeleteEntry(item.id)}
                      title={tr('Hapus entri', 'Delete entry')}
                      className="shrink-0 rounded-md p-1 text-[var(--la-ink-muted)] hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50 dark:hover:text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
          </div>
        </div>
      ) : (
        <div className="mt-4 rounded-lg border border-dashed border-[var(--la-border)] px-4 py-5 text-center text-xs text-[var(--la-ink-muted)]">
          {tab === 'jra'
            ? tr(
                'Belum ada entri Kamus JRA kustom. Saat ini form menggunakan kamus bawaan LA Studio.',
                'No custom JRA Dictionary entries yet. Forms currently use the built-in LA Studio dictionary.'
              )
            : tr(
                'Belum ada entri Kamus DDC kustom. Saat ini form menggunakan kamus bawaan LA Studio.',
                'No custom DDC Dictionary entries yet. Forms currently use the built-in LA Studio dictionary.'
              )}
        </div>
      )}
    </div>
  )
}

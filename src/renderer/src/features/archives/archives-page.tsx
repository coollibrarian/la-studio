import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileText,
  Paperclip,
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload
} from 'lucide-react'
import type {
  ArchiveAttachment,
  ArchiveRecord,
  ParsedCsvFile,
  PendingOcrArchiveDraft
} from '../../../../shared/types'
import { CsvImportModal } from '../../components/ui/csv-import-modal'
import { IconArchiveFolder } from '../../components/ui/studio-icons'
import { useAppStore } from '../../stores/use-app-store'
import { cn } from '../../utils/cn'
import { useLang } from '../../utils/i18n'
import { calculateJra } from '../../utils/jra-calculator'
import { ArchiveFormModal } from './archive-form-modal'
import {
  buildAnriDisposalPdfHtml,
  buildArchiveReportPdfHtml,
  formatDevelopmentLevel,
  formatJraBadge,
  formatJraDetail,
  type AnriDisposalKind
} from './archive-report-template'

type StatusFilter = 'all' | 'aktif' | 'inaktif' | 'usul-musnah' | 'usul-serah' | 'dinilai-kembali'

export function ArchivesPage(): React.JSX.Element {
  const { settings, refreshDbInfo, consumePendingOcrArchiveDraft } = useAppStore()
  const { lang, tr } = useLang()
  const [archives, setArchives] = useState<ArchiveRecord[]>([])
  const [attachmentsByArchive, setAttachmentsByArchive] = useState<
    Record<number, ArchiveAttachment[]>
  >({})
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [modalOpen, setModalOpen] = useState(false)
  const [editingArchive, setEditingArchive] = useState<ArchiveRecord | null>(null)
  const [ocrDraft, setOcrDraft] = useState<PendingOcrArchiveDraft | null>(null)
  const [exportingCsv, setExportingCsv] = useState(false)
  const [exportingSrikandi, setExportingSrikandi] = useState(false)
  const [exportingPdf, setExportingPdf] = useState(false)
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [parsedCsv, setParsedCsv] = useState<ParsedCsvFile | null>(null)
  const [importModalOpen, setImportModalOpen] = useState(false)

  const showNotice = useCallback((type: 'success' | 'error', text: string) => {
    setNotice({ type, text })
    window.setTimeout(() => setNotice(null), 4000)
  }, [])

  useEffect(() => {
    const draft = consumePendingOcrArchiveDraft()
    if (draft) {
      setEditingArchive(null)
      setOcrDraft(draft)
      setModalOpen(true)
    }
  }, [consumePendingOcrArchiveDraft])

  const loadArchives = useCallback(async (query = '') => {
    setLoading(true)
    const [res, attRes] = await Promise.all([
      window.laStudio.archives.list(query),
      window.laStudio.archives.listAllAttachments()
    ])
    if (res.success && res.data) {
      setArchives(res.data)
    }
    if (attRes.success && attRes.data) {
      setAttachmentsByArchive(attRes.data)
    }
    setLoading(false)
  }, [])

  const handleOpenAttachment = async (filePath: string): Promise<void> => {
    const res = await window.laStudio.archives.openAttachment(filePath)
    if (!res.success) {
      showNotice('error', res.message)
    }
  }

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadArchives(searchQuery)
    }, 180)
    return () => window.clearTimeout(timer)
  }, [searchQuery, loadArchives])

  const enriched = useMemo(
    () =>
      archives.map((item) => ({
        item,
        jra: calculateJra(item.year, item.retentionActive, item.retentionInactive, item.finalAction)
      })),
    [archives]
  )

  const stats = useMemo(() => {
    const currentYear = new Date().getFullYear()
    let aktif = 0
    let inaktif = 0
    let inaktifThisYear = 0
    let usulMusnah = 0
    let usulSerah = 0
    let dinilaiKembali = 0

    for (const entry of enriched) {
      if (entry.jra.status === 'aktif') {
        aktif += 1
      } else if (entry.jra.status === 'inaktif') {
        inaktif += 1
        if (currentYear === entry.jra.activeUntilYear + 1) {
          inaktifThisYear += 1
        }
      } else if (entry.item.finalAction === 'Permanen') {
        usulSerah += 1
      } else if (entry.item.finalAction === 'Dinilai Kembali') {
        dinilaiKembali += 1
      } else {
        usulMusnah += 1
      }
    }
    return {
      total: enriched.length,
      aktif,
      inaktif,
      inaktifThisYear,
      usulMusnah,
      usulSerah,
      dinilaiKembali
    }
  }, [enriched])

  const visibleEntries = useMemo(
    () =>
      enriched.filter((entry) => {
        if (statusFilter === 'all') return true
        if (statusFilter === 'aktif') return entry.jra.status === 'aktif'
        if (statusFilter === 'inaktif') return entry.jra.status === 'inaktif'
        if (statusFilter === 'usul-musnah') {
          return entry.jra.status === 'tindak-lanjut' && entry.item.finalAction === 'Musnah'
        }
        if (statusFilter === 'usul-serah') {
          return entry.jra.status === 'tindak-lanjut' && entry.item.finalAction === 'Permanen'
        }
        return entry.jra.status === 'tindak-lanjut' && entry.item.finalAction === 'Dinilai Kembali'
      }),
    [enriched, statusFilter]
  )

  const handleSaved = async (message: string): Promise<void> => {
    await Promise.all([loadArchives(searchQuery), refreshDbInfo()])
    showNotice('success', message)
  }

  const handleDelete = async (record: ArchiveRecord): Promise<void> => {
    const confirmed = window.confirm(
      tr(
        `Hapus berkas arsip "${record.description}"?`,
        `Delete archive record "${record.description}"?`
      )
    )
    if (!confirmed) return

    const res = await window.laStudio.archives.delete(record.id)
    if (res.success) {
      await Promise.all([loadArchives(searchQuery), refreshDbInfo()])
      showNotice('success', res.message)
    } else {
      showNotice('error', res.message)
    }
  }

  const handleExportCsv = async (): Promise<void> => {
    setExportingCsv(true)
    const res = await window.laStudio.archives.exportCsv()
    setExportingCsv(false)

    if (res.success && res.data) {
      showNotice(
        'success',
        `${res.message} ${tr('Tersimpan di:', 'Saved to:')} ${res.data.filePath}`
      )
    } else if (res.message !== 'Ekspor dibatalkan.') {
      showNotice('error', res.message)
    }
  }

  const handleExportSrikandiCsv = async (): Promise<void> => {
    setExportingSrikandi(true)
    const res = await window.laStudio.archives.exportSrikandiCsv()
    setExportingSrikandi(false)

    if (res.success && res.data) {
      showNotice(
        'success',
        `${res.message} ${tr('Tersimpan di:', 'Saved to:')} ${res.data.filePath}`
      )
    } else if (res.message !== 'Ekspor dibatalkan.') {
      showNotice('error', res.message)
    }
  }

  const handlePickImportCsv = async (): Promise<void> => {
    const res = await window.laStudio.system.pickCsv()
    if (res.success && res.data) {
      setParsedCsv(res.data)
      setImportModalOpen(true)
    } else if (res.message !== 'Pemilihan file dibatalkan.') {
      showNotice('error', res.message)
    }
  }

  const handleDownloadTemplate = async (): Promise<void> => {
    const res = await window.laStudio.archives.downloadTemplate()
    if (res.success && res.data) {
      showNotice('success', `${res.message} (${res.data.filePath})`)
    } else if (res.message !== 'Unduh template dibatalkan.') {
      showNotice('error', res.message)
    }
  }

  const handleExportPdf = async (): Promise<void> => {
    if (visibleEntries.length === 0) {
      showNotice(
        'error',
        tr(
          'Tidak ada data arsip untuk dicetak ke PDF.',
          'No archive records available to export to PDF.'
        )
      )
      return
    }

    setExportingPdf(true)
    const filterLabel =
      statusFilter === 'all'
        ? tr('SEMUA STATUS', 'ALL STATUSES')
        : statusFilter === 'aktif'
          ? tr('ARSIP AKTIF', 'ACTIVE RECORDS')
          : statusFilter === 'inaktif'
            ? tr('ARSIP INAKTIF', 'INACTIVE RECORDS')
            : statusFilter === 'usul-musnah'
              ? tr('SIAP USUL MUSNAH', 'DISPOSAL LIST')
              : statusFilter === 'usul-serah'
                ? tr('SIAP USUL SERAH (PERMANEN)', 'TRANSFER LIST (PERMANENT)')
                : tr('PERLU DINILAI KEMBALI', 'NEEDS REAPPRAISAL')

    const html = buildArchiveReportPdfHtml(
      visibleEntries.map((e) => e.item),
      {
        institutionName: settings.institutionName,
        filterLabel,
        officerName: settings.profile.fullName,
        officerRole: settings.profile.roleTitle,
        officerId: settings.profile.employeeId,
        city: settings.profile.city,
        language: settings.language
      }
    )

    const dateStamp = new Date().toISOString().slice(0, 10)
    const res = await window.laStudio.system.exportPdf({
      html,
      defaultFileName: `la-studio-${tr('daftar-arsip', 'archive-register')}-${dateStamp}.pdf`,
      landscape: true
    })
    setExportingPdf(false)

    if (res.success) {
      showNotice('success', res.message)
    } else if (res.message !== 'Ekspor PDF dibatalkan.') {
      showNotice('error', res.message)
    }
  }

  const handleExportAnriDisposal = async (kind: AnriDisposalKind): Promise<void> => {
    const eligible = enriched
      .filter((e) =>
        kind === 'usul-musnah'
          ? e.jra.status === 'tindak-lanjut' && e.item.finalAction === 'Musnah'
          : e.jra.status === 'tindak-lanjut' && e.item.finalAction === 'Permanen'
      )
      .map((e) => e.item)

    if (eligible.length === 0) {
      showNotice(
        'error',
        kind === 'usul-musnah'
          ? tr(
              'Belum ada arsip yang melewati masa retensi dengan nasib akhir Musnah.',
              'No records past their retention period with a Destroy / Disposal final action yet.'
            )
          : tr(
              'Belum ada arsip yang melewati masa retensi dengan nasib akhir Permanen.',
              'No records past their retention period with a Permanent final action yet.'
            )
      )
      return
    }

    setExportingPdf(true)
    const html = buildAnriDisposalPdfHtml(eligible, kind, {
      institutionName: settings.institutionName,
      unitName: settings.profile.unitName,
      officerName: settings.profile.fullName,
      officerRole: settings.profile.roleTitle,
      officerId: settings.profile.employeeId,
      city: settings.profile.city,
      language: settings.language
    })

    const dateStamp = new Date().toISOString().slice(0, 10)
    const fileSlug =
      kind === 'usul-musnah'
        ? tr('anri-usul-musnah', 'anri-disposal-list')
        : tr('anri-usul-serah', 'anri-transfer-list')
    const res = await window.laStudio.system.exportPdf({
      html,
      defaultFileName: `${fileSlug}-${dateStamp}.pdf`,
      landscape: false
    })
    setExportingPdf(false)

    if (res.success) {
      showNotice('success', res.message)
    } else if (res.message !== 'Ekspor PDF dibatalkan.') {
      showNotice('error', res.message)
    }
  }

  const filterCards: Array<{
    id: StatusFilter
    label: string
    subLabel?: string
    count: number
    accentClass: string
  }> = [
    {
      id: 'all',
      label: tr('Semua Berkas', 'All Records'),
      count: stats.total,
      accentClass: 'text-slate-900 dark:text-white'
    },
    {
      id: 'aktif',
      label: tr('Arsip Aktif', 'Active Records'),
      count: stats.aktif,
      accentClass: 'text-emerald-600 dark:text-emerald-400'
    },
    {
      id: 'inaktif',
      label: tr('Arsip Inaktif', 'Inactive Records'),
      subLabel:
        stats.inaktifThisYear > 0
          ? tr(`+${stats.inaktifThisYear} thn ini`, `+${stats.inaktifThisYear} this yr`)
          : undefined,
      count: stats.inaktif,
      accentClass: 'text-amber-600 dark:text-amber-400'
    },
    {
      id: 'usul-musnah',
      label: tr('Siap Usul Musnah', 'Disposal List'),
      count: stats.usulMusnah,
      accentClass: 'text-rose-600 dark:text-rose-400'
    },
    {
      id: 'usul-serah',
      label: tr('Usul Serah (Permanen)', 'Transfer List (Permanent)'),
      count: stats.usulSerah,
      accentClass: 'text-sky-600 dark:text-sky-400'
    },
    {
      id: 'dinilai-kembali',
      label: tr('Dinilai Kembali', 'Reappraise'),
      count: stats.dinilaiKembali,
      accentClass: 'text-purple-600 dark:text-purple-400'
    }
  ]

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

      {/* Clickable JRA summary filter bar */}
      <div className="la-panel grid divide-y divide-[var(--la-border)] overflow-hidden rounded-xl sm:grid-cols-3 sm:divide-x sm:divide-y-0 lg:grid-cols-6">
        {filterCards.map((card) => {
          const active = statusFilter === card.id
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => setStatusFilter(card.id)}
              className={cn(
                'flex items-center justify-between px-3.5 py-3 text-left transition-colors',
                active
                  ? 'bg-[var(--la-archives-soft)]'
                  : 'bg-[var(--la-surface)] hover:bg-[var(--la-surface-subtle)]/70'
              )}
            >
              <div>
                <p className="text-[11px] font-medium text-[var(--la-ink-muted)]">{card.label}</p>
                <div className="mt-0.5 flex items-baseline gap-1.5">
                  <p className={cn('font-mono text-lg font-bold tabular-nums', card.accentClass)}>
                    {card.count}
                  </p>
                  {card.subLabel && (
                    <span className="text-[10px] font-semibold text-amber-600 dark:text-amber-400">
                      {card.subLabel}
                    </span>
                  )}
                </div>
              </div>
              {active && (
                <span className="h-2 w-2 shrink-0 rounded-full bg-[var(--la-archives)]" aria-hidden="true" />
              )}
            </button>
          )
        })}
      </div>

      {/* ANRI Disposal Action Bar when eligible archives exist */}
      {(stats.usulMusnah > 0 || stats.usulSerah > 0) && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-2.5 text-xs dark:border-amber-900/60 dark:bg-amber-950/30">
          <span className="font-medium text-amber-900 dark:text-amber-200">
            {tr(
              'Tersedia arsip siap penyusutan (Standar ANRI):',
              'Records ready for disposition (ANRI Standard):'
            )}{' '}
            <strong>
              {stats.usulMusnah} {tr('Usul Musnah', 'Disposal List')}
            </strong>{' '}
            •{' '}
            <strong>
              {stats.usulSerah} {tr('Usul Serah', 'Transfer List')}
            </strong>
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {stats.usulMusnah > 0 && (
              <button
                type="button"
                disabled={exportingPdf}
                onClick={() => void handleExportAnriDisposal('usul-musnah')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-rose-500 disabled:opacity-50"
              >
                <FileText className="h-3.5 w-3.5" />
                {tr(
                  'Buat Daftar Usul Musnah + BA (PDF)',
                  'Generate Disposal List + Certificate (PDF)'
                )}
              </button>
            )}
            {stats.usulSerah > 0 && (
              <button
                type="button"
                disabled={exportingPdf}
                onClick={() => void handleExportAnriDisposal('usul-serah')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-sky-500 disabled:opacity-50"
              >
                <FileText className="h-3.5 w-3.5" />
                {tr(
                  'Buat Daftar Usul Serah + BA (PDF)',
                  'Generate Transfer List + Certificate (PDF)'
                )}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Toolbar */}
      <div className="la-panel flex flex-col gap-3 rounded-xl p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-sm">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--la-ink-muted)]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={tr(
              'Cari uraian, kode klasifikasi, nomor boks, rak...',
              'Search description, classification code, box no., rack...'
            )}
            className="la-input w-full rounded-lg py-2 pr-3 pl-9 text-xs"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void handlePickImportCsv()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--la-border)] bg-[var(--la-surface)] px-3 py-2 text-xs font-medium text-[var(--la-ink-secondary)] transition-colors hover:border-[var(--la-archives)] hover:text-[var(--la-ink)]"
          >
            <Upload className="h-3.5 w-3.5 text-[var(--la-archives)]" />
            {tr('Impor CSV', 'Import CSV')}
          </button>

          <button
            type="button"
            onClick={() => void handleDownloadTemplate()}
            title={tr(
              'Unduh contoh file CSV agar format kolom langsung sesuai',
              'Download a sample CSV file with matching column headers'
            )}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--la-border)] bg-[var(--la-surface-subtle)] px-2.5 py-2 text-xs font-medium text-[var(--la-ink-muted)] transition-colors hover:border-[var(--la-border-strong)] hover:text-[var(--la-ink)]"
          >
            <Download className="h-3.5 w-3.5" />
            {tr('Template CSV', 'CSV Template')}
          </button>

          <button
            type="button"
            disabled={exportingCsv || archives.length === 0}
            onClick={() => void handleExportCsv()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--la-border)] bg-[var(--la-surface)] px-3 py-2 text-xs font-medium text-[var(--la-ink-secondary)] transition-colors hover:border-[var(--la-border-strong)] hover:text-[var(--la-ink)] disabled:opacity-50"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-[var(--la-archives)]" />
            {exportingCsv
              ? tr('Mengekspor...', 'Exporting...')
              : tr('Ekspor Excel (CSV)', 'Export Excel (CSV)')}
          </button>

          <button
            type="button"
            disabled={exportingSrikandi || archives.length === 0}
            onClick={() => void handleExportSrikandiCsv()}
            title={tr(
              'Ekspor daftar arsip ke format CSV standar SRIKANDI (ANRI)',
              'Export archive register to SRIKANDI (ANRI) standard CSV format'
            )}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--la-border)] bg-[var(--la-surface)] px-3 py-2 text-xs font-medium text-[var(--la-ink-secondary)] transition-colors hover:border-[var(--la-archives)] hover:text-[var(--la-ink)] disabled:opacity-50"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
            {exportingSrikandi
              ? tr('Mengekspor...', 'Exporting...')
              : tr('Ekspor SRIKANDI', 'Export SRIKANDI')}
          </button>

          <button
            type="button"
            disabled={exportingPdf || visibleEntries.length === 0}
            onClick={() => void handleExportPdf()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--la-border)] bg-[var(--la-surface)] px-3 py-2 text-xs font-medium text-[var(--la-ink-secondary)] transition-colors hover:border-[var(--la-border-strong)] hover:text-[var(--la-ink)] disabled:opacity-50"
          >
            <FileText className="h-3.5 w-3.5 text-[var(--la-danger)]" />
            {exportingPdf
              ? tr('Membuat PDF...', 'Generating PDF...')
              : tr('Laporan PDF (A4)', 'PDF Report (A4)')}
          </button>

          <button
            type="button"
            onClick={() => {
              setEditingArchive(null)
              setModalOpen(true)
            }}
            className="la-btn-3d inline-flex items-center gap-1.5 rounded-lg bg-[var(--la-archives)] px-3.5 py-2 text-xs font-semibold text-white"
          >
            <Plus className="h-3.5 w-3.5" />
            {tr('Tambah Arsip', 'Add Record')}
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="la-panel overflow-hidden rounded-xl">
        {loading ? (
          <div className="divide-y divide-[var(--la-border)] p-4">
            {[1, 2, 3, 4].map((row) => (
              <div key={row} className="flex items-center gap-4 py-3">
                <div className="h-4 w-20 animate-pulse rounded bg-[var(--la-surface-subtle)]" />
                <div className="h-4 w-1/3 animate-pulse rounded bg-[var(--la-surface-subtle)]" />
                <div className="h-4 w-16 animate-pulse rounded bg-[var(--la-surface-subtle)]" />
                <div className="ml-auto h-4 w-24 animate-pulse rounded bg-[var(--la-surface-subtle)]" />
              </div>
            ))}
          </div>
        ) : visibleEntries.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-[var(--la-border)] bg-[var(--la-surface-subtle)] text-[var(--la-archives)]">
              <IconArchiveFolder className="h-6 w-6" />
            </div>
            <h3 className="mt-3 text-sm font-semibold text-slate-900 dark:text-white">
              {searchQuery || statusFilter !== 'all'
                ? tr('Tidak ada berkas arsip yang cocok', 'No matching archive records')
                : tr('Daftar arsip masih kosong', 'Archive register is empty')}
            </h3>
            <p className="mt-1 max-w-sm text-xs text-slate-500 dark:text-slate-400">
              {searchQuery || statusFilter !== 'all'
                ? tr(
                    'Coba ubah filter status atau kata kunci pencarian.',
                    'Try changing the status filter or search keyword.'
                  )
                : tr(
                    'Mulai catat berkas arsip dan biarkan LA Studio menghitung status retensi (JRA) secara otomatis.',
                    'Start recording archive files and let LA Studio calculate Records Retention Schedule (JRA) status automatically.'
                  )}
            </p>
            {!searchQuery && statusFilter === 'all' && (
              <button
                type="button"
                onClick={() => {
                  setEditingArchive(null)
                  setModalOpen(true)
                }}
                className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
              >
                <Plus className="h-3.5 w-3.5" />
                {tr('Catat Berkas Pertama', 'Add First Record')}
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold tracking-wider text-slate-500 uppercase dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
                  <th className="px-4 py-3">{tr('Kode & Berkas', 'Code & File No.')}</th>
                  <th className="px-4 py-3">
                    {tr('Uraian Informasi Arsip', 'Record Description')}
                  </th>
                  <th className="px-4 py-3 text-center">{tr('Tahun', 'Year')}</th>
                  <th className="px-4 py-3">{tr('Lokasi Simpan', 'Storage Location')}</th>
                  <th className="px-4 py-3">
                    {tr('Status Retensi (JRA)', 'Retention Status (JRA)')}
                  </th>
                  <th className="px-4 py-3 text-right">{tr('Aksi', 'Actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {visibleEntries.map(({ item, jra }) => (
                  <tr
                    key={item.id}
                    className="transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                  >
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="inline-block rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-bold text-slate-800 dark:bg-slate-800 dark:text-slate-200">
                        {item.classificationCode || '—'}
                      </span>
                      <div className="mt-1 font-mono text-[11px] text-slate-500">
                        {item.archiveCode || '—'}
                      </div>
                    </td>
                    <td className="max-w-md px-4 py-3">
                      <div className="font-semibold text-slate-900 dark:text-white">
                        {item.description}
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                        {item.itemCount} {tr('berkas', item.itemCount === 1 ? 'file' : 'files')} •{' '}
                        {formatDevelopmentLevel(item.developmentLevel, lang)}
                        {item.notes ? ` • ${item.notes}` : ''}
                      </div>
                      {(attachmentsByArchive[item.id]?.length ?? 0) > 0 && (
                        <div className="mt-1.5 flex flex-wrap gap-1">
                          {attachmentsByArchive[item.id].map((att) => (
                            <button
                              key={att.id}
                              type="button"
                              onClick={() => void handleOpenAttachment(att.filePath)}
                              title={tr(`Buka file: ${att.filePath}`, `Open file: ${att.filePath}`)}
                              className="inline-flex items-center gap-1 rounded border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 text-[10px] font-medium text-emerald-800 hover:bg-emerald-100 dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-300"
                            >
                              <Paperclip className="h-2.5 w-2.5 shrink-0" />
                              <span className="max-w-[140px] truncate">{att.fileName}</span>
                            </button>
                          ))}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-center font-medium text-slate-700 dark:text-slate-300">
                      {item.year}
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                      <div className="font-medium">
                        {[
                          item.rackLocation ? `${tr('Rak', 'Rack')} ${item.rackLocation}` : '',
                          item.boxNumber ? `${tr('Boks', 'Box')} ${item.boxNumber}` : ''
                        ]
                          .filter(Boolean)
                          .join(' / ') || '—'}
                      </div>
                      {item.folderNumber && (
                        <div className="text-[11px] text-slate-400">
                          {tr('Map', 'Folder')} {item.folderNumber}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={cn(
                          'inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold',
                          jra.status === 'aktif' &&
                            'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300',
                          jra.status === 'inaktif' &&
                            'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300',
                          jra.status === 'tindak-lanjut' &&
                            (item.finalAction === 'Permanen'
                              ? 'bg-sky-100 text-sky-800 dark:bg-sky-950/70 dark:text-sky-300'
                              : 'bg-rose-100 text-rose-800 dark:bg-rose-950/70 dark:text-rose-300')
                        )}
                      >
                        {formatJraBadge(jra, item.finalAction, lang)}
                      </span>
                      <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                        {formatJraDetail(jra, item.finalAction, lang)}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingArchive(item)
                            setModalOpen(true)
                          }}
                          title={tr('Edit arsip', 'Edit record')}
                          className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-emerald-600 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-emerald-400"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDelete(item)}
                          title={tr('Hapus arsip', 'Delete record')}
                          className="rounded-md p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600 dark:text-slate-400 dark:hover:bg-rose-950/50 dark:hover:text-rose-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ArchiveFormModal
        open={modalOpen}
        editingArchive={editingArchive}
        initialDraft={ocrDraft}
        nextSequence={archives.length + 1}
        onClose={() => {
          setModalOpen(false)
          setOcrDraft(null)
        }}
        onSaved={handleSaved}
      />

      <CsvImportModal
        open={importModalOpen}
        mode="archives"
        parsedFile={parsedCsv}
        onClose={() => setImportModalOpen(false)}
        onPickAnotherFile={handlePickImportCsv}
        onDownloadTemplate={handleDownloadTemplate}
        onImported={handleSaved}
      />
    </div>
  )
}

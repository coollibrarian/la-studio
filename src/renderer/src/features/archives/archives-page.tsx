import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  CheckCircle2,
  FileSpreadsheet,
  FileText,
  Pencil,
  Plus,
  Search,
  Trash2
} from 'lucide-react'
import type { ArchiveRecord } from '../../../../shared/types'
import { IconArchiveFolder } from '../../components/ui/studio-icons'
import { useAppStore } from '../../stores/use-app-store'
import { cn } from '../../utils/cn'
import { calculateJra, type JraStatusKind } from '../../utils/jra-calculator'
import { ArchiveFormModal } from './archive-form-modal'
import { buildArchiveReportPdfHtml } from './archive-report-template'

type StatusFilter = 'all' | JraStatusKind

export function ArchivesPage(): React.JSX.Element {
  const { settings, refreshDbInfo } = useAppStore()
  const [archives, setArchives] = useState<ArchiveRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [modalOpen, setModalOpen] = useState(false)
  const [editingArchive, setEditingArchive] = useState<ArchiveRecord | null>(null)
  const [exportingCsv, setExportingCsv] = useState(false)
  const [exportingPdf, setExportingPdf] = useState(false)
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const showNotice = useCallback((type: 'success' | 'error', text: string) => {
    setNotice({ type, text })
    window.setTimeout(() => setNotice(null), 4000)
  }, [])

  const loadArchives = useCallback(async (query = '') => {
    setLoading(true)
    const res = await window.laStudio.archives.list(query)
    if (res.success && res.data) {
      setArchives(res.data)
    }
    setLoading(false)
  }, [])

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
    let aktif = 0
    let inaktif = 0
    let tindakLanjut = 0
    for (const entry of enriched) {
      if (entry.jra.status === 'aktif') aktif += 1
      else if (entry.jra.status === 'inaktif') inaktif += 1
      else tindakLanjut += 1
    }
    return { total: enriched.length, aktif, inaktif, tindakLanjut }
  }, [enriched])

  const visibleEntries = useMemo(
    () =>
      statusFilter === 'all'
        ? enriched
        : enriched.filter((entry) => entry.jra.status === statusFilter),
    [enriched, statusFilter]
  )

  const handleSaved = async (message: string): Promise<void> => {
    await Promise.all([loadArchives(searchQuery), refreshDbInfo()])
    showNotice('success', message)
  }

  const handleDelete = async (record: ArchiveRecord): Promise<void> => {
    const confirmed = window.confirm(`Hapus berkas arsip "${record.description}"?`)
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
      showNotice('success', `${res.message} Tersimpan di: ${res.data.filePath}`)
    } else if (res.message !== 'Ekspor dibatalkan.') {
      showNotice('error', res.message)
    }
  }

  const handleExportPdf = async (): Promise<void> => {
    if (visibleEntries.length === 0) {
      showNotice('error', 'Tidak ada data arsip untuk dicetak ke PDF.')
      return
    }

    setExportingPdf(true)
    const filterLabel =
      statusFilter === 'all'
        ? 'SEMUA STATUS'
        : statusFilter === 'aktif'
          ? 'ARSIP AKTIF'
          : statusFilter === 'inaktif'
            ? 'ARSIP INAKTIF'
            : 'SIAP TINDAK LANJUT / PENYUSUTAN'

    const html = buildArchiveReportPdfHtml(
      visibleEntries.map((e) => e.item),
      {
        institutionName: settings.institutionName,
        filterLabel,
        officerName: settings.profile.fullName,
        officerRole: settings.profile.roleTitle,
        officerId: settings.profile.employeeId,
        city: settings.profile.city
      }
    )

    const dateStamp = new Date().toISOString().slice(0, 10)
    const res = await window.laStudio.system.exportPdf({
      html,
      defaultFileName: `la-studio-daftar-arsip-${dateStamp}.pdf`,
      landscape: true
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
    count: number
    accentClass: string
  }> = [
    {
      id: 'all',
      label: 'Semua Berkas',
      count: stats.total,
      accentClass: 'text-slate-900 dark:text-white'
    },
    {
      id: 'aktif',
      label: 'Arsip Aktif',
      count: stats.aktif,
      accentClass: 'text-emerald-600 dark:text-emerald-400'
    },
    {
      id: 'inaktif',
      label: 'Arsip Inaktif',
      count: stats.inaktif,
      accentClass: 'text-amber-600 dark:text-amber-400'
    },
    {
      id: 'tindak-lanjut',
      label: 'Siap Tindak Lanjut',
      count: stats.tindakLanjut,
      accentClass: 'text-rose-600 dark:text-rose-400'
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
      <div className="la-panel grid divide-y divide-[var(--la-border)] overflow-hidden rounded-xl sm:grid-cols-2 sm:divide-x sm:divide-y-0 lg:grid-cols-4">
        {filterCards.map((card) => {
          const active = statusFilter === card.id
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => setStatusFilter(card.id)}
              className={cn(
                'flex items-center justify-between px-4 py-3.5 text-left transition-colors',
                active
                  ? 'bg-[var(--la-archives-soft)]'
                  : 'bg-[var(--la-surface)] hover:bg-[var(--la-surface-subtle)]/70'
              )}
            >
              <div>
                <p className="text-xs font-medium text-[var(--la-ink-muted)]">{card.label}</p>
                <p className={cn('mt-0.5 font-mono text-xl font-bold tabular-nums', card.accentClass)}>
                  {card.count}
                </p>
              </div>
              {active && (
                <span className="h-2 w-2 rounded-full bg-[var(--la-archives)]" aria-hidden="true" />
              )}
            </button>
          )
        })}
      </div>

      {/* Toolbar */}
      <div className="la-panel flex flex-col gap-3 rounded-xl p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-sm">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--la-ink-muted)]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari uraian, kode klasifikasi, nomor boks, rak..."
            className="la-input w-full rounded-lg py-2 pr-3 pl-9 text-xs"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={exportingCsv || archives.length === 0}
            onClick={() => void handleExportCsv()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--la-border)] bg-[var(--la-surface)] px-3 py-2 text-xs font-medium text-[var(--la-ink-secondary)] transition-colors hover:border-[var(--la-border-strong)] hover:text-[var(--la-ink)] disabled:opacity-50"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-[var(--la-archives)]" />
            {exportingCsv ? 'Mengekspor...' : 'Ekspor Excel (CSV)'}
          </button>

          <button
            type="button"
            disabled={exportingPdf || visibleEntries.length === 0}
            onClick={() => void handleExportPdf()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--la-border)] bg-[var(--la-surface)] px-3 py-2 text-xs font-medium text-[var(--la-ink-secondary)] transition-colors hover:border-[var(--la-border-strong)] hover:text-[var(--la-ink)] disabled:opacity-50"
          >
            <FileText className="h-3.5 w-3.5 text-[var(--la-danger)]" />
            {exportingPdf ? 'Membuat PDF...' : 'Laporan PDF (A4)'}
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
            Tambah Arsip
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
                ? 'Tidak ada berkas arsip yang cocok'
                : 'Daftar arsip masih kosong'}
            </h3>
            <p className="mt-1 max-w-sm text-xs text-slate-500 dark:text-slate-400">
              {searchQuery || statusFilter !== 'all'
                ? 'Coba ubah filter status atau kata kunci pencarian.'
                : 'Mulai catat berkas arsip dan biarkan LA Studio menghitung status retensi (JRA) secara otomatis.'}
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
                Catat Berkas Pertama
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold tracking-wider text-slate-500 uppercase dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
                  <th className="px-4 py-3">Kode & Berkas</th>
                  <th className="px-4 py-3">Uraian Informasi Arsip</th>
                  <th className="px-4 py-3 text-center">Tahun</th>
                  <th className="px-4 py-3">Lokasi Simpan</th>
                  <th className="px-4 py-3">Status Retensi (JRA)</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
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
                        {item.itemCount} berkas • {item.developmentLevel}
                        {item.notes ? ` • ${item.notes}` : ''}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-center font-medium text-slate-700 dark:text-slate-300">
                      {item.year}
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                      <div className="font-medium">
                        {[
                          item.rackLocation ? `Rak ${item.rackLocation}` : '',
                          item.boxNumber ? `Boks ${item.boxNumber}` : ''
                        ]
                          .filter(Boolean)
                          .join(' / ') || '—'}
                      </div>
                      {item.folderNumber && (
                        <div className="text-[11px] text-slate-400">Map {item.folderNumber}</div>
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
                        {jra.badgeLabel}
                      </span>
                      <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                        {jra.detailText}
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
                          title="Edit arsip"
                          className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-emerald-600 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-emerald-400"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDelete(item)}
                          title="Hapus arsip"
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
        nextSequence={archives.length + 1}
        onClose={() => setModalOpen(false)}
        onSaved={handleSaved}
      />
    </div>
  )
}

import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Archive,
  Box,
  ChevronRight,
  FolderOpen,
  Layers,
  MapPin,
  Search,
  SlidersHorizontal,
  X
} from 'lucide-react'
import type { ArchiveRecord } from '../../../../shared/types'
import { cn } from '../../utils/cn'
import { useLang } from '../../utils/i18n'
import { calculateJra } from '../../utils/jra-calculator'
import {
  formatDevelopmentLevel,
  formatJraBadge,
  formatJraDetail
} from './archive-report-template'

const UNASSIGNED_KEY = '__unassigned__'

interface BoxGroup {
  key: string
  boxKey: string
  boxLabel: string
  rackKey: string
  rackLabel: string
  items: ArchiveRecord[]
  totalFiles: number
  fillPercent: number
  minYear: number
  maxYear: number
  codes: string[]
}

interface RackGroup {
  rackKey: string
  rackLabel: string
  boxes: BoxGroup[]
  totalRecords: number
  totalFiles: number
}

function compareLocationKeys(a: string, b: string): number {
  if (a === UNASSIGNED_KEY && b === UNASSIGNED_KEY) return 0
  if (a === UNASSIGNED_KEY) return 1
  if (b === UNASSIGNED_KEY) return -1
  return a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' })
}

export function DepotMapPage(): React.JSX.Element {
  const { lang, tr } = useLang()
  const [archives, setArchives] = useState<ArchiveRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [boxCapacity, setBoxCapacity] = useState<number>(25)
  const [selectedBoxKey, setSelectedBoxKey] = useState<string | null>(null)

  const loadArchives = useCallback(async () => {
    setLoading(true)
    const res = await window.laStudio.archives.list()
    if (res.success && res.data) {
      setArchives(res.data)
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    void loadArchives()
  }, [loadArchives])

  const effectiveCapacity = Math.max(1, boxCapacity)

  const filteredArchives = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return archives
    return archives.filter(
      (item) =>
        item.rackLocation.toLowerCase().includes(q) ||
        item.boxNumber.toLowerCase().includes(q) ||
        item.classificationCode.toLowerCase().includes(q) ||
        item.archiveCode.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q)
    )
  }, [archives, searchQuery])

  const racks = useMemo<RackGroup[]>(() => {
    const rackMap = new Map<string, Map<string, ArchiveRecord[]>>()

    for (const item of filteredArchives) {
      const rackKey = item.rackLocation.trim() || UNASSIGNED_KEY
      const boxKey = item.boxNumber.trim() || UNASSIGNED_KEY

      let boxMap = rackMap.get(rackKey)
      if (!boxMap) {
        boxMap = new Map<string, ArchiveRecord[]>()
        rackMap.set(rackKey, boxMap)
      }
      const list = boxMap.get(boxKey)
      if (list) {
        list.push(item)
      } else {
        boxMap.set(boxKey, [item])
      }
    }

    const sortedRackKeys = Array.from(rackMap.keys()).sort(compareLocationKeys)

    return sortedRackKeys.map((rackKey) => {
      const rackLabel =
        rackKey === UNASSIGNED_KEY ? tr('Belum Ditentukan', 'Unassigned') : rackKey
      const boxMap = rackMap.get(rackKey)!
      const sortedBoxKeys = Array.from(boxMap.keys()).sort(compareLocationKeys)

      const boxes: BoxGroup[] = sortedBoxKeys.map((boxKey) => {
        const items = boxMap.get(boxKey)!
        const boxLabel =
          boxKey === UNASSIGNED_KEY ? tr('Tanpa Boks', 'No Box') : boxKey
        const totalFiles = items.reduce((sum, a) => sum + Math.max(1, a.itemCount), 0)
        const fillPercent = Math.round((totalFiles / effectiveCapacity) * 100)
        const years = items.map((a) => a.year).filter((y) => Number.isFinite(y))
        const minYear = years.length > 0 ? Math.min(...years) : new Date().getFullYear()
        const maxYear = years.length > 0 ? Math.max(...years) : minYear
        const codes = Array.from(
          new Set(items.map((a) => a.classificationCode.trim()).filter(Boolean))
        ).slice(0, 4)

        return {
          key: `${rackKey}::${boxKey}`,
          boxKey,
          boxLabel,
          rackKey,
          rackLabel,
          items,
          totalFiles,
          fillPercent,
          minYear,
          maxYear,
          codes
        }
      })

      return {
        rackKey,
        rackLabel,
        boxes,
        totalRecords: boxes.reduce((sum, b) => sum + b.items.length, 0),
        totalFiles: boxes.reduce((sum, b) => sum + b.totalFiles, 0)
      }
    })
  }, [filteredArchives, effectiveCapacity, tr])

  const summary = useMemo(() => {
    let totalBoxes = 0
    let fullBoxes = 0
    let nearFullBoxes = 0
    for (const rack of racks) {
      totalBoxes += rack.boxes.length
      for (const box of rack.boxes) {
        if (box.fillPercent >= 100) fullBoxes += 1
        else if (box.fillPercent >= 75) nearFullBoxes += 1
      }
    }
    return {
      totalRacks: racks.length,
      totalBoxes,
      totalRecords: filteredArchives.length,
      fullBoxes,
      nearFullBoxes
    }
  }, [racks, filteredArchives.length])

  const handleCapacityChange = (raw: string): void => {
    const parsed = Number.parseInt(raw, 10)
    if (Number.isNaN(parsed)) {
      setBoxCapacity(1)
      return
    }
    setBoxCapacity(Math.min(500, Math.max(1, parsed)))
  }

  return (
    <div className="space-y-5">
      {/* Summary KPI Strip */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="la-panel flex items-center justify-between rounded-xl px-4 py-3.5">
          <div>
            <p className="text-[11px] font-medium text-[var(--la-ink-muted)]">
              {tr('Total Rak', 'Total Racks')}
            </p>
            <p className="mt-1 font-mono text-2xl font-bold text-[var(--la-ink)] tabular-nums">
              {summary.totalRacks}
            </p>
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--la-archives-soft)] text-[var(--la-archives)]">
            <Layers className="h-5 w-5" />
          </div>
        </div>

        <div className="la-panel flex items-center justify-between rounded-xl px-4 py-3.5">
          <div>
            <p className="text-[11px] font-medium text-[var(--la-ink-muted)]">
              {tr('Total Boks', 'Total Boxes')}
            </p>
            <p className="mt-1 font-mono text-2xl font-bold text-[var(--la-ink)] tabular-nums">
              {summary.totalBoxes}
            </p>
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-sky-600 dark:bg-sky-950/50 dark:text-sky-400">
            <Box className="h-5 w-5" />
          </div>
        </div>

        <div className="la-panel flex items-center justify-between rounded-xl px-4 py-3.5">
          <div>
            <p className="text-[11px] font-medium text-[var(--la-ink-muted)]">
              {tr('Total Entri Arsip', 'Archive Records')}
            </p>
            <p className="mt-1 font-mono text-2xl font-bold text-emerald-600 tabular-nums dark:text-emerald-400">
              {summary.totalRecords}
            </p>
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400">
            <Archive className="h-5 w-5" />
          </div>
        </div>

        <div className="la-panel flex items-center justify-between rounded-xl px-4 py-3.5">
          <div>
            <p className="text-[11px] font-medium text-[var(--la-ink-muted)]">
              {tr('Boks Penuh (≥100%)', 'Full Boxes (≥100%)')}
            </p>
            <p className="mt-1 font-mono text-2xl font-bold text-rose-600 tabular-nums dark:text-rose-400">
              {summary.fullBoxes}
            </p>
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-50 text-rose-600 dark:bg-rose-950/50 dark:text-rose-400">
            <MapPin className="h-5 w-5" />
          </div>
        </div>
      </div>

      {/* Search & Box Capacity Toolbar */}
      <div className="la-panel flex flex-col gap-3 rounded-xl p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-md">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--la-ink-muted)]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={tr(
              'Cari rak, nomor boks, kode klasifikasi, atau uraian arsip...',
              'Filter by rack, box number, classification code, or description...'
            )}
            className="la-input w-full rounded-lg py-2 pr-3 pl-9 text-xs"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Capacity Legend */}
          <div className="hidden items-center gap-2.5 text-[11px] text-[var(--la-ink-muted)] xl:flex">
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
              &lt;75%
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
              75–99%
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
              ≥100%
            </span>
          </div>

          <label className="inline-flex items-center gap-2 rounded-lg border border-[var(--la-border)] bg-[var(--la-surface-subtle)] px-3 py-1.5 text-xs">
            <SlidersHorizontal className="h-3.5 w-3.5 text-[var(--la-archives)]" />
            <span className="font-medium text-[var(--la-ink-secondary)]">
              {tr('Kapasitas / Boks:', 'Capacity / Box:')}
            </span>
            <input
              type="number"
              min={1}
              max={500}
              value={boxCapacity}
              onChange={(e) => handleCapacityChange(e.target.value)}
              className="la-input w-16 rounded-md px-2 py-0.5 text-center font-mono text-xs font-bold"
            />
            <span className="text-[11px] text-[var(--la-ink-muted)]">
              {tr('berkas', 'files')}
            </span>
          </label>
        </div>
      </div>

      {/* Depot Rack Grid */}
      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((idx) => (
            <div key={idx} className="la-panel h-40 animate-pulse rounded-xl p-4" />
          ))}
        </div>
      ) : racks.length === 0 ? (
        <div className="la-panel flex flex-col items-center justify-center rounded-xl px-6 py-14 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-[var(--la-border)] bg-[var(--la-surface-subtle)] text-[var(--la-archives)]">
            <MapPin className="h-6 w-6" />
          </div>
          <h3 className="mt-3 text-sm font-semibold text-[var(--la-ink)]">
            {searchQuery
              ? tr('Tidak ada rak atau boks yang cocok', 'No matching racks or boxes')
              : tr('Peta Depot masih kosong', 'Depot Map is empty')}
          </h3>
          <p className="mt-1 max-w-sm text-xs text-[var(--la-ink-muted)]">
            {searchQuery
              ? tr(
                  'Coba kata kunci pencarian lain untuk lokasi rak, nomor boks, atau kode arsip.',
                  'Try another search keyword for rack location, box number, or archive code.'
                )
              : tr(
                  'Tambahkan berkas arsip lengkap dengan Lokasi Rak dan Nomor Boks agar tampil di Peta Depot.',
                  'Add archive records with Rack Location and Box Number to visualize them on the Depot Map.'
                )}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {racks.map((rack) => {
            const activeBoxInRack =
              rack.boxes.find((b) => b.key === selectedBoxKey) ?? null

            return (
              <section key={rack.rackKey} className="la-panel overflow-hidden rounded-xl">
                {/* Rack Header */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--la-border)] bg-[var(--la-surface-subtle)]/60 px-4 py-3">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--la-archives-soft)] text-[var(--la-archives)]">
                      <Layers className="h-4 w-4" />
                    </div>
                    <div>
                      <h2 className="text-sm font-bold text-[var(--la-ink)]">
                        {rack.rackKey === UNASSIGNED_KEY
                          ? rack.rackLabel
                          : `${tr('Rak', 'Rack')} ${rack.rackLabel}`}
                      </h2>
                      <p className="text-[11px] text-[var(--la-ink-muted)]">
                        {rack.boxes.length} {tr('boks', rack.boxes.length === 1 ? 'box' : 'boxes')} •{' '}
                        {rack.totalRecords} {tr('entri', rack.totalRecords === 1 ? 'record' : 'records')} (
                        {rack.totalFiles} {tr('berkas', rack.totalFiles === 1 ? 'file' : 'files')})
                      </p>
                    </div>
                  </div>
                </div>

                {/* Boxes Grid */}
                <div className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {rack.boxes.map((box) => {
                    const isSelected = selectedBoxKey === box.key
                    const barColorClass =
                      box.fillPercent >= 100
                        ? 'bg-rose-500'
                        : box.fillPercent >= 75
                          ? 'bg-amber-500'
                          : 'bg-emerald-500'
                    const badgeClass =
                      box.fillPercent >= 100
                        ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/70 dark:text-rose-300'
                        : box.fillPercent >= 75
                          ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300'
                          : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300'

                    return (
                      <button
                        key={box.key}
                        type="button"
                        onClick={() =>
                          setSelectedBoxKey((prev) => (prev === box.key ? null : box.key))
                        }
                        className={cn(
                          'flex flex-col rounded-xl border p-3.5 text-left transition-all',
                          isSelected
                            ? 'border-[var(--la-archives)] bg-[var(--la-archives-soft)]/50 ring-2 ring-[var(--la-archives)]/25'
                            : 'border-[var(--la-border)] bg-[var(--la-surface)] hover:border-[var(--la-border-strong)] hover:bg-[var(--la-surface-subtle)]/40'
                        )}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <Box className="h-4 w-4 shrink-0 text-[var(--la-archives)]" />
                            <span className="font-mono text-xs font-bold text-[var(--la-ink)]">
                              {box.boxKey === UNASSIGNED_KEY
                                ? box.boxLabel
                                : `${tr('Boks', 'Box')} ${box.boxLabel}`}
                            </span>
                          </div>
                          <span
                            className={cn(
                              'rounded-full px-2 py-0.5 font-mono text-[10px] font-bold tabular-nums',
                              badgeClass
                            )}
                          >
                            {box.fillPercent}%
                          </span>
                        </div>

                        {/* Capacity Fill Bar */}
                        <div className="mt-3">
                          <div className="mb-1 flex items-center justify-between text-[11px]">
                            <span className="text-[var(--la-ink-muted)]">
                              {box.totalFiles} / {effectiveCapacity} {tr('berkas', 'files')}
                            </span>
                            <span className="font-mono text-[10px] text-[var(--la-ink-muted)]">
                              {box.minYear === box.maxYear
                                ? box.minYear
                                : `${box.minYear}–${box.maxYear}`}
                            </span>
                          </div>
                          <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--la-surface-subtle)]">
                            <div
                              className={cn('h-full rounded-full transition-all', barColorClass)}
                              style={{ width: `${Math.min(100, box.fillPercent)}%` }}
                            />
                          </div>
                        </div>

                        {/* Classification Tags & Footer */}
                        <div className="mt-3 flex items-center justify-between gap-2">
                          <div className="flex flex-wrap gap-1">
                            {box.codes.length > 0 ? (
                              box.codes.map((code) => (
                                <span
                                  key={code}
                                  className="rounded bg-[var(--la-surface-subtle)] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--la-ink-secondary)]"
                                >
                                  {code}
                                </span>
                              ))
                            ) : (
                              <span className="text-[10px] text-[var(--la-ink-muted)]">—</span>
                            )}
                          </div>
                          <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-[var(--la-archives)]">
                            {box.items.length} {tr('item', box.items.length === 1 ? 'item' : 'items')}
                            <ChevronRight
                              className={cn(
                                'h-3 w-3 transition-transform',
                                isSelected && 'rotate-90'
                              )}
                            />
                          </span>
                        </div>
                      </button>
                    )
                  })}
                </div>

                {/* Inline Box Detail Panel */}
                {activeBoxInRack && (
                  <div className="border-t border-[var(--la-border)] bg-[var(--la-surface-subtle)]/40 p-4">
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <FolderOpen className="h-4 w-4 text-[var(--la-archives)]" />
                        <h3 className="text-xs font-bold text-[var(--la-ink)]">
                          {tr('Isi', 'Contents of')}{' '}
                          {activeBoxInRack.rackKey === UNASSIGNED_KEY
                            ? activeBoxInRack.rackLabel
                            : `${tr('Rak', 'Rack')} ${activeBoxInRack.rackLabel}`}{' '}
                          /{' '}
                          {activeBoxInRack.boxKey === UNASSIGNED_KEY
                            ? activeBoxInRack.boxLabel
                            : `${tr('Boks', 'Box')} ${activeBoxInRack.boxLabel}`}
                        </h3>
                        <span className="rounded-full bg-[var(--la-surface)] px-2 py-0.5 font-mono text-[10px] font-semibold text-[var(--la-ink-muted)]">
                          {activeBoxInRack.items.length}{' '}
                          {tr('entri', activeBoxInRack.items.length === 1 ? 'record' : 'records')} •{' '}
                          {activeBoxInRack.totalFiles} {tr('berkas', 'files')}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedBoxKey(null)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[var(--la-border)] bg-[var(--la-surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--la-ink-secondary)] hover:text-[var(--la-ink)]"
                      >
                        <X className="h-3 w-3" />
                        {tr('Tutup', 'Close')}
                      </button>
                    </div>

                    <div className="overflow-x-auto rounded-lg border border-[var(--la-border)] bg-[var(--la-surface)]">
                      <table className="w-full border-collapse text-left text-xs">
                        <thead>
                          <tr className="border-b border-[var(--la-border)] bg-[var(--la-surface-subtle)]/70 text-[10px] font-semibold tracking-wider text-[var(--la-ink-muted)] uppercase">
                            <th className="px-3 py-2">{tr('Kode', 'Code')}</th>
                            <th className="px-3 py-2">{tr('Uraian Arsip', 'Description')}</th>
                            <th className="px-3 py-2 text-center">{tr('Tahun', 'Year')}</th>
                            <th className="px-3 py-2 text-center">{tr('Map', 'Folder')}</th>
                            <th className="px-3 py-2">{tr('Status JRA', 'JRA Status')}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--la-border)]">
                          {activeBoxInRack.items.map((item) => {
                            const jra = calculateJra(
                              item.year,
                              item.retentionActive,
                              item.retentionInactive,
                              item.finalAction
                            )
                            return (
                              <tr
                                key={item.id}
                                className="hover:bg-[var(--la-surface-subtle)]/40"
                              >
                                <td className="px-3 py-2.5 whitespace-nowrap">
                                  <span className="inline-block rounded bg-[var(--la-surface-subtle)] px-1.5 py-0.5 font-mono text-[11px] font-bold text-[var(--la-ink)]">
                                    {item.classificationCode || '—'}
                                  </span>
                                  {item.archiveCode && (
                                    <div className="mt-0.5 font-mono text-[10px] text-[var(--la-ink-muted)]">
                                      {item.archiveCode}
                                    </div>
                                  )}
                                </td>
                                <td className="max-w-md px-3 py-2.5">
                                  <div className="font-semibold text-[var(--la-ink)]">
                                    {item.description}
                                  </div>
                                  <div className="mt-0.5 text-[11px] text-[var(--la-ink-muted)]">
                                    {item.itemCount}{' '}
                                    {tr('berkas', item.itemCount === 1 ? 'file' : 'files')} •{' '}
                                    {formatDevelopmentLevel(item.developmentLevel, lang)}
                                  </div>
                                </td>
                                <td className="px-3 py-2.5 text-center font-mono font-medium text-[var(--la-ink-secondary)]">
                                  {item.year}
                                </td>
                                <td className="px-3 py-2.5 text-center font-mono text-[var(--la-ink-secondary)]">
                                  {item.folderNumber || '—'}
                                </td>
                                <td className="px-3 py-2.5">
                                  <span
                                    className={cn(
                                      'inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold',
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
                                  <div className="mt-0.5 text-[10px] text-[var(--la-ink-muted)]">
                                    {formatJraDetail(jra, item.finalAction, lang)}
                                  </div>
                                </td>
                              </tr>
                            )
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </section>
            )
          })}
        </div>
      )}
    </div>
  )
}

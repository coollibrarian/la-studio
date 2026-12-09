import { useEffect, useMemo, useState, type ComponentType } from 'react'
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  BookUser,
  CalendarClock,
  ClipboardCheck,
  FileOutput,
  FileStack,
  FolderSync,
  LayoutGrid,
  List,
  Map
} from 'lucide-react'
import type { ArchiveRecord, RouteId } from '../../../../shared/types'
import {
  IconArchiveBox,
  IconArchiveFolder,
  IconBatchRename,
  IconCatalogBook,
  IconSpineBarcode
} from '../../components/ui/studio-icons'
import { useAppStore } from '../../stores/use-app-store'
import { cn } from '../../utils/cn'
import { useI18n, useLang } from '../../utils/i18n'
import { calculateJra } from '../../utils/jra-calculator'

type HubCategory = 'all' | 'library' | 'archives' | 'utility'
type HubViewMode = 'grid' | 'list'

interface HubModuleCard {
  route: RouteId
  category: Exclude<HubCategory, 'all'>
  categoryLabel: string
  title: string
  description: string
  outputHint: string
  icon: ComponentType<{ className?: string }>
}

export function StudioHub(): React.JSX.Element {
  const { settings, dbInfo, setRoute } = useAppStore()
  const t = useI18n()
  const { tr } = useLang()

  const hasLibrary = settings.enabledModules.includes('library')
  const hasArchives = settings.enabledModules.includes('archives')

  const [archivesList, setArchivesList] = useState<ArchiveRecord[]>([])
  const [activeCategory, setActiveCategory] = useState<HubCategory>('all')
  const [viewMode, setViewMode] = useState<HubViewMode>('grid')

  useEffect(() => {
    if (!hasArchives) return
    void window.laStudio.archives.list().then((res) => {
      if (res.success && res.data) setArchivesList(res.data)
    })
  }, [hasArchives, dbInfo?.archivesCount])

  const jraSummary = useMemo(() => {
    const currentYear = new Date().getFullYear()
    let aktif = 0
    let inaktifThisYear = 0
    let inaktifTotal = 0
    let usulMusnah = 0
    let usulSerah = 0
    let dinilaiKembali = 0

    for (const item of archivesList) {
      const calc = calculateJra(
        item.year,
        item.retentionActive,
        item.retentionInactive,
        item.finalAction,
        currentYear
      )
      if (calc.status === 'aktif') {
        aktif += 1
      } else if (calc.status === 'inaktif') {
        inaktifTotal += 1
        if (currentYear === calc.activeUntilYear + 1) {
          inaktifThisYear += 1
        }
      } else {
        if (item.finalAction === 'Permanen') usulSerah += 1
        else if (item.finalAction === 'Dinilai Kembali') dinilaiKembali += 1
        else usulMusnah += 1
      }
    }

    return { aktif, inaktifTotal, inaktifThisYear, usulMusnah, usulSerah, dinilaiKembali }
  }, [archivesList])

  const allModules = useMemo<HubModuleCard[]>(() => {
    const list: HubModuleCard[] = []

    if (hasLibrary) {
      const libLabel = tr('Pustakawan', 'Librarian')
      list.push(
        {
          route: 'library-catalog',
          category: 'library',
          categoryLabel: libLabel,
          title: tr('Katalog Cepat & Ekspor SLiMS', 'Quick Catalog & SLiMS Export'),
          description: tr(
            'Input katalog via ISBN atau manual, simpan lokal, ekspor ke SLiMS 9, INLISLite & MARC21.',
            'Catalog via ISBN or manual entry, save locally, and export to SLiMS 9, INLISLite & MARC21.'
          ),
          outputHint: 'CSV SLiMS / MARC21',
          icon: IconCatalogBook
        },
        {
          route: 'library-labels',
          category: 'library',
          categoryLabel: libLabel,
          title: tr('Generator Nomor Panggil & Label', 'Call Number Generator & Labels'),
          description: tr(
            'Panduan 100 Divisi DDC, susun Call Number, cetak stiker punggung & barcode.',
            '100 DDC Divisions directory, build Call Numbers, and print spine & barcode stickers.'
          ),
          outputHint: 'PDF A4 / Thermal + DDC',
          icon: IconSpineBarcode
        },
        {
          route: 'library-stock-opname',
          category: 'library',
          categoryLabel: libLabel,
          title: tr('Stock Opname (Inventarisasi)', 'Stock Opname (Inventory)'),
          description: tr(
            'Scan barcode buku di rak untuk pencocokan katalog lokal & cetak Berita Acara.',
            'Scan shelf barcodes against your local catalog and export official inventory reports.'
          ),
          outputHint: 'Scanner + PDF/CSV',
          icon: ClipboardCheck
        }
      )

      if (settings.circulationEnabled) {
        list.push({
          route: 'library-circulation',
          category: 'library',
          categoryLabel: libLabel,
          title: tr('Sirkulasi Ringan & Kartu Anggota', 'Light Circulation & Member Cards'),
          description: tr(
            'Catat peminjaman, hitung denda otomatis, dan cetak kartu anggota CR80.',
            'Track book loans, auto-calculate overdue fines, and print CR80 member ID cards.'
          ),
          outputHint: 'Loans + ID Cards PDF',
          icon: BookUser
        })
      }

      list.push({
        route: 'library-stats',
        category: 'library',
        categoryLabel: libLabel,
        title: tr('Statistik Koleksi & Akreditasi DDC', 'Collection Stats & DDC Accreditation'),
        description: tr(
          'Visualisasi sebaran 10 kelas utama DDC (000–900) & cetak laporan akreditasi.',
          'Visualize 10 DDC main classes (000–900) & export accreditation summary reports.'
        ),
        outputHint: 'DDC Chart + PDF',
        icon: BarChart3
      })
    }

    if (hasArchives) {
      const arcLabel = tr('Arsiparis', 'Archivist')
      list.push(
        {
          route: 'archives-list',
          category: 'archives',
          categoryLabel: arcLabel,
          title: tr('Daftar Arsip & Kalkulator JRA', 'Archive Register & JRA Calculator'),
          description: tr(
            'Catat berkas arsip, pantau status Aktif, Inaktif & Usul Musnah otomatis, ekspor SRIKANDI.',
            'Record archive files, track Active / Inactive / Disposal statuses, and export SRIKANDI CSV.'
          ),
          outputHint: 'SRIKANDI / PDF ANRI',
          icon: IconArchiveFolder
        },
        {
          route: 'archives-labels',
          category: 'archives',
          categoryLabel: arcLabel,
          title: tr('Cetak Label Boks & Map Arsip', 'Box & Folder Label Printer'),
          description: tr(
            'Kelompokkan berkas per nomor boks dan cetak stiker kardus & map dengan QR Code.',
            'Group records by box number and print standardized box & folder labels with QR codes.'
          ),
          outputHint: tr('PDF + QR Offline', 'PDF + Offline QR'),
          icon: IconArchiveBox
        },
        {
          route: 'archives-loans',
          category: 'archives',
          categoryLabel: arcLabel,
          title: tr('Bon Pinjam Arsip Fisik (Out-Card)', 'Physical Archive Loans (Out-Card)'),
          description: tr(
            'Catat keluar-masuk berkas fisik, pantau jatuh tempo & cetak Out-Card PDF.',
            'Track physical file checkouts, monitor due dates & print official Out-Card slips.'
          ),
          outputHint: 'Out-Card PDF',
          icon: FileOutput
        },
        {
          route: 'archives-depot',
          category: 'archives',
          categoryLabel: arcLabel,
          title: tr('Peta Rak & Kapasitas Boks', 'Depot Rack & Box Capacity Map'),
          description: tr(
            'Visualisasi rak, kapasitas isi setiap boks, dan inspeksi cepat isi depot.',
            'Visualize storage racks, per-box fill capacity, and quickly inspect depot contents.'
          ),
          outputHint: tr('Visualisasi Depot', 'Depot Map'),
          icon: Map
        }
      )
    }

    const utilLabel = tr('Utilitas', 'Utilities')
    list.push(
      {
        route: 'renamer',
        category: 'utility',
        categoryLabel: utilLabel,
        title: 'Batch File Renamer',
        description: tr(
          'Rapikan nama ratusan file scan surat PDF atau e-book dengan pola kustom & Undo aman.',
          'Batch rename hundreds of scanned PDFs or e-books with custom patterns & safe Undo.'
        ),
        outputHint: tr('Rename Massal + Undo', 'Batch Rename + Undo'),
        icon: IconBatchRename
      },
      {
        route: 'pdf-toolkit',
        category: 'utility',
        categoryLabel: utilLabel,
        title: tr('PDF Toolkit Offline & OCR', 'Offline PDF Toolkit & OCR'),
        description: tr(
          'Gabung, pisah, kompresi, watermark, nomor halaman, rotasi & OCR offline (ID/EN).',
          'Merge, split, optimize, watermark, page numbers, rotate & offline OCR (ID/EN).'
        ),
        outputHint: 'PDF + OCR ID/EN',
        icon: FileStack
      },
      {
        route: 'team-sync',
        category: 'utility',
        categoryLabel: utilLabel,
        title: tr('Sinkronisasi Tim & Audit Log', 'Team Sync & Audit Log'),
        description: tr(
          'Ekspor/gabung paket .lastudio-sync, Folder Bersama (LAN/NAS) & Audit Log CSV.',
          'Export/merge .lastudio-sync packages, Shared Folder (LAN/NAS) & Audit Log CSV.'
        ),
        outputHint: '.lastudio-sync / LAN',
        icon: FolderSync
      }
    )

    return list
  }, [hasLibrary, hasArchives, settings.circulationEnabled, tr])

  const categoryTabs = useMemo(() => {
    const counts = {
      all: allModules.length,
      library: allModules.filter((m) => m.category === 'library').length,
      archives: allModules.filter((m) => m.category === 'archives').length,
      utility: allModules.filter((m) => m.category === 'utility').length
    }
    const tabs: Array<{ key: HubCategory; label: string; count: number }> = [
      { key: 'all', label: tr('Semua', 'All'), count: counts.all }
    ]
    if (hasLibrary) {
      tabs.push({ key: 'library', label: tr('Pustakawan', 'Librarian'), count: counts.library })
    }
    if (hasArchives) {
      tabs.push({ key: 'archives', label: tr('Arsiparis', 'Archivist'), count: counts.archives })
    }
    tabs.push({ key: 'utility', label: tr('Utilitas', 'Utilities'), count: counts.utility })
    return tabs
  }, [allModules, hasLibrary, hasArchives, tr])

  const visibleModules = useMemo(() => {
    if (activeCategory === 'all') return allModules
    return allModules.filter((m) => m.category === activeCategory)
  }, [allModules, activeCategory])

  const modeSummary =
    hasLibrary && hasArchives
      ? t.hub.bothModes
      : hasLibrary
        ? t.hub.librarianMode
        : hasArchives
          ? t.hub.archivistMode
          : t.hub.utilitiesOnly

  return (
    <div className="space-y-6 pb-8">
      {/* Compact Gold-Bordered Status Summary Bar (No duplicated Panduan / Kelola Modul) */}
      <section className="la-panel-gold flex flex-wrap items-center gap-x-8 gap-y-3 rounded-2xl px-5 py-4">
        <div>
          <div className="text-[11px] font-medium text-[var(--la-ink-muted)]">
            {t.hub.activeMode}
          </div>
          <div className="mt-0.5 text-sm font-semibold text-[var(--la-accent)]">{modeSummary}</div>
        </div>

        <div className="hidden h-7 w-px bg-[var(--la-border)] sm:block" />

        <div>
          <div className="text-[11px] font-medium text-[var(--la-ink-muted)]">
            {t.hub.bookCatalog}
          </div>
          <div className="mt-0.5 font-mono text-sm font-semibold text-[var(--la-ink)] tabular-nums">
            {dbInfo?.booksCount ?? 0}{' '}
            <span className="font-sans text-xs font-normal text-[var(--la-ink-secondary)]">
              {t.hub.titlesUnit}
            </span>
          </div>
        </div>

        <div className="hidden h-7 w-px bg-[var(--la-border)] sm:block" />

        <div>
          <div className="text-[11px] font-medium text-[var(--la-ink-muted)]">
            {t.hub.archiveFiles}
          </div>
          <div className="mt-0.5 font-mono text-sm font-semibold text-[var(--la-ink)] tabular-nums">
            {dbInfo?.archivesCount ?? 0}{' '}
            <span className="font-sans text-xs font-normal text-[var(--la-ink-secondary)]">
              {t.hub.filesUnit}
            </span>
          </div>
        </div>
      </section>

      {/* JRA Tracker Summary Strip (when Archivist module is active & has archives) */}
      {hasArchives && archivesList.length > 0 && (
        <section className="la-panel overflow-hidden rounded-2xl">
          <div className="flex items-center justify-between border-b border-[var(--la-border)] px-5 py-3">
            <div className="flex items-center gap-2">
              <CalendarClock className="h-4 w-4 text-[var(--la-accent)]" />
              <h2 className="text-xs font-semibold text-[var(--la-ink)]">
                {tr(
                  `JRA Tracker Tahun ${new Date().getFullYear()}`,
                  `JRA Tracker ${new Date().getFullYear()}`
                )}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setRoute('archives-list')}
              className="text-xs font-medium text-[var(--la-accent)] hover:underline"
            >
              {tr('Kelola Usul Musnah/Serah →', 'Manage Disposal/Transfer →')}
            </button>
          </div>
          <div className="grid divide-y divide-[var(--la-border)] sm:grid-cols-4 sm:divide-x sm:divide-y-0">
            <button
              type="button"
              onClick={() => setRoute('archives-list')}
              className="px-4 py-3 text-left transition-colors hover:bg-[var(--la-surface-subtle)]/60"
            >
              <div className="text-[11px] text-[var(--la-ink-muted)]">
                {tr('Arsip Aktif', 'Active Archives')}
              </div>
              <div className="mt-0.5 font-mono text-lg font-bold text-emerald-600 tabular-nums dark:text-emerald-400">
                {jraSummary.aktif}
              </div>
            </button>
            <button
              type="button"
              onClick={() => setRoute('archives-list')}
              className="px-4 py-3 text-left transition-colors hover:bg-[var(--la-surface-subtle)]/60"
            >
              <div className="text-[11px] text-[var(--la-ink-muted)]">
                {tr('Masa Inaktif', 'Inactive Period')}{' '}
                {jraSummary.inaktifThisYear > 0 && (
                  <span className="font-semibold text-amber-600 dark:text-amber-400">
                    {tr(
                      `(+${jraSummary.inaktifThisYear} thn ini)`,
                      `(+${jraSummary.inaktifThisYear} this yr)`
                    )}
                  </span>
                )}
              </div>
              <div className="mt-0.5 font-mono text-lg font-bold text-amber-600 tabular-nums dark:text-amber-400">
                {jraSummary.inaktifTotal}
              </div>
            </button>
            <button
              type="button"
              onClick={() => setRoute('archives-list')}
              className="px-4 py-3 text-left transition-colors hover:bg-[var(--la-surface-subtle)]/60"
            >
              <div className="text-[11px] text-[var(--la-ink-muted)]">
                {tr('Siap Usul Musnah', 'Ready for Disposal')}
              </div>
              <div className="mt-0.5 font-mono text-lg font-bold text-rose-600 tabular-nums dark:text-rose-400">
                {jraSummary.usulMusnah}
              </div>
            </button>
            <button
              type="button"
              onClick={() => setRoute('archives-list')}
              className="px-4 py-3 text-left transition-colors hover:bg-[var(--la-surface-subtle)]/60"
            >
              <div className="text-[11px] text-[var(--la-ink-muted)]">
                {tr('Usul Serah / Dinilai Kembali', 'Transfer / Re-evaluate')}
              </div>
              <div className="mt-0.5 font-mono text-lg font-bold text-sky-600 tabular-nums dark:text-sky-400">
                {jraSummary.usulSerah + jraSummary.dinilaiKembali}
              </div>
            </button>
          </div>
        </section>
      )}

      {/* Category Filter Tabs + Grid/List View Toggle */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="la-panel inline-flex items-center gap-1 overflow-x-auto rounded-xl p-1">
          {categoryTabs.map((tabItem) => {
            const active = activeCategory === tabItem.key
            return (
              <button
                key={tabItem.key}
                type="button"
                onClick={() => setActiveCategory(tabItem.key)}
                className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-all"
                style={
                  active
                    ? {
                        backgroundColor: 'var(--la-accent-soft)',
                        color: 'var(--la-accent)',
                        border: '1px solid var(--la-border-gold)'
                      }
                    : {
                        color: 'var(--la-ink-secondary)',
                        border: '1px solid transparent'
                      }
                }
              >
                <span>{tabItem.label}</span>
                <span className="font-mono text-[10px] opacity-75">({tabItem.count})</span>
              </button>
            )
          })}
        </div>

        <div className="la-panel inline-flex items-center self-start rounded-xl p-1 sm:self-auto">
          <button
            type="button"
            onClick={() => setViewMode('grid')}
            title={tr('Tampilan Grid 3 Kolom', '3-Column Grid View')}
            className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-all"
            style={
              viewMode === 'grid'
                ? { backgroundColor: 'var(--la-accent-soft)', color: 'var(--la-accent)' }
                : { color: 'var(--la-ink-secondary)' }
            }
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Grid</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('list')}
            title={tr('Tampilan Daftar Ringkas', 'Compact List View')}
            className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-all"
            style={
              viewMode === 'list'
                ? { backgroundColor: 'var(--la-accent-soft)', color: 'var(--la-accent)' }
                : { color: 'var(--la-ink-secondary)' }
            }
          >
            <List className="h-3.5 w-3.5" />
            <span className="hidden md:inline">{tr('Daftar', 'List')}</span>
          </button>
        </div>
      </div>

      {/* 3-Column Module Grid or Compact List */}
      {viewMode === 'grid' ? (
        <section className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {visibleModules.map((mod) => {
            const Icon = mod.icon
            return (
              <button
                key={mod.route}
                type="button"
                onClick={() => setRoute(mod.route)}
                className="la-module-card group relative flex flex-col justify-between rounded-2xl p-5 text-left"
              >
                <div className="la-hover-arrow absolute top-4 right-4 text-[var(--la-accent)]">
                  <ArrowUpRight className="h-4 w-4" />
                </div>

                <div>
                  <div
                    className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl text-[var(--la-accent)]"
                    style={{
                      backgroundColor: 'var(--la-accent-soft)',
                      border: '1px solid var(--la-border-gold)'
                    }}
                  >
                    <Icon className="h-4.5 w-4.5" />
                  </div>

                  <h3 className="pr-6 text-sm font-semibold leading-snug tracking-tight text-[var(--la-ink)]">
                    {mod.title}
                  </h3>
                  <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[var(--la-ink-secondary)]">
                    {mod.description}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-[var(--la-border)] pt-3">
                  <span className="rounded-md bg-[var(--la-surface-subtle)] px-2 py-0.5 font-mono text-[10px] text-[var(--la-ink-muted)]">
                    {mod.outputHint}
                  </span>
                  <span className="text-[10px] font-medium tracking-wider text-[var(--la-ink-muted)] uppercase">
                    {mod.categoryLabel}
                  </span>
                </div>
              </button>
            )
          })}
        </section>
      ) : (
        <section className="flex flex-col gap-2.5">
          {visibleModules.map((mod) => {
            const Icon = mod.icon
            return (
              <button
                key={mod.route}
                type="button"
                onClick={() => setRoute(mod.route)}
                className="la-module-card group relative flex items-center justify-between gap-4 rounded-xl px-4 py-3.5 text-left"
              >
                <div className="flex min-w-0 items-center gap-3.5">
                  <div
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[var(--la-accent)]"
                    style={{
                      backgroundColor: 'var(--la-accent-soft)',
                      border: '1px solid var(--la-border-gold)'
                    }}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="truncate text-sm font-semibold text-[var(--la-ink)]">
                        {mod.title}
                      </h3>
                      <span className="rounded-md bg-[var(--la-surface-subtle)] px-2 py-0.5 font-mono text-[10px] text-[var(--la-ink-muted)]">
                        {mod.outputHint}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-xs text-[var(--la-ink-secondary)]">
                      {mod.description}
                    </p>
                  </div>
                </div>
                <ArrowRight className="la-hover-arrow h-4 w-4 shrink-0 text-[var(--la-accent)]" />
              </button>
            )
          })}
        </section>
      )}
    </div>
  )
}

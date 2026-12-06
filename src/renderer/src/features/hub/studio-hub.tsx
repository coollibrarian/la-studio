import type { ComponentType } from 'react'
import { ArrowRight } from 'lucide-react'
import type { RouteId } from '../../../../shared/types'
import {
  IconArchiveBox,
  IconArchiveFolder,
  IconBatchRename,
  IconCatalogBook,
  IconModules,
  IconSpineBarcode
} from '../../components/ui/studio-icons'
import { useAppStore } from '../../stores/use-app-store'
import { cn } from '../../utils/cn'
import { useI18n } from '../../utils/i18n'

interface ToolEntry {
  route: RouteId
  title: string
  description: string
  outputHint: string
  icon: ComponentType<{ className?: string }>
}

interface WorkbenchSection {
  id: 'library' | 'archives' | 'utility'
  title: string
  subtitle: string
  accentBg: string
  accentText: string
  items: ToolEntry[]
}

const LIBRARY_SECTION: WorkbenchSection = {
  id: 'library',
  title: 'Modul Pustakawan',
  subtitle: 'Pengolahan Koleksi Perpustakaan & Integrasi SLiMS',
  accentBg: 'bg-[var(--la-library-soft)]',
  accentText: 'text-[var(--la-library)]',
  items: [
    {
      route: 'library-catalog',
      title: 'Katalog Cepat & Ekspor SLiMS',
      description: 'Tarik metadata buku via ISBN atau input manual, simpan lokal, ekspor CSV SLiMS 9 & Excel.',
      outputHint: 'CSV SLiMS / Excel',
      icon: IconCatalogBook
    },
    {
      route: 'library-labels',
      title: 'Generator Nomor Panggil & Label',
      description: 'Panduan 100 Divisi DDC + kelas populer, susun Call Number, cetak stiker punggung & barcode.',
      outputHint: 'PDF A4 + Code-39',
      icon: IconSpineBarcode
    }
  ]
}

const ARCHIVES_SECTION: WorkbenchSection = {
  id: 'archives',
  title: 'Modul Arsiparis',
  subtitle: 'Pemberkasan Arsip Instansi & Jadwal Retensi',
  accentBg: 'bg-[var(--la-archives-soft)]',
  accentText: 'text-[var(--la-archives)]',
  items: [
    {
      route: 'archives-list',
      title: 'Daftar Arsip & Kalkulator JRA',
      description: 'Catat berkas arsip, pantau status Aktif / Inaktif / Usul Musnah otomatis, ekspor laporan.',
      outputHint: 'Excel CSV / PDF A4',
      icon: IconArchiveFolder
    },
    {
      route: 'archives-labels',
      title: 'Cetak Label Boks & Map Arsip',
      description: 'Kelompokkan berkas per Nomor Boks secara otomatis dan cetak stiker kardus boks serta map.',
      outputHint: 'PDF Siap Tempel',
      icon: IconArchiveBox
    }
  ]
}

const UTILITY_SECTION: WorkbenchSection = {
  id: 'utility',
  title: 'Utilitas Studio',
  subtitle: 'Alat bantu pengolahan file lintas bidang',
  accentBg: 'bg-[var(--la-utility-soft)]',
  accentText: 'text-[var(--la-utility)]',
  items: [
    {
      route: 'renamer',
      title: 'Batch File Renamer',
      description: 'Rapikan nama ratusan file scan surat PDF atau koleksi e-book dengan pola kustom & Undo aman.',
      outputHint: 'Rename Massal + Undo',
      icon: IconBatchRename
    }
  ]
}

export function StudioHub(): React.JSX.Element {
  const { settings, dbInfo, setRoute } = useAppStore()
  const t = useI18n()
  const hasLibrary = settings.enabledModules.includes('library')
  const hasArchives = settings.enabledModules.includes('archives')

  const sections: WorkbenchSection[] = [
    ...(hasLibrary ? [LIBRARY_SECTION] : []),
    ...(hasArchives ? [ARCHIVES_SECTION] : []),
    UTILITY_SECTION
  ]

  const modeSummary =
    hasLibrary && hasArchives
      ? t.hub.bothModes
      : hasLibrary
        ? t.hub.librarianMode
        : hasArchives
          ? t.hub.archivistMode
          : t.hub.utilitiesOnly

  return (
    <div className="space-y-6">
      {/* Compact Catalog Index Status Strip (replaces generic 3-card hero metrics) */}
      <section className="la-panel flex flex-col justify-between gap-4 rounded-xl px-5 py-4 sm:flex-row sm:items-center">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <div>
            <div className="text-[11px] font-medium text-[var(--la-ink-muted)]">
              {t.hub.activeMode}
            </div>
            <div className="mt-0.5 text-sm font-semibold text-[var(--la-ink)]">{modeSummary}</div>
          </div>

          <div className="hidden h-7 w-px bg-[var(--la-border)] sm:block" />

          <div className="flex items-center gap-6">
            <div>
              <div className="text-[11px] font-medium text-[var(--la-ink-muted)]">
                {t.hub.bookCatalog}
              </div>
              <div className="mt-0.5 font-mono text-sm font-semibold text-[var(--la-ink)] tabular-nums">
                {dbInfo?.booksCount ?? 0}{' '}
                <span className="font-sans text-xs font-normal text-[var(--la-ink-muted)]">
                  {t.hub.titlesUnit}
                </span>
              </div>
            </div>

            <div>
              <div className="text-[11px] font-medium text-[var(--la-ink-muted)]">
                {t.hub.archiveFiles}
              </div>
              <div className="mt-0.5 font-mono text-sm font-semibold text-[var(--la-ink)] tabular-nums">
                {dbInfo?.archivesCount ?? 0}{' '}
                <span className="font-sans text-xs font-normal text-[var(--la-ink-muted)]">
                  {t.hub.filesUnit}
                </span>
              </div>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setRoute('modules')}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[var(--la-border)] bg-[var(--la-surface-subtle)] px-3 py-1.5 text-xs font-medium text-[var(--la-ink-secondary)] transition-colors hover:border-[var(--la-border-strong)] hover:text-[var(--la-ink)]"
        >
          <IconModules className="h-3.5 w-3.5" />
          {t.hub.manageModules}
        </button>
      </section>

      {/* Structured Workbench Directory Sections */}
      <div className="space-y-6">
        {sections.map((section) => (
          <section key={section.id} className="space-y-2.5">
            <div className="flex items-baseline justify-between px-0.5">
              <div>
                <h2 className="text-sm font-semibold tracking-[-0.01em] text-[var(--la-ink)]">
                  {section.title}
                </h2>
                <p className="text-xs text-[var(--la-ink-muted)]">{section.subtitle}</p>
              </div>
            </div>

            <div className="la-panel divide-y divide-[var(--la-border)] overflow-hidden rounded-xl">
              {section.items.map((tool) => {
                const Icon = tool.icon
                return (
                  <button
                    key={tool.route}
                    type="button"
                    onClick={() => setRoute(tool.route)}
                    className="la-press-3d group flex w-full items-center gap-4 px-5 py-4 text-left hover:bg-[var(--la-surface-subtle)]/70"
                  >
                    <div
                      className={cn(
                        'flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[var(--la-border)] bg-[var(--la-surface-subtle)]',
                        section.accentText
                      )}
                    >
                      <Icon className="h-5 w-5" />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-[var(--la-ink)] group-hover:text-[var(--la-accent)]">
                          {tool.title}
                        </span>
                        <span className="rounded border border-[var(--la-border)] bg-[var(--la-surface-subtle)] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[var(--la-ink-muted)]">
                          {tool.outputHint}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-[var(--la-ink-secondary)]">
                        {tool.description}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-1 text-xs font-medium text-[var(--la-ink-muted)] transition-colors group-hover:text-[var(--la-ink)]">
                      <span className="hidden sm:inline">{t.hub.open}</span>
                      <ArrowRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5" />
                    </div>
                  </button>
                )
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  )
}

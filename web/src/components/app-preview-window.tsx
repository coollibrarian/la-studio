'use client'

import { useState, type ComponentType } from 'react'
import {
  Archive,
  ArrowDownToLine,
  BarChart3,
  BookOpen,
  BookUser,
  Boxes,
  ChevronDown,
  ClipboardCheck,
  Download,
  FileOutput,
  FileStack,
  FolderKanban,
  FolderSync,
  LayoutGrid,
  Lock,
  Map,
  Menu,
  Printer,
  Search,
  Settings,
  SlidersHorizontal,
  TextCursorInput,
  X
} from 'lucide-react'
import type { Lang, SiteCopy } from '@/lib/i18n'
import { Tilt3D } from '@/components/tilt-3d'
import { PreviewScreens } from '@/components/preview/preview-screens'
import type { PreviewRouteId } from '@/components/preview/preview-data'

interface AppPreviewWindowProps {
  lang: Lang
  copy: SiteCopy['hero']['previewTabs']
  version: string
  installerUrl?: string
}

interface NavItem {
  id: PreviewRouteId
  labelId: string
  labelEn: string
  icon: ComponentType<{ className?: string }>
}

interface NavGroup {
  key: 'library' | 'archives' | 'utilities'
  titleId: string
  titleEn: string
  accent: string
  items: NavItem[]
}

interface GateAction {
  title: string
  description: string
}

const WORKSPACES = [
  { id: 'Perpustakaan & Arsip Pusat', en: 'Central Library & Archives' },
  { id: 'Unit Kearsipan II (Inaktif)', en: 'Records Unit II (Inactive)' }
]

export function AppPreviewWindow({ lang, version, installerUrl }: AppPreviewWindowProps) {
  const [activeRoute, setActiveRoute] = useState<PreviewRouteId>('hub')
  const [workspaceIdx, setWorkspaceIdx] = useState(0)
  const [searchQuery, setSearchQuery] = useState('')
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [gateAction, setGateAction] = useState<GateAction | null>(null)
  const [openGroups, setOpenGroups] = useState({
    library: true,
    archives: true,
    utilities: true
  })
  const [enabledModules, setEnabledModules] = useState({
    library: true,
    archives: true,
    circulation: true
  })

  const navGroups: NavGroup[] = []

  if (enabledModules.library) {
    const libItems: NavItem[] = [
      { id: 'library-catalog', labelId: 'Katalog Buku', labelEn: 'Book Catalog', icon: BookOpen },
      { id: 'library-labels', labelId: 'Label & Barcode', labelEn: 'Spine & Barcodes', icon: Printer },
      { id: 'library-stock-opname', labelId: 'Stock Opname', labelEn: 'Stock Opname', icon: ClipboardCheck },
      ...(enabledModules.circulation
        ? [{ id: 'library-circulation' as PreviewRouteId, labelId: 'Sirkulasi & Anggota', labelEn: 'Circulation', icon: BookUser }]
        : []),
      { id: 'library-stats', labelId: 'Statistik & Akreditasi', labelEn: 'DDC Statistics', icon: BarChart3 }
    ]
    navGroups.push({
      key: 'library',
      titleId: 'Pustakawan',
      titleEn: 'Librarian',
      accent: 'var(--la-library)',
      items: libItems
    })
  }

  if (enabledModules.archives) {
    navGroups.push({
      key: 'archives',
      titleId: 'Arsiparis',
      titleEn: 'Archivist',
      accent: 'var(--la-archives)',
      items: [
        { id: 'archives-list', labelId: 'Daftar Arsip & JRA', labelEn: 'Archives & JRA', icon: Archive },
        { id: 'archives-labels', labelId: 'Label Boks & Map', labelEn: 'Box & Folder Labels', icon: Boxes },
        { id: 'archives-loans', labelId: 'Bon Pinjam (Out-Card)', labelEn: 'Out-Card Loans', icon: FileOutput },
        { id: 'archives-depot', labelId: 'Peta Rak Depot', labelEn: 'Depot Rack Map', icon: Map }
      ]
    })
  }

  navGroups.push({
    key: 'utilities',
    titleId: 'Utilitas',
    titleEn: 'Utilities',
    accent: 'var(--la-utility)',
    items: [
      { id: 'renamer', labelId: 'Batch File Renamer', labelEn: 'Batch Renamer', icon: TextCursorInput },
      { id: 'pdf-toolkit', labelId: 'PDF Toolkit & OCR', labelEn: 'PDF Toolkit & OCR', icon: FileStack },
      { id: 'team-sync', labelId: 'Sinkronisasi Tim', labelEn: 'Team Sync v2.0', icon: FolderSync }
    ]
  })

  const toggleModule = (key: 'library' | 'archives' | 'circulation') => {
    setEnabledModules((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  const triggerGate = (titleId: string, titleEn: string) => {
    setGateAction({
      title: lang === 'id' ? titleId : titleEn,
      description:
        lang === 'id'
          ? 'Anda sedang mencoba pratinjau interaktif LA Studio di web. Untuk mengeksekusi fitur ini secara penuh (menyimpan ke SQLite lokal, cetak PDF/Thermal, ekspor SLiMS/SRIKANDI, OCR offline, dan akses file lokal), silakan unduh aplikasi desktop LA Studio.'
          : 'You are exploring the interactive LA Studio web preview. To execute this feature with local SQLite storage, PDF/Thermal printing, SLiMS/SRIKANDI export, offline OCR, and local file access, download the LA Studio desktop app.'
    })
  }

  const navigateTo = (route: PreviewRouteId) => {
    setActiveRoute(route)
    setMobileMenuOpen(false)
    setGateAction(null)
  }

  return (
    <div className="w-full">
      {/* Subtle Live Hint */}
      <div className="mb-3 flex flex-wrap items-center justify-center gap-2 text-center font-mono-data text-[11px]" style={{ color: 'var(--la-ink-muted)' }}>
        <span>
          {lang === 'id'
            ? 'Pratinjau interaktif aplikasi: buka 14 menu di sidebar kiri, klik baris data, atau coba tombol aksi.'
            : 'Interactive app preview: open all 14 sidebar screens, select records, or try any action button.'}
        </span>
      </div>

      {/* 3D Interactive Authentic LA Studio Desktop Shell */}
      <Tilt3D maxTilt={gateAction ? 0 : 2.8} perspective={1500} className="rounded-2xl">
        <div
          className="relative overflow-hidden rounded-2xl border text-left"
          style={{
            borderColor: 'var(--la-border-strong)',
            backgroundColor: 'var(--la-surface)',
            boxShadow: 'var(--la-shadow-window)',
            transformStyle: 'preserve-3d'
          }}
        >
          {/* App Top Titlebar */}
          <div
            className="flex flex-wrap items-center justify-between gap-2 border-b px-3.5 py-2.5 sm:px-4"
            style={{
              borderColor: 'var(--la-border)',
              backgroundColor: 'var(--la-surface-subtle)'
            }}
          >
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setMobileMenuOpen((v) => !v)}
                aria-label="Toggle preview menu"
                className="inline-flex h-7 w-7 items-center justify-center rounded-md border md:hidden cursor-pointer"
                style={{ borderColor: 'var(--la-border)', color: 'var(--la-ink)' }}
              >
                {mobileMenuOpen ? <X className="h-3.5 w-3.5" /> : <Menu className="h-3.5 w-3.5" />}
              </button>
              <span className="hidden h-2.5 w-2.5 rounded-full bg-zinc-500/40 sm:inline-block" />
              <span className="hidden h-2.5 w-2.5 rounded-full bg-zinc-500/40 sm:inline-block" />
              <span className="hidden h-2.5 w-2.5 rounded-full bg-zinc-500/40 sm:inline-block" />
              <img
                src="/logo.png"
                alt="LA Studio"
                width={18}
                height={18}
                className="ml-1 h-4.5 w-4.5 rounded object-cover"
              />
              <span className="text-sm font-extrabold tracking-tight" style={{ color: 'var(--la-accent)' }}>
                LA Studio
              </span>
              <span className="font-mono-data text-[10px]" style={{ color: 'var(--la-ink-muted)' }}>
                {version}
              </span>
              <span
                className="font-mono-data rounded border px-1.5 py-0.5 text-[10px]"
                style={{
                  borderColor: 'var(--la-border-gold)',
                  backgroundColor: 'var(--la-accent-soft)',
                  color: 'var(--la-accent)'
                }}
              >
                {lang === 'id' ? 'Live Preview' : 'Live Preview'}
              </span>
            </div>

            <label
              className="flex w-full items-center gap-2 rounded-md border px-2.5 py-1 text-xs sm:w-60"
              style={{
                borderColor: 'var(--la-border)',
                backgroundColor: 'var(--la-surface)',
                color: 'var(--la-ink-muted)'
              }}
            >
              <Search className="h-3.5 w-3.5 shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={lang === 'id' ? 'Cari buku / arsip...' : 'Search books / archives...'}
                className="w-full bg-transparent text-xs outline-none placeholder:text-[var(--la-ink-muted)]"
                style={{ color: 'var(--la-ink)' }}
              />
              {searchQuery && (
                <button type="button" onClick={() => setSearchQuery('')} className="cursor-pointer">
                  <X className="h-3 w-3" />
                </button>
              )}
            </label>
          </div>

          {/* Mobile Drawer Menu */}
          {mobileMenuOpen && (
            <div
              className="border-b p-3 md:hidden"
              style={{ borderColor: 'var(--la-border)', backgroundColor: 'var(--la-canvas)' }}
            >
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => navigateTo('hub')}
                  className="rounded-lg border px-2.5 py-1.5 text-xs font-medium cursor-pointer"
                  style={{
                    borderColor: activeRoute === 'hub' ? 'var(--la-accent)' : 'var(--la-border)',
                    backgroundColor: activeRoute === 'hub' ? 'var(--la-accent-soft)' : 'var(--la-surface)',
                    color: 'var(--la-ink)'
                  }}
                >
                  Studio Hub
                </button>
                {navGroups.flatMap((g) => g.items).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigateTo(item.id)}
                    className="rounded-lg border px-2.5 py-1.5 text-xs font-medium cursor-pointer"
                    style={{
                      borderColor: activeRoute === item.id ? 'var(--la-accent)' : 'var(--la-border)',
                      backgroundColor: activeRoute === item.id ? 'var(--la-accent-soft)' : 'var(--la-surface)',
                      color: 'var(--la-ink)'
                    }}
                  >
                    {lang === 'id' ? item.labelId : item.labelEn}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => navigateTo('modules')}
                  className="rounded-lg border px-2.5 py-1.5 text-xs font-medium cursor-pointer"
                  style={{ borderColor: 'var(--la-border)', backgroundColor: 'var(--la-surface)', color: 'var(--la-ink)' }}
                >
                  {lang === 'id' ? 'Kelola Modul' : 'Modules'}
                </button>
                <button
                  type="button"
                  onClick={() => navigateTo('settings')}
                  className="rounded-lg border px-2.5 py-1.5 text-xs font-medium cursor-pointer"
                  style={{ borderColor: 'var(--la-border)', backgroundColor: 'var(--la-surface)', color: 'var(--la-ink)' }}
                >
                  {lang === 'id' ? 'Pengaturan' : 'Settings'}
                </button>
              </div>
            </div>
          )}

          {/* Desktop App Body: Authentic Collapsible Accordion Sidebar + Main Workspace */}
          <div className="grid min-h-[470px] grid-cols-1 md:grid-cols-[236px_1fr]">
            <aside
              className="hidden border-r p-3 md:flex md:flex-col md:justify-between"
              style={{ borderColor: 'var(--la-border)', backgroundColor: 'var(--la-canvas)' }}
            >
              <div className="space-y-3">
                {/* Workspace Switcher */}
                <button
                  type="button"
                  onClick={() => setWorkspaceIdx((i) => (i + 1) % WORKSPACES.length)}
                  title={lang === 'id' ? 'Klik untuk ganti workspace' : 'Click to switch workspace'}
                  className="flex w-full items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-left text-xs font-medium transition-colors hover:border-[var(--la-border-gold)] cursor-pointer"
                  style={{ borderColor: 'var(--la-border)', backgroundColor: 'var(--la-surface)', color: 'var(--la-ink)' }}
                >
                  <span className="flex items-center gap-2 truncate">
                    <FolderKanban className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--la-accent)' }} />
                    <span className="truncate">{WORKSPACES[workspaceIdx][lang]}</span>
                  </span>
                  <ChevronDown className="h-3 w-3 shrink-0" style={{ color: 'var(--la-ink-muted)' }} />
                </button>

                {/* Studio Hub */}
                <button
                  type="button"
                  onClick={() => navigateTo('hub')}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium transition-colors cursor-pointer"
                  style={{
                    backgroundColor: activeRoute === 'hub' ? 'var(--la-accent-soft)' : 'transparent',
                    color: activeRoute === 'hub' ? 'var(--la-accent)' : 'var(--la-ink-secondary)',
                    border: activeRoute === 'hub' ? '1px solid var(--la-border-gold)' : '1px solid transparent'
                  }}
                >
                  <LayoutGrid className="h-3.5 w-3.5 shrink-0" />
                  <span>Studio Hub</span>
                </button>

                {/* Accordion Groups matching real LA Studio Sidebar */}
                <div className="space-y-2.5">
                  {navGroups.map((group) => {
                    const isOpen = openGroups[group.key]
                    return (
                      <div key={group.key}>
                        <button
                          type="button"
                          onClick={() => setOpenGroups((prev) => ({ ...prev, [group.key]: !prev[group.key] }))}
                          className="flex w-full items-center justify-between px-2 py-1 text-[10px] font-semibold uppercase tracking-wider cursor-pointer"
                          style={{ color: 'var(--la-ink-muted)' }}
                        >
                          <span>{lang === 'id' ? group.titleId : group.titleEn}</span>
                          <ChevronDown
                            className="h-3 w-3 transition-transform"
                            style={{ transform: isOpen ? 'rotate(0deg)' : 'rotate(-90deg)' }}
                          />
                        </button>
                        {isOpen && (
                          <div className="mt-1 space-y-0.5">
                            {group.items.map((item) => {
                              const Icon = item.icon
                              const isActive = activeRoute === item.id
                              return (
                                <button
                                  key={item.id}
                                  type="button"
                                  onClick={() => navigateTo(item.id)}
                                  className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium transition-colors cursor-pointer hover:bg-[var(--la-surface-hover)]"
                                  style={{
                                    backgroundColor: isActive ? 'var(--la-surface)' : 'transparent',
                                    color: isActive ? 'var(--la-ink)' : 'var(--la-ink-secondary)',
                                    border: isActive ? '1px solid var(--la-border)' : '1px solid transparent'
                                  }}
                                >
                                  <Icon className="h-3.5 w-3.5 shrink-0" />
                                  <span className="truncate">{lang === 'id' ? item.labelId : item.labelEn}</span>
                                </button>
                              )
                            })}
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>

              {/* Bottom Controls: Kelola Modul & Pengaturan */}
              <div className="mt-4 space-y-0.5 border-t pt-3" style={{ borderColor: 'var(--la-border)' }}>
                {[
                  { id: 'modules' as PreviewRouteId, labelId: 'Kelola Modul', labelEn: 'Manage Modules', icon: SlidersHorizontal },
                  { id: 'settings' as PreviewRouteId, labelId: 'Pengaturan', labelEn: 'Settings', icon: Settings }
                ].map((item) => {
                  const Icon = item.icon
                  const isActive = activeRoute === item.id
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => navigateTo(item.id)}
                      className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium transition-colors cursor-pointer"
                      style={{
                        backgroundColor: isActive ? 'var(--la-surface)' : 'transparent',
                        color: isActive ? 'var(--la-ink)' : 'var(--la-ink-secondary)'
                      }}
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0" />
                      <span>{lang === 'id' ? item.labelId : item.labelEn}</span>
                    </button>
                  )
                })}
              </div>
            </aside>

            {/* Main Interactive Workspace */}
            <div key={activeRoute} className="animate-stage-reveal p-4 sm:p-6">
              <PreviewScreens
                route={activeRoute}
                lang={lang}
                searchQuery={searchQuery}
                enabledModules={enabledModules}
                onToggleModule={toggleModule}
                onNavigate={navigateTo}
                onTriggerGate={triggerGate}
              />
            </div>
          </div>

          {/* Execution Gate Dialog inside the App Window */}
          {gateAction && (
            <div
              role="dialog"
              aria-modal="true"
              aria-label={gateAction.title}
              className="animate-stage-reveal absolute inset-0 z-20 flex items-center justify-center p-4 backdrop-blur-sm"
              style={{ backgroundColor: 'color-mix(in srgb, var(--la-canvas) 84%, transparent)' }}
            >
              <div
                className="w-full max-w-md rounded-2xl border p-6 text-left"
                style={{
                  borderColor: 'var(--la-border-gold-strong)',
                  backgroundColor: 'var(--la-surface)',
                  boxShadow: 'var(--la-shadow-window)'
                }}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border"
                      style={{
                        borderColor: 'var(--la-border-gold)',
                        backgroundColor: 'var(--la-accent-soft)',
                        color: 'var(--la-accent)'
                      }}
                    >
                      <Lock className="h-4 w-4" />
                    </div>
                    <div>
                      <div className="font-mono-data text-[11px]" style={{ color: 'var(--la-accent)' }}>
                        {lang === 'id' ? 'Eksekusi Penuh di Aplikasi Desktop' : 'Full Execution in Desktop App'}
                      </div>
                      <h3 className="text-base font-semibold" style={{ color: 'var(--la-ink)' }}>
                        {gateAction.title}
                      </h3>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setGateAction(null)}
                    aria-label={lang === 'id' ? 'Tutup' : 'Close'}
                    className="rounded-lg p-1.5 transition-colors cursor-pointer hover:bg-[var(--la-surface-subtle)]"
                    style={{ color: 'var(--la-ink-muted)' }}
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <p className="mt-3 text-sm leading-relaxed" style={{ color: 'var(--la-ink-secondary)' }}>
                  {gateAction.description}
                </p>

                <div className="mt-5 flex flex-wrap items-center gap-2.5">
                  <a
                    href={installerUrl || '#download'}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition-opacity hover:opacity-90 sm:text-sm"
                    style={{ backgroundColor: 'var(--la-accent)', color: 'var(--la-accent-ink)' }}
                  >
                    <Download className="h-4 w-4" />
                    <span>
                      {lang === 'id' ? `Unduh LA Studio ${version}` : `Download LA Studio ${version}`}
                    </span>
                  </a>
                  <a
                    href="#download"
                    onClick={() => setGateAction(null)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border px-3.5 py-2.5 text-xs font-medium transition-colors hover:border-[var(--la-border-gold)] sm:text-sm"
                    style={{
                      borderColor: 'var(--la-border-strong)',
                      backgroundColor: 'var(--la-canvas)',
                      color: 'var(--la-ink)'
                    }}
                  >
                    <ArrowDownToLine className="h-3.5 w-3.5" />
                    <span>{lang === 'id' ? 'Installer / Portable' : 'Installer / Portable'}</span>
                  </a>
                </div>
              </div>
            </div>
          )}
        </div>
      </Tilt3D>
    </div>
  )
}

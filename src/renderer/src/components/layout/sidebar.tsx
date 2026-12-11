import { useMemo, useState, type ComponentType } from 'react'
import { ChevronDown, ChevronUp, PanelLeftClose, PanelLeftOpen } from 'lucide-react'
import type { RouteId } from '../../../../shared/types'
import laStudioLogo from '../../assets/la-studio-logo.png'
import sidebarBgDark from '../../assets/sidebar-bg-dark.jpg'
import sidebarBgLight from '../../assets/sidebar-bg-light.jpg'
import { useAppStore } from '../../stores/use-app-store'
import { cn } from '../../utils/cn'
import { useI18n, useLang } from '../../utils/i18n'
import {
  SidebarIconArchiveBox,
  SidebarIconArchiveLoans,
  SidebarIconArchives,
  SidebarIconCatalog,
  SidebarIconCirculation,
  SidebarIconDepot,
  SidebarIconGuide,
  SidebarIconHub,
  SidebarIconLabels,
  SidebarIconModules,
  SidebarIconPdf,
  SidebarIconRenamer,
  SidebarIconSettings,
  SidebarIconStats,
  SidebarIconStockOpname,
  SidebarIconSync
} from '../ui/sidebar-icons'

interface NavItem {
  id: RouteId
  label: string
  icon: ComponentType<{ className?: string }>
}

interface AccordionGroup {
  key: 'library' | 'archives' | 'utilities'
  title: string
  items: NavItem[]
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'LA'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

export function Sidebar(): React.JSX.Element {
  const {
    settings,
    workspacesState,
    activeRoute,
    setRoute,
    setGuideOpen,
    toggleSidebar,
    switchActiveWorkspace
  } = useAppStore()
  const t = useI18n()
  const { tr } = useLang()

  const [openAccordions, setOpenAccordions] = useState<Record<AccordionGroup['key'], boolean>>({
    library: true,
    archives: true,
    utilities: true
  })

  // Footer menu (Manage Modules, Settings, Guide) starts collapsed so only Profile + upward toggle is shown
  const [footerMenuOpen, setFooterMenuOpen] = useState(false)

  const collapsed = settings.sidebarCollapsed
  const hasLibrary = settings.enabledModules.includes('library')
  const hasArchives = settings.enabledModules.includes('archives')

  const accordionGroups = useMemo<AccordionGroup[]>(() => {
    const groups: AccordionGroup[] = []

    if (hasLibrary) {
      const libraryItems: NavItem[] = [
        { id: 'library-catalog', label: t.nav.catalog, icon: SidebarIconCatalog },
        { id: 'library-labels', label: t.nav.bookLabels, icon: SidebarIconLabels },
        { id: 'library-stock-opname', label: t.nav.stockOpname, icon: SidebarIconStockOpname },
        { id: 'library-stats', label: t.nav.libraryStats, icon: SidebarIconStats }
      ]
      if (settings.circulationEnabled) {
        libraryItems.splice(3, 0, {
          id: 'library-circulation',
          label: t.nav.circulation,
          icon: SidebarIconCirculation
        })
      }
      groups.push({
        key: 'library',
        title: t.nav.librarian,
        items: libraryItems
      })
    }

    if (hasArchives) {
      groups.push({
        key: 'archives',
        title: t.nav.archivist,
        items: [
          { id: 'archives-list', label: t.nav.archivesList, icon: SidebarIconArchives },
          { id: 'archives-labels', label: t.nav.archiveLabels, icon: SidebarIconArchiveBox },
          { id: 'archives-loans', label: t.nav.archiveLoans, icon: SidebarIconArchiveLoans },
          { id: 'archives-depot', label: t.nav.depotMap, icon: SidebarIconDepot }
        ]
      })
    }

    groups.push({
      key: 'utilities',
      title: t.nav.utilities,
      items: [
        { id: 'renamer', label: t.nav.renamer, icon: SidebarIconRenamer },
        { id: 'pdf-toolkit', label: t.nav.pdfToolkit, icon: SidebarIconPdf },
        { id: 'team-sync', label: t.nav.teamSync, icon: SidebarIconSync }
      ]
    })

    return groups
  }, [hasLibrary, hasArchives, settings.circulationEnabled, t.nav])

  const totalModulesCount = useMemo(
    () => accordionGroups.reduce((sum, g) => sum + g.items.length, 0),
    [accordionGroups]
  )

  const toggleAccordion = (key: AccordionGroup['key']): void => {
    setOpenAccordions((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  return (
    <aside
      aria-label="Main navigation"
      className={cn(
        'relative z-20 flex h-full shrink-0 flex-col overflow-hidden border-r border-[var(--la-border)] bg-[var(--la-sidebar)] transition-[width] duration-200 ease-[cubic-bezier(0.2,0.8,0.2,1)]',
        collapsed ? 'w-[72px]' : 'w-[264px]'
      )}
    >
      {/* Ambient Sidebar Background Layers (Light Ivory & Dark Obsidian) */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
        <img
          src={sidebarBgLight}
          alt=""
          className="h-full w-full object-cover object-left-bottom opacity-100 transition-opacity duration-300 dark:opacity-0"
        />
        <img
          src={sidebarBgDark}
          alt=""
          className="absolute inset-0 h-full w-full object-cover object-left-bottom opacity-0 transition-opacity duration-300 dark:opacity-100"
        />
      </div>

      {/* Brand Header: Existing LA Logo + Larger Metallic Gold "LA Studio" */}
      <div className="relative z-10 flex h-15 shrink-0 items-center justify-between px-3.5">
        <button
          type="button"
          onClick={() => setRoute('hub')}
          className={cn(
            'flex items-center gap-3 overflow-hidden rounded-lg text-left',
            collapsed && 'mx-auto'
          )}
          title="LA Studio"
        >
          <div
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg p-1.5"
            style={{
              backgroundColor: 'var(--la-accent-soft)',
              border: '1px solid var(--la-border-gold)'
            }}
          >
            <img
              src={laStudioLogo}
              alt="Logo LA Studio"
              className="h-full w-full object-contain"
            />
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <div className="truncate text-[19px] leading-tight font-extrabold tracking-tight text-[var(--la-accent)]">
                LA Studio
              </div>
              <div
                className="truncate text-[11px] text-[var(--la-ink-muted)]"
                title={settings.institutionName || t.appSubtitleFallback}
              >
                {settings.institutionName || t.appSubtitleFallback}
              </div>
            </div>
          )}
        </button>

        {!collapsed && (
          <button
            type="button"
            onClick={() => void toggleSidebar()}
            aria-label={t.nav.collapseSidebar}
            title={t.nav.collapseSidebar}
            className="rounded-lg p-1.5 text-[var(--la-ink-muted)] transition-colors hover:bg-black/5 hover:text-[var(--la-ink)] dark:hover:bg-white/10"
          >
            <PanelLeftClose className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Expand button when sidebar is collapsed */}
      {collapsed && (
        <div className="relative z-10 flex justify-center border-b border-[var(--la-border)] pb-2.5">
          <button
            type="button"
            onClick={() => void toggleSidebar()}
            aria-label={t.nav.expandSidebar}
            title={t.nav.expandSidebar}
            className="rounded-lg p-1.5 text-[var(--la-ink-muted)] transition-colors hover:bg-black/5 hover:text-[var(--la-ink)] dark:hover:bg-white/10"
          >
            <PanelLeftOpen className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Workspace Selector */}
      {!collapsed && (
        <div className="relative z-10 border-b border-[var(--la-border)] px-3.5 pb-3.5">
          <div className="mb-1.5 flex items-center justify-between px-0.5">
            <span className="text-[10px] font-semibold tracking-wider text-[var(--la-ink-muted)] uppercase">
              {t.nav.workspace}
            </span>
            <button
              type="button"
              onClick={() => setRoute('settings')}
              className="text-[11px] font-semibold text-[var(--la-accent)] transition-opacity hover:opacity-80"
            >
              {t.nav.newWorkspaceBtn}
            </button>
          </div>
          <select
            aria-label={t.nav.selectWorkspaceAria}
            value={workspacesState.activeWorkspaceId}
            onChange={(e) => void switchActiveWorkspace(e.target.value)}
            className="w-full cursor-pointer rounded-xl border border-[var(--la-border)] bg-[var(--la-surface)] px-3 py-2 text-xs font-semibold text-[var(--la-ink)] transition-colors outline-none hover:border-[var(--la-border-gold-strong)]"
          >
            {workspacesState.workspaces.map((ws) => (
              <option key={ws.id} value={ws.id}>
                {ws.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Scrollable Navigation with Colored Flat-2D Icons & Collapsible Accordions */}
      <nav className="relative z-10 flex-1 space-y-4 overflow-y-auto px-3 py-3.5">
        {/* Primary Semua Modul / Studio Hub Item with Module Count */}
        <div>
          <button
            type="button"
            onClick={() => setRoute('hub')}
            aria-current={activeRoute === 'hub' ? 'page' : undefined}
            title={collapsed ? tr('Semua Modul', 'All Modules') : undefined}
            className={cn(
              'la-press-3d flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-[13px] font-semibold transition-all',
              collapsed && 'justify-center px-0',
              activeRoute !== 'hub' && 'hover:bg-black/5 dark:hover:bg-white/5'
            )}
            style={
              activeRoute === 'hub'
                ? {
                    backgroundColor: 'var(--la-accent-soft)',
                    color: 'var(--la-accent)',
                    border: '1px solid var(--la-border-gold)'
                  }
                : {
                    color: 'var(--la-ink)',
                    border: '1px solid transparent'
                  }
            }
          >
            <span className="flex min-w-0 items-center gap-3">
              <SidebarIconHub className="h-4.5 w-4.5 shrink-0" />
              {!collapsed && <span className="truncate">{tr('Semua Modul', 'All Modules')}</span>}
            </span>
            {!collapsed && (
              <span className="font-mono text-[11px] font-medium text-[var(--la-ink-muted)] tabular-nums">
                {totalModulesCount}
              </span>
            )}
          </button>
        </div>

        {/* Collapsible Domain Groups */}
        {accordionGroups.map((group) => {
          const isOpen = collapsed || openAccordions[group.key]
          return (
            <div key={group.key}>
              {!collapsed && (
                <button
                  type="button"
                  onClick={() => toggleAccordion(group.key)}
                  className="mb-1.5 flex w-full items-center justify-between px-2.5 py-1 text-[10px] font-semibold tracking-wider text-[var(--la-ink-muted)] uppercase transition-colors hover:text-[var(--la-ink-secondary)]"
                >
                  <span>{group.title}</span>
                  <ChevronDown
                    className={cn(
                      'h-3.5 w-3.5 transition-transform duration-200',
                      isOpen ? 'rotate-0' : '-rotate-90'
                    )}
                  />
                </button>
              )}

              <div className={cn('la-accordion-content', !isOpen && 'is-collapsed')}>
                <div className="la-accordion-inner space-y-1">
                  {group.items.map((item) => {
                    const Icon = item.icon
                    const active = activeRoute === item.id
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setRoute(item.id)}
                        aria-current={active ? 'page' : undefined}
                        title={collapsed ? item.label : undefined}
                        className={cn(
                          'la-press-3d flex w-full items-center gap-3 rounded-xl px-3 py-2 text-[13px] transition-all',
                          collapsed && 'justify-center px-0',
                          !active && 'font-medium hover:bg-black/5 hover:text-[var(--la-ink)] dark:hover:bg-white/5',
                          active && 'font-semibold'
                        )}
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
                        <Icon className="h-4.5 w-4.5 shrink-0" />
                        {!collapsed && <span className="truncate">{item.label}</span>}
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>
          )
        })}
      </nav>

      {/* Collapsible Bottom Footer: Only Profile visible by default + Upward Toggle to reveal Modules, Settings, Guide */}
      <div className="relative z-10 border-t border-[var(--la-border)] p-3">
        {/* Expandable Upward Drawer (Manage Modules, Settings, Guide) */}
        <div className={cn('la-accordion-content', !footerMenuOpen && 'is-collapsed')}>
          <div className="la-accordion-inner space-y-1 pb-2.5">
            <button
              type="button"
              onClick={() => setRoute('modules')}
              aria-current={activeRoute === 'modules' ? 'page' : undefined}
              title={collapsed ? t.nav.modules : undefined}
              className={cn(
                'flex w-full items-center gap-3 rounded-xl px-3 py-2 text-[13px] font-medium transition-colors',
                collapsed && 'justify-center px-0',
                activeRoute === 'modules'
                  ? 'border border-[var(--la-border-gold)] bg-[var(--la-accent-soft)] text-[var(--la-accent)]'
                  : 'border border-transparent text-[var(--la-ink-secondary)] hover:bg-black/5 hover:text-[var(--la-ink)] dark:hover:bg-white/5'
              )}
            >
              <SidebarIconModules className="h-4.5 w-4.5 shrink-0" />
              {!collapsed && <span className="truncate">{t.nav.modules}</span>}
            </button>

            <button
              type="button"
              onClick={() => setRoute('settings')}
              aria-current={activeRoute === 'settings' ? 'page' : undefined}
              title={collapsed ? t.nav.settings : undefined}
              className={cn(
                'flex w-full items-center gap-3 rounded-xl px-3 py-2 text-[13px] font-medium transition-colors',
                collapsed && 'justify-center px-0',
                activeRoute === 'settings'
                  ? 'border border-[var(--la-border-gold)] bg-[var(--la-accent-soft)] text-[var(--la-accent)]'
                  : 'border border-transparent text-[var(--la-ink-secondary)] hover:bg-black/5 hover:text-[var(--la-ink)] dark:hover:bg-white/5'
              )}
            >
              <SidebarIconSettings className="h-4.5 w-4.5 shrink-0" />
              {!collapsed && <span className="truncate">{t.nav.settings}</span>}
            </button>

            <button
              type="button"
              onClick={() => setGuideOpen(true)}
              title={collapsed ? tr('Panduan', 'Guide') : undefined}
              className={cn(
                'flex w-full items-center gap-3 rounded-xl border border-transparent px-3 py-2 text-[13px] font-medium text-[var(--la-ink-secondary)] transition-colors hover:bg-black/5 hover:text-[var(--la-ink)] dark:hover:bg-white/5',
                collapsed && 'justify-center px-0'
              )}
            >
              <SidebarIconGuide className="h-4.5 w-4.5 shrink-0" />
              {!collapsed && <span className="truncate">{tr('Panduan', 'Guide')}</span>}
            </button>
          </div>
        </div>

        {/* Profile Box with Right-Side Upward Toggle Button */}
        <div
          className={cn(
            'flex items-center justify-between gap-1.5 rounded-xl border p-1.5 transition-colors',
            collapsed && 'flex-col gap-1 p-1'
          )}
          style={{
            borderColor:
              activeRoute === 'profile' || footerMenuOpen
                ? 'var(--la-border-gold)'
                : 'var(--la-border)',
            backgroundColor:
              activeRoute === 'profile' ? 'var(--la-accent-soft)' : 'var(--la-surface)'
          }}
        >
          <button
            type="button"
            onClick={() => setRoute('profile')}
            aria-current={activeRoute === 'profile' ? 'page' : undefined}
            title={collapsed ? settings.profile.fullName || t.nav.profile : undefined}
            className={cn(
              'la-press-3d flex min-w-0 flex-1 items-center gap-2.5 rounded-lg px-1.5 py-1 text-left transition-colors hover:bg-black/5 dark:hover:bg-white/5',
              collapsed && 'justify-center px-0'
            )}
          >
            {settings.profile.avatarDataUrl ? (
              <img
                src={settings.profile.avatarDataUrl}
                alt={settings.profile.fullName || t.nav.profile}
                className="h-8 w-8 shrink-0 rounded-full object-cover object-top ring-1 ring-[var(--la-border-gold)]"
              />
            ) : (
              <div
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-xs font-bold"
                style={{
                  borderColor: 'var(--la-border-gold)',
                  backgroundColor: 'var(--la-accent-soft)',
                  color: 'var(--la-accent)'
                }}
              >
                {getInitials(settings.profile.fullName)}
              </div>
            )}
            {!collapsed && (
              <div className="min-w-0">
                <div className="truncate text-xs font-semibold text-[var(--la-ink)]">
                  {settings.profile.fullName || t.nav.profile}
                </div>
                <div className="truncate text-[10.5px] text-[var(--la-ink-muted)]">
                  {settings.profile.roleTitle || tr('Pustakawan & Arsiparis', 'Librarian & Archivist')}
                </div>
              </div>
            )}
          </button>

          <button
            type="button"
            onClick={() => setFooterMenuOpen((prev) => !prev)}
            aria-expanded={footerMenuOpen}
            aria-label={
              footerMenuOpen
                ? tr('Tutup menu bawah', 'Collapse bottom menu')
                : tr('Tampilkan Kelola Modul, Pengaturan & Panduan', 'Show Manage Modules, Settings & Guide')
            }
            title={
              footerMenuOpen
                ? tr('Tutup menu', 'Collapse menu')
                : tr('Kelola Modul, Pengaturan & Panduan', 'Manage Modules, Settings & Guide')
            }
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-transparent text-[var(--la-ink-muted)] transition-colors hover:border-[var(--la-border-gold)] hover:bg-[var(--la-accent-soft)] hover:text-[var(--la-accent)]"
          >
            <ChevronUp
              className={cn(
                'h-4 w-4 transition-transform duration-200',
                footerMenuOpen ? 'rotate-180 text-[var(--la-accent)]' : 'rotate-0'
              )}
            />
          </button>
        </div>
      </div>
    </aside>
  )
}

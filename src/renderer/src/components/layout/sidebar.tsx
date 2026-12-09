import { useState, type ComponentType } from 'react'
import {
  BarChart3,
  BookOpen,
  BookUser,
  ChevronDown,
  ClipboardCheck,
  FileOutput,
  FileStack,
  FolderSync,
  Map,
  PanelLeftClose,
  PanelLeftOpen
} from 'lucide-react'
import type { RouteId } from '../../../../shared/types'
import laStudioLogo from '../../assets/la-studio-logo.png'
import { useAppStore } from '../../stores/use-app-store'
import { cn } from '../../utils/cn'
import { useI18n, useLang } from '../../utils/i18n'
import {
  IconArchiveBox,
  IconArchiveFolder,
  IconBatchRename,
  IconCatalogBook,
  IconModules,
  IconSettings,
  IconSpineBarcode,
  IconStudioHub
} from '../ui/studio-icons'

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

  const collapsed = settings.sidebarCollapsed
  const hasLibrary = settings.enabledModules.includes('library')
  const hasArchives = settings.enabledModules.includes('archives')

  const accordionGroups: AccordionGroup[] = []

  if (hasLibrary) {
    const libraryItems: NavItem[] = [
      { id: 'library-catalog', label: t.nav.catalog, icon: IconCatalogBook },
      { id: 'library-labels', label: t.nav.bookLabels, icon: IconSpineBarcode },
      { id: 'library-stock-opname', label: t.nav.stockOpname, icon: ClipboardCheck },
      { id: 'library-stats', label: t.nav.libraryStats, icon: BarChart3 }
    ]
    if (settings.circulationEnabled) {
      libraryItems.splice(3, 0, {
        id: 'library-circulation',
        label: t.nav.circulation,
        icon: BookUser
      })
    }
    accordionGroups.push({
      key: 'library',
      title: t.nav.librarian,
      items: libraryItems
    })
  }

  if (hasArchives) {
    accordionGroups.push({
      key: 'archives',
      title: t.nav.archivist,
      items: [
        { id: 'archives-list', label: t.nav.archivesList, icon: IconArchiveFolder },
        { id: 'archives-labels', label: t.nav.archiveLabels, icon: IconArchiveBox },
        { id: 'archives-loans', label: t.nav.archiveLoans, icon: FileOutput },
        { id: 'archives-depot', label: t.nav.depotMap, icon: Map }
      ]
    })
  }

  accordionGroups.push({
    key: 'utilities',
    title: t.nav.utilities,
    items: [
      { id: 'renamer', label: t.nav.renamer, icon: IconBatchRename },
      { id: 'pdf-toolkit', label: t.nav.pdfToolkit, icon: FileStack },
      { id: 'team-sync', label: t.nav.teamSync, icon: FolderSync }
    ]
  })

  const toggleAccordion = (key: AccordionGroup['key']): void => {
    setOpenAccordions((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  return (
    <aside
      aria-label="Main navigation"
      className={cn(
        'z-20 flex h-full shrink-0 flex-col border-r border-[var(--la-border)] bg-[var(--la-sidebar)] transition-[width] duration-200 ease-[cubic-bezier(0.2,0.8,0.2,1)]',
        collapsed ? 'w-[72px]' : 'w-[260px]'
      )}
    >
      {/* Brand Header with New Metallic Gold LA Logo */}
      <div className="flex h-14 shrink-0 items-center justify-between px-3.5">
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
              <div className="truncate text-sm font-bold tracking-tight text-[var(--la-ink)]">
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

      {/* Expand button when collapsed */}
      {collapsed && (
        <div className="flex justify-center border-b border-[var(--la-border)] pb-2.5">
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

      {/* Workspace Selector (when expanded) */}
      {!collapsed && (
        <div className="border-b border-[var(--la-border)] px-3 pb-3">
          <div className="mb-1.5 flex items-center justify-between px-1">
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
            className="w-full cursor-pointer rounded-lg border border-[var(--la-border)] bg-[var(--la-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--la-ink)] transition-colors outline-none hover:border-[var(--la-border-gold-strong)]"
          >
            {workspacesState.workspaces.map((ws) => (
              <option key={ws.id} value={ws.id}>
                {ws.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Scrollable Navigation with Collapsible Accordions */}
      <nav className="flex-1 space-y-3.5 overflow-y-auto px-2.5 py-3">
        {/* Primary Studio Hub Item */}
        <div>
          <button
            type="button"
            onClick={() => setRoute('hub')}
            aria-current={activeRoute === 'hub' ? 'page' : undefined}
            title={collapsed ? t.nav.hub : undefined}
            className={cn(
              'la-press-3d flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-semibold transition-all',
              collapsed && 'justify-center px-0'
            )}
            style={
              activeRoute === 'hub'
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
            <IconStudioHub className="h-4 w-4 shrink-0" />
            {!collapsed && <span className="truncate">{t.nav.hub}</span>}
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
                  className="mb-1 flex w-full items-center justify-between px-2.5 py-1 text-[10px] font-semibold tracking-wider text-[var(--la-ink-muted)] uppercase transition-colors hover:text-[var(--la-ink-secondary)]"
                >
                  <span>{group.title}</span>
                  <ChevronDown
                    className={cn(
                      'h-3 w-3 transition-transform duration-200',
                      isOpen ? 'rotate-0' : '-rotate-90'
                    )}
                  />
                </button>
              )}

              <div className={cn('la-accordion-content', !isOpen && 'is-collapsed')}>
                <div className="la-accordion-inner space-y-0.5">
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
                          'la-press-3d flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors',
                          collapsed && 'justify-center px-0',
                          !active && 'hover:bg-black/5 hover:text-[var(--la-ink)] dark:hover:bg-white/5'
                        )}
                        style={
                          active
                            ? {
                                backgroundColor: 'var(--la-accent-soft)',
                                color: 'var(--la-accent)'
                              }
                            : {
                                color: 'var(--la-ink-secondary)'
                              }
                        }
                      >
                        <Icon className="h-4 w-4 shrink-0 opacity-90" />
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

      {/* Bottom Pinned Footer: Profile, Kelola Modul, Pengaturan, Panduan (replaces theme toggle) */}
      <div className="space-y-1 border-t border-[var(--la-border)] p-2.5">
        <button
          type="button"
          onClick={() => setRoute('profile')}
          aria-current={activeRoute === 'profile' ? 'page' : undefined}
          title={collapsed ? settings.profile.fullName || t.nav.profile : undefined}
          className={cn(
            'la-press-3d flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left transition-colors',
            collapsed && 'justify-center px-0',
            activeRoute === 'profile'
              ? 'bg-[var(--la-accent-soft)]'
              : 'hover:bg-black/5 dark:hover:bg-white/5'
          )}
        >
          {settings.profile.avatarDataUrl ? (
            <img
              src={settings.profile.avatarDataUrl}
              alt={settings.profile.fullName || t.nav.profile}
              className="h-7 w-7 shrink-0 rounded-full object-cover ring-1 ring-[var(--la-border-gold)]"
            />
          ) : (
            <div
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-bold"
              style={{
                background: 'linear-gradient(135deg, #E5C158, #9C7B24)',
                color: '#0A0A0B'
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
              <div className="truncate text-[10px] text-[var(--la-ink-muted)]">
                {settings.profile.roleTitle || tr('Pustakawan & Arsiparis', 'Librarian & Archivist')}
              </div>
            </div>
          )}
        </button>

        <button
          type="button"
          onClick={() => setRoute('modules')}
          aria-current={activeRoute === 'modules' ? 'page' : undefined}
          title={collapsed ? t.nav.modules : undefined}
          className={cn(
            'flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors',
            collapsed && 'justify-center px-0',
            activeRoute === 'modules'
              ? 'bg-[var(--la-accent-soft)] text-[var(--la-accent)]'
              : 'text-[var(--la-ink-secondary)] hover:bg-black/5 hover:text-[var(--la-ink)] dark:hover:bg-white/5'
          )}
        >
          <IconModules className="h-4 w-4 shrink-0" />
          {!collapsed && <span className="truncate">{t.nav.modules}</span>}
        </button>

        <button
          type="button"
          onClick={() => setRoute('settings')}
          aria-current={activeRoute === 'settings' ? 'page' : undefined}
          title={collapsed ? t.nav.settings : undefined}
          className={cn(
            'flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors',
            collapsed && 'justify-center px-0',
            activeRoute === 'settings'
              ? 'bg-[var(--la-accent-soft)] text-[var(--la-accent)]'
              : 'text-[var(--la-ink-secondary)] hover:bg-black/5 hover:text-[var(--la-ink)] dark:hover:bg-white/5'
          )}
        >
          <IconSettings className="h-4 w-4 shrink-0" />
          {!collapsed && <span className="truncate">{t.nav.settings}</span>}
        </button>

        {/* Panduan (moved from Studio Hub, replacing theme toggle) */}
        <button
          type="button"
          onClick={() => setGuideOpen(true)}
          title={collapsed ? tr('Panduan', 'Guide') : undefined}
          className={cn(
            'flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[var(--la-ink-secondary)] transition-colors hover:bg-black/5 hover:text-[var(--la-ink)] dark:hover:bg-white/5',
            collapsed && 'justify-center px-0'
          )}
        >
          <BookOpen className="h-4 w-4 shrink-0 text-[var(--la-accent)]" />
          {!collapsed && <span className="truncate">{tr('Panduan', 'Guide')}</span>}
        </button>
      </div>
    </aside>
  )
}

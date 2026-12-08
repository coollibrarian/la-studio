import type { ComponentType } from 'react'
import {
  BarChart3,
  BookUser,
  ClipboardCheck,
  FileOutput,
  FileStack,
  FolderSync,
  Layers,
  Map,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Sun
} from 'lucide-react'
import type { RouteId } from '../../../../shared/types'
import { useAppStore } from '../../stores/use-app-store'
import { cn } from '../../utils/cn'
import { useI18n } from '../../utils/i18n'
import {
  IconArchiveBox,
  IconArchiveFolder,
  IconBatchRename,
  IconCatalogBook,
  IconModules,
  IconProfile,
  IconSettings,
  IconSpineBarcode,
  IconStudioHub
} from '../ui/studio-icons'
import laStudioLogo from '../../assets/la-studio-logo.jpg'

interface NavItem {
  id: RouteId
  label: string
  icon: ComponentType<{ className?: string }>
  domain?: 'library' | 'archives' | 'utility'
}

interface NavGroup {
  title: string
  items: NavItem[]
}

export function Sidebar(): React.JSX.Element {
  const {
    settings,
    workspacesState,
    activeRoute,
    setRoute,
    toggleSidebar,
    setTheme,
    switchActiveWorkspace
  } = useAppStore()
  const t = useI18n()
  const collapsed = settings.sidebarCollapsed
  const hasLibrary = settings.enabledModules.includes('library')
  const hasArchives = settings.enabledModules.includes('archives')

  const groups: NavGroup[] = [
    {
      title: t.nav.workspace,
      items: [{ id: 'hub', label: t.nav.hub, icon: IconStudioHub }]
    }
  ]

  if (hasLibrary) {
    const libraryItems: NavItem[] = [
      { id: 'library-catalog', label: t.nav.catalog, icon: IconCatalogBook, domain: 'library' },
      { id: 'library-labels', label: t.nav.bookLabels, icon: IconSpineBarcode, domain: 'library' },
      {
        id: 'library-stock-opname',
        label: t.nav.stockOpname,
        icon: ClipboardCheck,
        domain: 'library'
      },
      {
        id: 'library-stats',
        label: t.nav.libraryStats,
        icon: BarChart3,
        domain: 'library'
      }
    ]
    if (settings.circulationEnabled) {
      libraryItems.splice(3, 0, {
        id: 'library-circulation',
        label: t.nav.circulation,
        icon: BookUser,
        domain: 'library'
      })
    }
    groups.push({
      title: t.nav.librarian,
      items: libraryItems
    })
  }

  if (hasArchives) {
    groups.push({
      title: t.nav.archivist,
      items: [
        {
          id: 'archives-list',
          label: t.nav.archivesList,
          icon: IconArchiveFolder,
          domain: 'archives'
        },
        {
          id: 'archives-labels',
          label: t.nav.archiveLabels,
          icon: IconArchiveBox,
          domain: 'archives'
        },
        {
          id: 'archives-loans',
          label: t.nav.archiveLoans,
          icon: FileOutput,
          domain: 'archives'
        },
        {
          id: 'archives-depot',
          label: t.nav.depotMap,
          icon: Map,
          domain: 'archives'
        }
      ]
    })
  }

  groups.push({
    title: t.nav.utilities,
    items: [
      { id: 'renamer', label: t.nav.renamer, icon: IconBatchRename, domain: 'utility' },
      { id: 'pdf-toolkit', label: t.nav.pdfToolkit, icon: FileStack, domain: 'utility' },
      { id: 'team-sync', label: t.nav.teamSync, icon: FolderSync, domain: 'utility' }
    ]
  })

  const isDark = settings.theme === 'dark'

  const getDomainColor = (domain?: 'library' | 'archives' | 'utility'): string => {
    if (domain === 'library') return 'text-[var(--la-library)]'
    if (domain === 'archives') return 'text-[var(--la-archives)]'
    if (domain === 'utility') return 'text-[var(--la-utility)]'
    return 'text-[var(--la-ink)]'
  }

  return (
    <aside
      aria-label="Main navigation"
      className={cn(
        'flex h-full shrink-0 flex-col border-r border-[var(--la-border)] bg-[var(--la-sidebar)] transition-[width] duration-150 ease-out',
        collapsed ? 'w-[64px]' : 'w-[236px]'
      )}
    >
      {/* Brand header */}
      <div className="flex h-14 items-center justify-between border-b border-[var(--la-border)] px-3">
        <button
          type="button"
          onClick={() => setRoute('hub')}
          className={cn(
            'flex items-center gap-2.5 overflow-hidden rounded-md text-left',
            collapsed && 'mx-auto'
          )}
          title="LA Studio"
        >
          <img
            src={laStudioLogo}
            alt="Logo LA Studio"
            className="h-8 w-8 shrink-0 rounded-lg object-cover ring-1 ring-[var(--la-gold)]/50"
          />
          {!collapsed && (
            <div className="min-w-0">
              <div className="truncate text-[13px] font-semibold tracking-[-0.01em] text-[var(--la-ink)]">
                LA Studio
              </div>
              <div className="truncate text-[11px] text-[var(--la-ink-muted)]">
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
            className="rounded-md p-1.5 text-[var(--la-ink-muted)] transition-colors hover:bg-[var(--la-surface)]/70 hover:text-[var(--la-ink)]"
            title={t.nav.collapseSidebar}
          >
            <PanelLeftClose className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Expand button when collapsed */}
      {collapsed && (
        <div className="flex justify-center border-b border-[var(--la-border)] py-2">
          <button
            type="button"
            onClick={() => void toggleSidebar()}
            aria-label={t.nav.expandSidebar}
            className="rounded-md p-1.5 text-[var(--la-ink-muted)] transition-colors hover:bg-[var(--la-surface)]/70 hover:text-[var(--la-ink)]"
            title={t.nav.expandSidebar}
          >
            <PanelLeftOpen className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Workspace Switcher (when expanded) */}
      {!collapsed && (
        <div className="border-b border-[var(--la-border)] px-2.5 py-2.5">
          <div className="mb-1 flex items-center justify-between px-1">
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold tracking-wider text-[var(--la-ink-muted)] uppercase">
              <Layers className="h-3 w-3 text-[var(--la-accent)]" />
              {t.nav.workspace}
            </span>
            <button
              type="button"
              onClick={() => setRoute('settings')}
              className="text-[10px] font-medium text-[var(--la-accent)] hover:underline"
            >
              {t.nav.newWorkspaceBtn}
            </button>
          </div>
          <select
            aria-label={t.nav.selectWorkspaceAria}
            value={workspacesState.activeWorkspaceId}
            onChange={(e) => void switchActiveWorkspace(e.target.value)}
            className="la-input w-full rounded-md bg-[var(--la-surface)] px-2 py-1.5 text-xs font-medium text-[var(--la-ink)]"
          >
            {workspacesState.workspaces.map((ws) => (
              <option key={ws.id} value={ws.id}>
                {ws.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Navigation groups */}
      <nav className="flex-1 space-y-5 overflow-y-auto px-2.5 py-4">
        {groups.map((group) => (
          <div key={group.title}>
            {!collapsed && (
              <div className="mb-1.5 px-2.5 text-[11px] font-semibold tracking-[0.04em] text-[var(--la-ink-muted)] uppercase">
                {group.title}
              </div>
            )}
            <div className="space-y-0.5">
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
                      'la-press-3d flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-[13px] font-medium',
                      collapsed && 'justify-center px-0',
                      active
                        ? 'bg-[var(--la-surface)] text-[var(--la-ink)] shadow-2xs ring-1 ring-[var(--la-border)]'
                        : 'text-[var(--la-ink-secondary)] hover:bg-[var(--la-surface)]/60 hover:text-[var(--la-ink)]'
                    )}
                  >
                    <Icon
                      className={cn(
                        'h-4 w-4 shrink-0',
                        active ? getDomainColor(item.domain) : 'text-[var(--la-ink-muted)]'
                      )}
                    />
                    {!collapsed && <span className="truncate">{item.label}</span>}
                  </button>
                )
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Bottom pinned utility links */}
      <div className="space-y-0.5 border-t border-[var(--la-border)] p-2.5">
        <button
          type="button"
          onClick={() => setRoute('profile')}
          aria-current={activeRoute === 'profile' ? 'page' : undefined}
          title={collapsed ? settings.profile.fullName || t.nav.profile : undefined}
          className={cn(
            'la-press-3d flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-[13px] font-medium',
            collapsed && 'justify-center px-0',
            activeRoute === 'profile'
              ? 'bg-[var(--la-surface)] text-[var(--la-ink)] shadow-2xs ring-1 ring-[var(--la-border)]'
              : 'text-[var(--la-ink-secondary)] hover:bg-[var(--la-surface)]/60 hover:text-[var(--la-ink)]'
          )}
        >
          {settings.profile.avatarDataUrl ? (
            <img
              src={settings.profile.avatarDataUrl}
              alt={settings.profile.fullName || t.nav.profile}
              className="h-5 w-5 shrink-0 rounded-full object-cover ring-1 ring-[var(--la-gold)]/60"
            />
          ) : (
            <IconProfile className="h-4 w-4 shrink-0 text-[var(--la-library)]" />
          )}
          {!collapsed && (
            <span className="truncate">{settings.profile.fullName || t.nav.profile}</span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setRoute('modules')}
          aria-current={activeRoute === 'modules' ? 'page' : undefined}
          title={collapsed ? t.nav.modules : undefined}
          className={cn(
            'flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-[13px] font-medium transition-colors duration-150',
            collapsed && 'justify-center px-0',
            activeRoute === 'modules'
              ? 'bg-[var(--la-surface)] text-[var(--la-ink)] shadow-2xs ring-1 ring-[var(--la-border)]'
              : 'text-[var(--la-ink-secondary)] hover:bg-[var(--la-surface)]/60 hover:text-[var(--la-ink)]'
          )}
        >
          <IconModules className="h-4 w-4 shrink-0 text-[var(--la-ink-muted)]" />
          {!collapsed && <span className="truncate">{t.nav.modules}</span>}
        </button>

        <button
          type="button"
          onClick={() => setRoute('settings')}
          aria-current={activeRoute === 'settings' ? 'page' : undefined}
          title={collapsed ? t.nav.settings : undefined}
          className={cn(
            'flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-[13px] font-medium transition-colors duration-150',
            collapsed && 'justify-center px-0',
            activeRoute === 'settings'
              ? 'bg-[var(--la-surface)] text-[var(--la-ink)] shadow-2xs ring-1 ring-[var(--la-border)]'
              : 'text-[var(--la-ink-secondary)] hover:bg-[var(--la-surface)]/60 hover:text-[var(--la-ink)]'
          )}
        >
          <IconSettings className="h-4 w-4 shrink-0 text-[var(--la-ink-muted)]" />
          {!collapsed && <span className="truncate">{t.nav.settings}</span>}
        </button>

        <button
          type="button"
          onClick={() => void setTheme(isDark ? 'light' : 'dark')}
          title={isDark ? t.nav.lightMode : t.nav.darkMode}
          className={cn(
            'flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-[13px] font-medium text-[var(--la-ink-secondary)] transition-colors duration-150 hover:bg-[var(--la-surface)]/60 hover:text-[var(--la-ink)]',
            collapsed && 'justify-center px-0'
          )}
        >
          {isDark ? (
            <Sun className="h-4 w-4 shrink-0 text-[var(--la-utility)]" />
          ) : (
            <Moon className="h-4 w-4 shrink-0 text-[var(--la-ink-muted)]" />
          )}
          {!collapsed && (
            <span className="truncate">{isDark ? t.nav.lightMode : t.nav.darkMode}</span>
          )}
        </button>
      </div>
    </aside>
  )
}

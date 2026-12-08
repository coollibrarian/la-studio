import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Archive,
  BookOpen,
  ClipboardCheck,
  CornerDownLeft,
  FileStack,
  Globe,
  Layers,
  Moon,
  Search,
  Settings,
  Sun,
  UserRound,
  X
} from 'lucide-react'
import type { ArchiveRecord, BookRecord, RouteId } from '../../../../shared/types'
import { useAppStore } from '../../stores/use-app-store'
import { cn } from '../../utils/cn'
import { useI18n } from '../../utils/i18n'

interface CommandPaletteProps {
  open: boolean
  onClose: () => void
}

interface PaletteItem {
  id: string
  section: 'navigation' | 'books' | 'archives' | 'workspaces' | 'actions'
  title: string
  subtitle?: string
  badge?: string
  keywords: string
  icon: 'route' | 'book' | 'archive' | 'workspace' | 'theme' | 'language' | 'stock' | 'pdf' | 'settings' | 'profile'
  onSelect: () => void
}

export function CommandPalette({ open, onClose }: CommandPaletteProps): React.JSX.Element | null {
  const {
    settings,
    workspacesState,
    setRoute,
    setTheme,
    setLanguage,
    switchActiveWorkspace
  } = useAppStore()
  const t = useI18n()

  const [query, setQuery] = useState('')
  const [books, setBooks] = useState<BookRecord[]>([])
  const [archives, setArchives] = useState<ArchiveRecord[]>([])
  const [selectedIndex, setSelectedIndex] = useState(0)
  const inputRef = useRef<HTMLInputElement | null>(null)

  const hasLibrary = settings.enabledModules.includes('library')
  const hasArchives = settings.enabledModules.includes('archives')

  useEffect(() => {
    if (!open) return
    setQuery('')
    setSelectedIndex(0)
    window.setTimeout(() => inputRef.current?.focus(), 20)

    if (hasLibrary) {
      void window.laStudio.library.listBooks().then((res) => {
        if (res.success && res.data) setBooks(res.data)
      })
    } else {
      setBooks([])
    }

    if (hasArchives) {
      void window.laStudio.archives.list().then((res) => {
        if (res.success && res.data) setArchives(res.data)
      })
    } else {
      setArchives([])
    }
  }, [open, hasLibrary, hasArchives])

  const allItems = useMemo<PaletteItem[]>(() => {
    const items: PaletteItem[] = []

    const addRoute = (
      route: RouteId,
      title: string,
      subtitle: string,
      keywords: string,
      icon: PaletteItem['icon'] = 'route'
    ): void => {
      items.push({
        id: `route:${route}`,
        section: 'navigation',
        title,
        subtitle,
        keywords: `${title} ${subtitle} ${keywords}`.toLowerCase(),
        icon,
        onSelect: () => {
          setRoute(route)
          onClose()
        }
      })
    }

    addRoute('hub', t.nav.hub, t.routes.hub.subtitle, 'hub home dashboard beranda')
    if (hasLibrary) {
      addRoute(
        'library-catalog',
        t.nav.catalog,
        t.routes['library-catalog'].subtitle,
        'buku book isbn slims inlislite marc21 catalog katalog',
        'book'
      )
      addRoute(
        'library-labels',
        t.nav.bookLabels,
        t.routes['library-labels'].subtitle,
        'ddc call number barcode label punggung spine stiker',
        'book'
      )
      addRoute(
        'library-stock-opname',
        t.nav.stockOpname,
        t.routes['library-stock-opname'].subtitle,
        'stock opname inventarisasi audit scan rak',
        'stock'
      )
      if (settings.circulationEnabled) {
        addRoute(
          'library-circulation',
          t.nav.circulation,
          t.routes['library-circulation'].subtitle,
          'sirkulasi circulation pinjam kembali anggota member card kartu denda',
          'book'
        )
      }
      addRoute(
        'library-stats',
        t.nav.libraryStats,
        t.routes['library-stats'].subtitle,
        'statistik akreditasi ddc perpusnas chart laporan report',
        'book'
      )
    }
    if (hasArchives) {
      addRoute(
        'archives-list',
        t.nav.archivesList,
        t.routes['archives-list'].subtitle,
        'arsip archive jra retensi musnah serah anri srikandi',
        'archive'
      )
      addRoute(
        'archives-labels',
        t.nav.archiveLabels,
        t.routes['archives-labels'].subtitle,
        'label boks box folder map qr code',
        'archive'
      )
      addRoute(
        'archives-loans',
        t.nav.archiveLoans,
        t.routes['archives-loans'].subtitle,
        'bon pinjam out-card outcard peminjaman arsip fisik',
        'archive'
      )
      addRoute(
        'archives-depot',
        t.nav.depotMap,
        t.routes['archives-depot'].subtitle,
        'peta rak boks depot map kapasitas lokasi gudang',
        'archive'
      )
    }
    addRoute(
      'renamer',
      t.nav.renamer,
      t.routes.renamer.subtitle,
      'rename batch file nama massal preset'
    )
    addRoute(
      'pdf-toolkit',
      t.nav.pdfToolkit,
      t.routes['pdf-toolkit'].subtitle,
      'pdf merge split compress watermark page numbers rotate ocr gabung pisah',
      'pdf'
    )
    addRoute(
      'team-sync',
      t.nav.teamSync,
      t.routes['team-sync'].subtitle,
      'sync sinkronisasi tim team lan shared folder audit log merge',
      'workspace'
    )
    addRoute('profile', t.nav.profile, t.routes.profile.subtitle, 'profil profile user instansi', 'profile')
    addRoute('modules', t.nav.modules, t.routes.modules.subtitle, 'modul module pustakawan arsiparis')
    addRoute('settings', t.nav.settings, t.routes.settings.subtitle, 'settings pengaturan backup restore ddc jra', 'settings')

    // Workspaces
    for (const ws of workspacesState.workspaces) {
      const isActive = ws.id === workspacesState.activeWorkspaceId
      items.push({
        id: `ws:${ws.id}`,
        section: 'workspaces',
        title: ws.name,
        subtitle: ws.description || ws.dbFileName,
        badge: isActive ? t.commandPalette.activeWorkspaceBadge : undefined,
        keywords: `workspace ${ws.name} ${ws.description}`.toLowerCase(),
        icon: 'workspace',
        onSelect: () => {
          if (!isActive) {
            void switchActiveWorkspace(ws.id)
          }
          onClose()
        }
      })
    }

    // Quick actions
    items.push({
      id: 'action:theme',
      section: 'actions',
      title: t.commandPalette.switchThemeAction,
      keywords: 'theme tema dark light gelap terang',
      icon: 'theme',
      onSelect: () => {
        void setTheme(settings.theme === 'dark' ? 'light' : 'dark')
        onClose()
      }
    })
    items.push({
      id: 'action:language',
      section: 'actions',
      title: t.commandPalette.switchLanguageAction,
      badge: settings.language.toUpperCase(),
      keywords: 'language bahasa indonesia english translate i18n',
      icon: 'language',
      onSelect: () => {
        void setLanguage(settings.language === 'en' ? 'id' : 'en')
        onClose()
      }
    })

    return items
  }, [
    t,
    hasLibrary,
    hasArchives,
    workspacesState,
    settings.theme,
    settings.language,
    settings.circulationEnabled,
    setRoute,
    switchActiveWorkspace,
    setTheme,
    setLanguage,
    onClose
  ])

  const filteredItems = useMemo<PaletteItem[]>(() => {
    const q = query.trim().toLowerCase()

    const matchedStatic = q
      ? allItems.filter((item) => item.keywords.includes(q))
      : allItems

    const matchedBooks: PaletteItem[] = []
    if (q && hasLibrary) {
      for (const b of books) {
        const hay = `${b.title} ${b.author} ${b.isbn} ${b.callNumber} ${b.barcode} ${b.ddcClass}`.toLowerCase()
        if (hay.includes(q)) {
          matchedBooks.push({
            id: `book:${b.id}`,
            section: 'books',
            title: b.title,
            subtitle: [b.author, b.callNumber || b.ddcClass, b.isbn].filter(Boolean).join(' • '),
            badge: b.barcode || undefined,
            keywords: hay,
            icon: 'book',
            onSelect: () => {
              setRoute('library-catalog')
              onClose()
            }
          })
          if (matchedBooks.length >= 6) break
        }
      }
    }

    const matchedArchives: PaletteItem[] = []
    if (q && hasArchives) {
      for (const a of archives) {
        const hay =
          `${a.description} ${a.archiveCode} ${a.classificationCode} ${a.boxNumber} ${a.rackLocation} ${a.year}`.toLowerCase()
        if (hay.includes(q)) {
          matchedArchives.push({
            id: `archive:${a.id}`,
            section: 'archives',
            title: a.description,
            subtitle: [
              a.classificationCode,
              a.archiveCode,
              a.boxNumber ? `Box ${a.boxNumber}` : '',
              a.rackLocation
            ]
              .filter(Boolean)
              .join(' • '),
            badge: String(a.year),
            keywords: hay,
            icon: 'archive',
            onSelect: () => {
              setRoute('archives-list')
              onClose()
            }
          })
          if (matchedArchives.length >= 6) break
        }
      }
    }

    return [...matchedBooks, ...matchedArchives, ...matchedStatic]
  }, [query, allItems, books, archives, hasLibrary, hasArchives, setRoute, onClose])

  useEffect(() => {
    setSelectedIndex(0)
  }, [query])

  useEffect(() => {
    if (!open) return
    const handleKeyDown = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
      } else if (e.key === 'ArrowDown') {
        e.preventDefault()
        setSelectedIndex((prev) =>
          filteredItems.length === 0 ? 0 : (prev + 1) % filteredItems.length
        )
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        setSelectedIndex((prev) =>
          filteredItems.length === 0 ? 0 : (prev - 1 + filteredItems.length) % filteredItems.length
        )
      } else if (e.key === 'Enter') {
        const target = filteredItems[selectedIndex]
        if (target) {
          e.preventDefault()
          target.onSelect()
        }
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [open, filteredItems, selectedIndex, onClose])

  if (!open) return null

  const sectionLabels: Record<PaletteItem['section'], string> = {
    books: t.commandPalette.sectionBooks,
    archives: t.commandPalette.sectionArchives,
    navigation: t.commandPalette.sectionNavigation,
    workspaces: t.commandPalette.sectionWorkspaces,
    actions: t.commandPalette.sectionActions
  }

  const renderIcon = (icon: PaletteItem['icon']): React.JSX.Element => {
    switch (icon) {
      case 'book':
        return <BookOpen className="h-4 w-4 text-[var(--la-library)]" />
      case 'stock':
        return <ClipboardCheck className="h-4 w-4 text-[var(--la-library)]" />
      case 'archive':
        return <Archive className="h-4 w-4 text-[var(--la-archives)]" />
      case 'pdf':
        return <FileStack className="h-4 w-4 text-[var(--la-utility)]" />
      case 'workspace':
        return <Layers className="h-4 w-4 text-[var(--la-accent)]" />
      case 'theme':
        return settings.theme === 'dark' ? (
          <Sun className="h-4 w-4 text-[var(--la-utility)]" />
        ) : (
          <Moon className="h-4 w-4 text-[var(--la-ink-muted)]" />
        )
      case 'language':
        return <Globe className="h-4 w-4 text-[var(--la-accent)]" />
      case 'settings':
        return <Settings className="h-4 w-4 text-[var(--la-ink-muted)]" />
      case 'profile':
        return <UserRound className="h-4 w-4 text-[var(--la-library)]" />
      default:
        return <Search className="h-4 w-4 text-[var(--la-ink-muted)]" />
    }
  }

  // Group items preserving order
  const sectionsOrder: PaletteItem['section'][] = [
    'books',
    'archives',
    'navigation',
    'workspaces',
    'actions'
  ]

  let runningIdx = 0

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/55 px-4 pt-[12vh] backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="la-panel flex max-h-[70vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-[var(--la-border-strong)] shadow-2xl">
        {/* Search bar */}
        <div className="flex items-center gap-2.5 border-b border-[var(--la-border)] px-4 py-3">
          <Search className="h-4 w-4 shrink-0 text-[var(--la-ink-muted)]" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.commandPalette.placeholder}
            className="w-full bg-transparent text-sm text-[var(--la-ink)] placeholder:text-[var(--la-ink-muted)] focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="rounded p-1 text-[var(--la-ink-muted)] hover:text-[var(--la-ink)]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
          <kbd className="hidden rounded border border-[var(--la-border)] bg-[var(--la-surface-subtle)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--la-ink-muted)] sm:inline-block">
            ESC
          </kbd>
        </div>

        {/* Results */}
        <div className="flex-1 overflow-y-auto p-2">
          {filteredItems.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-sm font-semibold text-[var(--la-ink)]">
                {t.commandPalette.emptyTitle}
              </p>
              <p className="mt-1 text-xs text-[var(--la-ink-muted)]">
                {t.commandPalette.emptyHint}
              </p>
            </div>
          ) : (
            sectionsOrder.map((sec) => {
              const group = filteredItems.filter((i) => i.section === sec)
              if (group.length === 0) return null

              return (
                <div key={sec} className="mb-2 last:mb-0">
                  <div className="px-2.5 py-1 text-[10px] font-semibold tracking-wider text-[var(--la-ink-muted)] uppercase">
                    {sectionLabels[sec]}
                  </div>
                  <div className="space-y-0.5">
                    {group.map((item) => {
                      const itemIndex = runningIdx
                      runningIdx += 1
                      const isSelected = itemIndex === selectedIndex
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onMouseEnter={() => setSelectedIndex(itemIndex)}
                          onClick={item.onSelect}
                          className={cn(
                            'flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left transition-colors',
                            isSelected
                              ? 'bg-[var(--la-surface-subtle)] text-[var(--la-ink)] ring-1 ring-[var(--la-border-strong)]'
                              : 'text-[var(--la-ink-secondary)] hover:bg-[var(--la-surface-subtle)]/60'
                          )}
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            <span className="shrink-0">{renderIcon(item.icon)}</span>
                            <div className="min-w-0">
                              <div className="truncate text-xs font-semibold text-[var(--la-ink)]">
                                {item.title}
                              </div>
                              {item.subtitle && (
                                <div className="truncate text-[11px] text-[var(--la-ink-muted)]">
                                  {item.subtitle}
                                </div>
                              )}
                            </div>
                          </div>
                          <div className="flex shrink-0 items-center gap-1.5">
                            {item.badge && (
                              <span className="rounded bg-[var(--la-surface)] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[var(--la-ink-secondary)] ring-1 ring-[var(--la-border)]">
                                {item.badge}
                              </span>
                            )}
                            {isSelected && (
                              <CornerDownLeft className="h-3.5 w-3.5 text-[var(--la-ink-muted)]" />
                            )}
                          </div>
                        </button>
                      )
                    })}
                  </div>
                </div>
              )
            })
          )}
        </div>

        {/* Footer hints */}
        <div className="flex items-center justify-between border-t border-[var(--la-border)] bg-[var(--la-surface-subtle)]/60 px-4 py-2 text-[10px] text-[var(--la-ink-muted)]">
          <div className="flex items-center gap-3">
            <span>↑↓ {t.commandPalette.footerNavigate}</span>
            <span>↵ {t.commandPalette.footerOpen}</span>
            <span>ESC {t.commandPalette.footerClose}</span>
          </div>
          <span className="font-mono">LA Studio v2.0</span>
        </div>
      </div>
    </div>
  )
}

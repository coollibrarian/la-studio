import { useEffect, useState, type ReactNode } from 'react'
import { RefreshCw, Search } from 'lucide-react'
import bgDark from '../../assets/bg-dark.jpg'
import bgLight from '../../assets/bg-light.jpg'
import { StudioGuideModal } from '../../features/hub/studio-guide-modal'
import { useAppStore } from '../../stores/use-app-store'
import { useI18n } from '../../utils/i18n'
import { CommandPalette } from '../ui/command-palette'
import { Sidebar } from './sidebar'

interface AppShellProps {
  children: ReactNode
}

export function AppShell({ children }: AppShellProps): React.JSX.Element {
  const { activeRoute, settings, syncing, syncWorkspace, guideOpen, setGuideOpen } = useAppStore()
  const t = useI18n()
  const meta = t.routes[activeRoute]
  const [paletteOpen, setPaletteOpen] = useState(false)

  useEffect(() => {
    const handleGlobalKey = (e: KeyboardEvent): void => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPaletteOpen((prev) => !prev)
      }
    }
    window.addEventListener('keydown', handleGlobalKey)
    return () => window.removeEventListener('keydown', handleGlobalKey)
  }, [])

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[var(--la-canvas)] text-[var(--la-ink)] select-none">
      <Sidebar />

      <div className="relative flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Ambient Theme Background Layers (Light Ivory & Dark Obsidian Gold Ribbon) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
        >
          <img
            src={bgLight}
            alt=""
            className="h-full w-full object-cover object-right-top opacity-95 transition-opacity duration-300 dark:opacity-0"
          />
          <img
            src={bgDark}
            alt=""
            className="absolute inset-0 h-full w-full object-cover object-right-top opacity-0 transition-opacity duration-300 dark:opacity-90"
          />
        </div>

        {/* Clean Integrated Top Header (preserving Institution Logo & Name) */}
        <header
          className="relative z-10 flex h-14 shrink-0 items-center justify-between gap-3 border-b px-6 backdrop-blur-md"
          style={{
            backgroundColor: 'color-mix(in srgb, var(--la-surface) 82%, transparent)',
            borderColor: 'var(--la-border)'
          }}
        >
          <div className="min-w-0">
            <h1 className="truncate text-[15px] font-bold tracking-[-0.015em] text-[var(--la-ink)]">
              {meta.title}
            </h1>
            <p className="truncate text-xs text-[var(--la-ink-muted)]">{meta.subtitle}</p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {/* Institution Logo & Name Pill */}
            {(settings.institutionName || settings.profile.institutionLogoDataUrl) && (
              <span
                className="hidden items-center gap-2 rounded-xl px-2.5 py-1.5 text-xs font-medium text-[var(--la-ink-secondary)] lg:inline-flex"
                style={{
                  backgroundColor: 'var(--la-surface)',
                  border: '1px solid var(--la-border)'
                }}
              >
                {settings.profile.institutionLogoDataUrl && (
                  <img
                    src={settings.profile.institutionLogoDataUrl}
                    alt={settings.institutionName || 'Logo Instansi'}
                    className="h-4 w-4 shrink-0 rounded-xs object-contain"
                  />
                )}
                {settings.institutionName && (
                  <span className="max-w-[200px] truncate">{settings.institutionName}</span>
                )}
              </span>
            )}

            {/* Interactive Command Palette Trigger */}
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              className="inline-flex items-center gap-2.5 rounded-xl px-3 py-1.5 text-xs text-[var(--la-ink-secondary)] transition-colors hover:border-[var(--la-border-gold-strong)] hover:text-[var(--la-ink)]"
              style={{
                backgroundColor: 'var(--la-surface)',
                border: '1px solid var(--la-border)'
              }}
              title={`${t.nav.quickSearchBtn} (${t.nav.quickSearchShortcut})`}
            >
              <Search className="h-3.5 w-3.5 text-[var(--la-ink-muted)]" />
              <span className="hidden sm:inline">{t.nav.quickSearchBtn}</span>
              <kbd className="rounded-md border border-[var(--la-border)] bg-[var(--la-surface-subtle)] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[var(--la-ink-muted)]">
                {t.nav.quickSearchShortcut}
              </kbd>
            </button>

            {/* SQLite Local Live Status & Sync Button */}
            <button
              type="button"
              disabled={syncing}
              onClick={() => void syncWorkspace('resume')}
              title={
                settings.language === 'en'
                  ? 'Click to sync local database now'
                  : 'Klik untuk sinkronisasi database lokal sekarang'
              }
              className="la-press-3d inline-flex items-center gap-2 rounded-xl px-3 py-1.5 text-xs font-medium text-[var(--la-ink-secondary)] hover:border-[var(--la-border-gold-strong)] hover:text-[var(--la-ink)] disabled:opacity-60"
              style={{
                backgroundColor: 'var(--la-surface)',
                border: '1px solid var(--la-border)'
              }}
            >
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-50" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
              </span>
              <span className="hidden font-mono text-[11px] sm:inline">{t.localDbBadge}</span>
              <RefreshCw className="h-3 w-3 text-[var(--la-ink-muted)]" />
            </button>
          </div>
        </header>

        {/* Main workspace canvas with silky entrance */}
        <main className="relative z-10 flex-1 overflow-y-auto overflow-x-hidden px-5 py-6 select-text sm:px-8">
          <div key={activeRoute} className="la-stage-enter mx-auto max-w-6xl">
            {children}
          </div>
        </main>
      </div>

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
      <StudioGuideModal open={guideOpen} onClose={() => setGuideOpen(false)} />
    </div>
  )
}

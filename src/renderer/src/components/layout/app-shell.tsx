import type { ReactNode } from 'react'
import { RefreshCw } from 'lucide-react'
import { useAppStore } from '../../stores/use-app-store'
import { useI18n } from '../../utils/i18n'
import { IconLocalVault } from '../ui/studio-icons'
import { Sidebar } from './sidebar'

interface AppShellProps {
  children: ReactNode
}

export function AppShell({ children }: AppShellProps): React.JSX.Element {
  const { activeRoute, settings, syncing, syncWorkspace } = useAppStore()
  const t = useI18n()
  const meta = t.routes[activeRoute]

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[var(--la-canvas)] text-[var(--la-ink)]">
      <Sidebar />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Precision topbar */}
        <header className="flex h-14 shrink-0 items-center justify-between border-b border-[var(--la-border)] bg-[var(--la-surface)] px-6">
          <div className="min-w-0">
            <h1 className="truncate text-[15px] font-semibold tracking-[-0.015em] text-[var(--la-ink)]">
              {meta.title}
            </h1>
            <p className="truncate text-xs text-[var(--la-ink-muted)]">{meta.subtitle}</p>
          </div>

          <div className="flex shrink-0 items-center gap-2.5">
            {(settings.institutionName || settings.profile.institutionLogoDataUrl) && (
              <span className="hidden items-center gap-2 rounded-md border border-[var(--la-border)] bg-[var(--la-surface-subtle)] px-2.5 py-1 text-xs font-medium text-[var(--la-ink-secondary)] md:inline-flex">
                {settings.profile.institutionLogoDataUrl && (
                  <img
                    src={settings.profile.institutionLogoDataUrl}
                    alt={settings.institutionName || 'Logo Instansi'}
                    className="h-4 w-4 shrink-0 rounded-xs object-contain"
                  />
                )}
                {settings.institutionName && (
                  <span className="max-w-[220px] truncate">{settings.institutionName}</span>
                )}
              </span>
            )}
            <button
              type="button"
              disabled={syncing}
              onClick={() => void syncWorkspace('resume')}
              title={
                settings.language === 'en'
                  ? 'Click to sync local database now'
                  : 'Klik untuk sinkronisasi database lokal sekarang'
              }
              className="la-press-3d inline-flex items-center gap-1.5 rounded-md border border-[var(--la-border)] bg-[var(--la-surface-subtle)] px-2.5 py-1 text-xs font-medium text-[var(--la-ink-secondary)] hover:border-[var(--la-border-strong)] hover:text-[var(--la-ink)] disabled:opacity-60"
            >
              <IconLocalVault className="h-3.5 w-3.5 text-[var(--la-archives)]" />
              <span>{t.localDbBadge}</span>
              <RefreshCw className="h-3 w-3 text-[var(--la-ink-muted)]" />
            </button>
          </div>
        </header>

        {/* Main workspace canvas with 3D depth-slide entrance on route change */}
        <main className="flex-1 overflow-y-auto px-6 py-6">
          <div key={activeRoute} className="la-stage-enter mx-auto max-w-6xl">
            {children}
          </div>
        </main>
      </div>
    </div>
  )
}

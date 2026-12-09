import { CheckCircle2, Database, RefreshCw } from 'lucide-react'
import laStudioLogo from '../../assets/la-studio-logo.png'
import { useAppStore } from '../../stores/use-app-store'
import { cn } from '../../utils/cn'

export type SyncScreenMode = 'boot' | 'resume'

interface SyncScreenProps {
  mode: SyncScreenMode
  stepText: string
  visible: boolean
}

export function SyncScreen({ mode, stepText, visible }: SyncScreenProps): React.JSX.Element {
  const language = useAppStore((s) => s.settings.language)
  const isEn = language === 'en'

  const title =
    mode === 'boot'
      ? isEn
        ? 'Starting LA Studio'
        : 'Memulai LA Studio'
      : isEn
        ? 'Syncing Workspace'
        : 'Menyinkronkan Ruang Kerja'

  const subtitle =
    mode === 'boot'
      ? isEn
        ? 'Preparing local SQLite catalog, archive records, and active modules'
        : 'Menyiapkan database SQLite lokal, berkas arsip, dan modul aktif'
      : isEn
        ? 'Refreshing local database state smoothly'
        : 'Memperbarui status database lokal secara mulus'

  return (
    <div
      role="status"
      aria-live="polite"
      aria-hidden={!visible}
      className={cn(
        'fixed inset-0 z-[120] flex items-center justify-center p-6 transition-all duration-300 ease-out',
        mode === 'boot'
          ? 'bg-[var(--la-canvas)]'
          : 'bg-[var(--la-canvas)]/80 backdrop-blur-md',
        visible ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
      )}
    >
      <div
        className={cn(
          'la-panel-gold flex w-full max-w-sm flex-col items-center rounded-2xl px-7 py-8 text-center transition-transform duration-300 ease-out',
          visible ? 'scale-100 translate-y-0' : 'scale-95 translate-y-2'
        )}
      >
        {/* Metallic Gold LA Studio Logo */}
        <div
          className="la-emblem-3d mb-5 flex h-20 w-20 items-center justify-center rounded-2xl p-2.5"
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

        <h2 className="text-base font-semibold tracking-[-0.015em] text-[var(--la-ink)]">
          {title}
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-[var(--la-ink-muted)]">{subtitle}</p>

        {/* Smooth Indeterminate Sync Progress Track */}
        <div className="mt-5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--la-surface-subtle)]">
          <div className="la-sync-bar h-full w-2/5 rounded-full bg-[var(--la-accent)]" />
        </div>

        {/* Live Sync Status Pill */}
        <div className="mt-4 inline-flex items-center gap-2 rounded-lg border border-[var(--la-border)] bg-[var(--la-surface-subtle)] px-3 py-1.5 text-[11px] font-medium text-[var(--la-ink-secondary)]">
          {mode === 'boot' ? (
            <Database className="h-3.5 w-3.5 text-[var(--la-archives)]" />
          ) : (
            <RefreshCw className="h-3.5 w-3.5 animate-spin text-[var(--la-accent)]" />
          )}
          <span>{stepText}</span>
        </div>

        <div className="mt-4 flex items-center gap-1.5 text-[10px] text-[var(--la-ink-muted)]">
          <CheckCircle2 className="h-3 w-3 text-[var(--la-archives)]" />
          <span>{isEn ? 'Local-first offline storage ready' : 'Penyimpanan lokal offline aktif'}</span>
        </div>
      </div>
    </div>
  )
}

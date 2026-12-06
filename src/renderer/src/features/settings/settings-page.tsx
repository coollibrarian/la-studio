import { useState } from 'react'
import { Check, Languages, Monitor, Moon, RotateCcw, Sun } from 'lucide-react'
import type { AppLanguage, ThemeMode } from '../../../../shared/types'
import { IconLocalVault } from '../../components/ui/studio-icons'
import { useAppStore } from '../../stores/use-app-store'
import { cn } from '../../utils/cn'
import { useI18n } from '../../utils/i18n'

export function SettingsPage(): React.JSX.Element {
  const { settings, dbInfo, setTheme, setLanguage, setInstitutionName, resetOnboarding } =
    useAppStore()
  const t = useI18n()
  const [nameInput, setNameInput] = useState(settings.institutionName)
  const [savedNotice, setSavedNotice] = useState(false)

  const handleSaveName = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    await setInstitutionName(nameInput)
    setSavedNotice(true)
    window.setTimeout(() => setSavedNotice(false), 2000)
  }

  const languageOptions: Array<{ value: AppLanguage; label: string; detail: string }> = [
    { value: 'id', label: 'Bahasa Indonesia', detail: 'ID — Standar Perpustakaan & Kearsipan RI' },
    { value: 'en', label: 'English', detail: 'EN — International Interface' }
  ]

  const themeOptions: { value: ThemeMode; label: string; icon: typeof Sun }[] = [
    { value: 'light', label: t.settings.themeLight, icon: Sun },
    { value: 'dark', label: t.settings.themeDark, icon: Moon },
    { value: 'system', label: t.settings.themeSystem, icon: Monitor }
  ]

  return (
    <div className="max-w-2xl space-y-5">
      {/* Institution profile */}
      <form onSubmit={(e) => void handleSaveName(e)} className="la-panel rounded-xl p-5">
        <h2 className="text-sm font-semibold text-[var(--la-ink)]">
          {t.settings.institutionTitle}
        </h2>
        <p className="mt-1 text-xs text-[var(--la-ink-muted)]">{t.settings.institutionDesc}</p>

        <div className="mt-4 flex flex-col gap-2.5 sm:flex-row">
          <input
            type="text"
            value={nameInput}
            onChange={(e) => setNameInput(e.target.value)}
            placeholder={t.settings.institutionPlaceholder}
            className="la-input flex-1 rounded-lg px-3 py-2 text-sm"
          />
          <button
            type="submit"
            className="la-btn-3d inline-flex items-center justify-center gap-1.5 rounded-lg bg-[var(--la-ink)] px-4 py-2 text-xs font-semibold text-[var(--la-surface)]"
          >
            {savedNotice ? (
              <>
                <Check className="h-3.5 w-3.5" />
                {t.settings.saved}
              </>
            ) : (
              t.settings.save
            )}
          </button>
        </div>
      </form>

      {/* Language Switcher */}
      <div className="la-panel rounded-xl p-5">
        <div className="flex items-center gap-2">
          <Languages className="h-4 w-4 text-[var(--la-accent)]" />
          <h2 className="text-sm font-semibold text-[var(--la-ink)]">{t.settings.languageTitle}</h2>
        </div>
        <p className="mt-1 text-xs text-[var(--la-ink-muted)]">{t.settings.languageDesc}</p>

        <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
          {languageOptions.map((opt) => {
            const active = settings.language === opt.value
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => void setLanguage(opt.value)}
                className={cn(
                  'flex items-center justify-between rounded-lg border px-3.5 py-2.5 text-left transition-colors',
                  active
                    ? 'border-[var(--la-accent)] bg-[var(--la-accent-soft)] text-[var(--la-ink)]'
                    : 'border-[var(--la-border)] bg-[var(--la-surface-subtle)] text-[var(--la-ink-secondary)] hover:border-[var(--la-border-strong)] hover:text-[var(--la-ink)]'
                )}
              >
                <div>
                  <div className="text-xs font-semibold">{opt.label}</div>
                  <div className="mt-0.5 text-[11px] text-[var(--la-ink-muted)]">{opt.detail}</div>
                </div>
                {active && <Check className="h-4 w-4 shrink-0 text-[var(--la-accent)]" />}
              </button>
            )
          })}
        </div>
      </div>

      {/* Theme */}
      <div className="la-panel rounded-xl p-5">
        <h2 className="text-sm font-semibold text-[var(--la-ink)]">{t.settings.themeTitle}</h2>
        <p className="mt-1 text-xs text-[var(--la-ink-muted)]">{t.settings.themeDesc}</p>

        <div className="mt-4 grid grid-cols-3 gap-2.5">
          {themeOptions.map((opt) => {
            const Icon = opt.icon
            const active = settings.theme === opt.value
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => void setTheme(opt.value)}
                className={cn(
                  'flex items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-xs font-medium transition-colors',
                  active
                    ? 'border-[var(--la-accent)] bg-[var(--la-accent-soft)] text-[var(--la-accent)]'
                    : 'border-[var(--la-border)] bg-[var(--la-surface-subtle)] text-[var(--la-ink-secondary)] hover:border-[var(--la-border-strong)] hover:text-[var(--la-ink)]'
                )}
              >
                <Icon className="h-4 w-4" />
                <span>{opt.label}</span>
              </button>
            )
          })}
        </div>
      </div>

      {/* Local SQLite database info */}
      <div className="la-panel rounded-xl p-5">
        <div className="flex items-center gap-2">
          <IconLocalVault className="h-4 w-4 text-[var(--la-archives)]" />
          <h2 className="text-sm font-semibold text-[var(--la-ink)]">{t.settings.storageTitle}</h2>
        </div>
        <p className="mt-1 text-xs text-[var(--la-ink-muted)]">{t.settings.storageDesc}</p>
        <div className="mt-3 rounded-lg border border-[var(--la-border)] bg-[var(--la-surface-subtle)] p-3 font-mono text-xs break-all text-[var(--la-ink-secondary)]">
          {dbInfo?.dbPath ?? t.settings.loadingDb}
        </div>
      </div>

      {/* Reset onboarding */}
      <div className="la-panel flex items-center justify-between gap-4 rounded-xl p-5">
        <div>
          <h2 className="text-sm font-semibold text-[var(--la-ink)]">
            {t.settings.onboardingTitle}
          </h2>
          <p className="mt-0.5 text-xs text-[var(--la-ink-muted)]">{t.settings.onboardingDesc}</p>
        </div>
        <button
          type="button"
          onClick={() => void resetOnboarding()}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[var(--la-border)] bg-[var(--la-surface-subtle)] px-3 py-2 text-xs font-medium text-[var(--la-ink-secondary)] transition-colors hover:border-[var(--la-border-strong)] hover:text-[var(--la-ink)]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          {t.settings.showAgain}
        </button>
      </div>
    </div>
  )
}

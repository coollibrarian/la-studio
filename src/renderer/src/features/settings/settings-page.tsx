import { useEffect, useState } from 'react'
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Download,
  Languages,
  Layers,
  Monitor,
  Moon,
  Plus,
  RotateCcw,
  ShieldCheck,
  Sun,
  Trash2,
  Upload,
  X
} from 'lucide-react'
import type {
  AppLanguage,
  DatabaseRestorePreview,
  ThemeMode
} from '../../../../shared/types'
import flagEn from '../../assets/flag-en.png'
import flagId from '../../assets/flag-id.png'
import { IconLocalVault } from '../../components/ui/studio-icons'
import { useAppStore } from '../../stores/use-app-store'
import { cn } from '../../utils/cn'
import { useI18n, useLang } from '../../utils/i18n'
import { DictionaryManagerCard } from './dictionary-manager-card'

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

export function SettingsPage(): React.JSX.Element {
  const {
    settings,
    dbInfo,
    workspacesState,
    setTheme,
    setLanguage,
    setInstitutionName,
    resetOnboarding,
    syncWorkspace,
    switchActiveWorkspace,
    createNewWorkspace,
    deleteWorkspace
  } = useAppStore()
  const t = useI18n()
  const { tr } = useLang()
  const [nameInput, setNameInput] = useState(settings.institutionName)
  const [savedNotice, setSavedNotice] = useState(false)

  // Multi-Workspace state
  const [wsName, setWsName] = useState('')
  const [wsDesc, setWsDesc] = useState('')
  const [wsBusy, setWsBusy] = useState(false)
  const [wsNotice, setWsNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  // Backup & Restore state
  const [backingUp, setBackingUp] = useState(false)
  const [pickingRestore, setPickingRestore] = useState(false)
  const [restoring, setRestoring] = useState(false)
  const [restorePreview, setRestorePreview] = useState<DatabaseRestorePreview | null>(null)
  const [dbNotice, setDbNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  useEffect(() => {
    setNameInput(settings.institutionName)
  }, [settings.institutionName])

  const showDbNotice = (type: 'success' | 'error', text: string): void => {
    setDbNotice({ type, text })
    window.setTimeout(() => setDbNotice(null), 6000)
  }

  const handleSaveName = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    await setInstitutionName(nameInput)
    setSavedNotice(true)
    window.setTimeout(() => setSavedNotice(false), 2000)
  }

  const handleCreateWorkspace = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    if (!wsName.trim()) return
    setWsBusy(true)
    const res = await createNewWorkspace(wsName, wsDesc)
    setWsBusy(false)
    if (res.success) {
      setWsName('')
      setWsDesc('')
      setWsNotice({ type: 'success', text: res.message })
    } else {
      setWsNotice({ type: 'error', text: res.message })
    }
    window.setTimeout(() => setWsNotice(null), 4000)
  }

  const handleDeleteWorkspace = async (id: string, name: string): Promise<void> => {
    const confirmed = window.confirm(
      tr(
        `Hapus workspace "${name}" beserta file database SQLite-nya secara permanen?`,
        `Permanently delete workspace "${name}" and its SQLite database file?`
      )
    )
    if (!confirmed) return
    setWsBusy(true)
    const res = await deleteWorkspace(id)
    setWsBusy(false)
    setWsNotice({ type: res.success ? 'success' : 'error', text: res.message })
    window.setTimeout(() => setWsNotice(null), 4000)
  }

  const handleBackupDatabase = async (): Promise<void> => {
    setBackingUp(true)
    const res = await window.laStudio.system.backupDatabase()
    setBackingUp(false)

    if (res.success && res.data) {
      showDbNotice(
        'success',
        `${res.message} (${formatBytes(res.data.sizeBytes)}) — ${res.data.filePath}`
      )
    } else if (res.message !== 'Backup dibatalkan.') {
      showDbNotice('error', res.message)
    }
  }

  const handlePickRestoreFile = async (): Promise<void> => {
    setPickingRestore(true)
    const res = await window.laStudio.system.pickRestoreDatabase()
    setPickingRestore(false)

    if (res.success && res.data) {
      setRestorePreview(res.data)
    } else if (res.message !== 'Pemilihan file dibatalkan.') {
      showDbNotice('error', res.message)
    }
  }

  const handleConfirmRestore = async (): Promise<void> => {
    if (!restorePreview) return
    setRestoring(true)
    const res = await window.laStudio.system.restoreDatabase(restorePreview.filePath)
    setRestoring(false)

    if (res.success && res.data) {
      setRestorePreview(null)
      await syncWorkspace('resume')
      showDbNotice('success', res.message)
    } else {
      showDbNotice('error', res.message)
    }
  }

  const languageOptions: Array<{ value: AppLanguage; label: string; detail: string; flag: string }> = [
    {
      value: 'id',
      label: 'Bahasa Indonesia',
      detail: 'Standar Perpustakaan & Kearsipan RI',
      flag: flagId
    },
    {
      value: 'en',
      label: 'English',
      detail: 'International Interface',
      flag: flagEn
    }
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
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full ring-1 ring-[var(--la-border-gold)]">
                    <img
                      src={opt.flag}
                      alt={opt.label}
                      className="h-full w-full scale-[1.28] object-cover"
                    />
                  </span>
                  <div className="min-w-0">
                    <div className="truncate text-xs font-semibold">{opt.label}</div>
                    <div className="mt-0.5 truncate text-[11px] text-[var(--la-ink-muted)]">
                      {opt.detail}
                    </div>
                  </div>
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

      {/* Local SQLite database info + Backup & Restore */}
      <div className="la-panel rounded-xl p-5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <IconLocalVault className="h-4 w-4 text-[var(--la-archives)]" />
            <h2 className="text-sm font-semibold text-[var(--la-ink)]">
              {t.settings.storageTitle}
            </h2>
          </div>
          {dbInfo && (
            <div className="flex items-center gap-2 text-[11px] font-medium text-[var(--la-ink-muted)] tabular-nums">
              <span className="rounded-md bg-[var(--la-surface-subtle)] px-2 py-0.5">
                {dbInfo.booksCount} {t.hub.titlesUnit}
              </span>
              <span className="rounded-md bg-[var(--la-surface-subtle)] px-2 py-0.5">
                {dbInfo.archivesCount} {t.hub.filesUnit}
              </span>
            </div>
          )}
        </div>
        <p className="mt-1 text-xs text-[var(--la-ink-muted)]">{t.settings.storageDesc}</p>

        <div className="mt-3 rounded-lg border border-[var(--la-border)] bg-[var(--la-surface-subtle)] p-3 font-mono text-xs break-all text-[var(--la-ink-secondary)]">
          {dbInfo?.dbPath ?? t.settings.loadingDb}
        </div>

        {dbNotice && (
          <div
            className={cn(
              'mt-3 flex items-start gap-2 rounded-lg border px-3 py-2 text-xs font-medium',
              dbNotice.type === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-300'
                : 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-300'
            )}
          >
            {dbNotice.type === 'success' ? (
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            ) : (
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            )}
            <span className="break-all">{dbNotice.text}</span>
          </div>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={backingUp || restoring}
            onClick={() => void handleBackupDatabase()}
            className="la-btn-3d inline-flex items-center gap-1.5 rounded-lg bg-[var(--la-ink)] px-3.5 py-2 text-xs font-semibold text-[var(--la-surface)] disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" />
            {backingUp ? t.settings.backingUp : t.settings.backupBtn}
          </button>

          <button
            type="button"
            disabled={pickingRestore || restoring || backingUp}
            onClick={() => void handlePickRestoreFile()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--la-border)] bg-[var(--la-surface)] px-3.5 py-2 text-xs font-medium text-[var(--la-ink-secondary)] transition-colors hover:border-[var(--la-border-strong)] hover:text-[var(--la-ink)] disabled:opacity-50"
          >
            <Upload className="h-3.5 w-3.5 text-[var(--la-archives)]" />
            {pickingRestore || restoring ? t.settings.restoring : t.settings.restoreBtn}
          </button>
        </div>

        <p className="mt-2.5 flex items-center gap-1.5 text-[11px] text-[var(--la-ink-muted)]">
          <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[var(--la-archives)]" />
          <span>{t.settings.backupNote}</span>
        </p>
      </div>

      {/* Multi-Workspace / Proyek Terpisah */}
      <div className="la-panel rounded-xl p-5">
        <div className="flex items-center gap-2">
          <Layers className="h-4 w-4 text-[var(--la-accent)]" />
          <h2 className="text-sm font-semibold text-[var(--la-ink)]">
            {tr(
              'Multi-Workspace / Proyek Koleksi Terpisah',
              'Multi-Workspace / Separate Collection Projects'
            )}
          </h2>
        </div>
        <p className="mt-1 text-xs text-[var(--la-ink-muted)]">
          {tr(
            'Pisahkan database buku, daftar arsip, dan kamus JRA per unit kerja, cabang perpustakaan, atau proyek pemberkasan tahunan. Pindah workspace cukup 1 klik tanpa restart.',
            'Separate book databases, archive registers, and JRA dictionaries per department, library branch, or annual filing project. Switch workspaces in 1 click without restarting.'
          )}
        </p>

        {wsNotice && (
          <div
            className={cn(
              'mt-3 flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium',
              wsNotice.type === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-300'
                : 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-300'
            )}
          >
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
            <span>{wsNotice.text}</span>
          </div>
        )}

        <div className="mt-4 divide-y divide-[var(--la-border)] rounded-xl border border-[var(--la-border)]">
          {workspacesState.workspaces.map((ws) => {
            const isActive = ws.id === workspacesState.activeWorkspaceId
            return (
              <div
                key={ws.id}
                className={cn(
                  'flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs',
                  isActive && 'bg-[var(--la-accent-soft)]/50'
                )}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="truncate font-semibold text-[var(--la-ink)]">{ws.name}</span>
                    {isActive && (
                      <span className="rounded bg-[var(--la-accent)] px-1.5 py-0.5 text-[9px] font-bold text-white uppercase">
                        {tr('Aktif', 'Active')}
                      </span>
                    )}
                  </div>
                  <div className="mt-0.5 truncate font-mono text-[10px] text-[var(--la-ink-muted)]">
                    {ws.description ? `${ws.description} • ` : ''}
                    {ws.dbFileName}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  {!isActive && (
                    <button
                      type="button"
                      disabled={wsBusy}
                      onClick={() => void switchActiveWorkspace(ws.id)}
                      className="rounded-md border border-[var(--la-border)] bg-[var(--la-surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--la-ink)] hover:border-[var(--la-accent)]"
                    >
                      {tr('Aktifkan', 'Activate')}
                    </button>
                  )}
                  {ws.id !== 'default' && (
                    <button
                      type="button"
                      disabled={wsBusy}
                      onClick={() => void handleDeleteWorkspace(ws.id, ws.name)}
                      title={tr('Hapus workspace', 'Delete workspace')}
                      className="rounded-md p-1.5 text-[var(--la-ink-muted)] hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>

        <form onSubmit={(e) => void handleCreateWorkspace(e)} className="mt-3 grid gap-2 sm:grid-cols-12">
          <input
            type="text"
            value={wsName}
            onChange={(e) => setWsName(e.target.value)}
            placeholder={tr(
              'Nama proyek (mis. Arsip Keuangan 2026)',
              'Project name (e.g., Finance Archives 2026)'
            )}
            className="la-input rounded-lg px-3 py-2 text-xs sm:col-span-5"
          />
          <input
            type="text"
            value={wsDesc}
            onChange={(e) => setWsDesc(e.target.value)}
            placeholder={tr('Keterangan singkat (opsional)', 'Short description (optional)')}
            className="la-input rounded-lg px-3 py-2 text-xs sm:col-span-4"
          />
          <button
            type="submit"
            disabled={wsBusy || !wsName.trim()}
            className="la-btn-3d inline-flex items-center justify-center gap-1 rounded-lg bg-[var(--la-ink)] px-3 py-2 text-xs font-semibold text-[var(--la-surface)] disabled:opacity-50 sm:col-span-3"
          >
            <Plus className="h-3.5 w-3.5" />
            {tr('Buat Baru', 'Create New')}
          </button>
        </form>
      </div>

      {/* Custom DDC & JRA Dictionaries */}
      <DictionaryManagerCard />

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

      {/* Restore confirmation modal */}
      {restorePreview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-xs">
          <div className="la-panel w-full max-w-md rounded-2xl p-5 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-950/70 dark:text-amber-400">
                  <AlertTriangle className="h-4.5 w-4.5" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-[var(--la-ink)]">
                    {t.settings.restoreConfirmTitle}
                  </h3>
                  <p className="font-mono text-[11px] text-[var(--la-ink-muted)]">
                    {restorePreview.fileName} ({formatBytes(restorePreview.sizeBytes)})
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={restoring}
                onClick={() => setRestorePreview(null)}
                className="rounded-lg p-1 text-[var(--la-ink-muted)] hover:bg-[var(--la-surface-subtle)] hover:text-[var(--la-ink)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-3 text-xs leading-relaxed text-[var(--la-ink-secondary)]">
              {t.settings.restoreConfirmDesc}
            </p>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-[var(--la-border)] bg-[var(--la-surface-subtle)] p-3">
                <div className="text-[11px] font-medium text-[var(--la-ink-muted)]">
                  {t.settings.restoreCurrentData}
                </div>
                <div className="mt-1.5 space-y-0.5 text-xs font-semibold text-[var(--la-ink)] tabular-nums">
                  <div>
                    {dbInfo?.booksCount ?? 0} {t.hub.titlesUnit}
                  </div>
                  <div>
                    {dbInfo?.archivesCount ?? 0} {t.hub.filesUnit}
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-[var(--la-archives)]/40 bg-[var(--la-archives-soft)] p-3">
                <div className="text-[11px] font-medium text-[var(--la-archives)]">
                  {t.settings.restoreBackupData}
                </div>
                <div className="mt-1.5 space-y-0.5 text-xs font-semibold text-[var(--la-ink)] tabular-nums">
                  <div>
                    {restorePreview.booksCount} {t.hub.titlesUnit}
                  </div>
                  <div>
                    {restorePreview.archivesCount} {t.hub.filesUnit}
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={restoring}
                onClick={() => setRestorePreview(null)}
                className="rounded-lg border border-[var(--la-border)] bg-[var(--la-surface)] px-3.5 py-2 text-xs font-medium text-[var(--la-ink-secondary)] hover:text-[var(--la-ink)] disabled:opacity-50"
              >
                {t.settings.restoreCancel}
              </button>
              <button
                type="button"
                disabled={restoring}
                onClick={() => void handleConfirmRestore()}
                className="la-btn-3d inline-flex items-center gap-1.5 rounded-lg bg-[var(--la-archives)] px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
              >
                <Upload className="h-3.5 w-3.5" />
                {restoring ? t.settings.restoring : t.settings.restoreConfirmBtn}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

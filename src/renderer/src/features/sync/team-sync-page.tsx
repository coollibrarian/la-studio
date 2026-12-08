import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle,
  ArrowDownToLine,
  ArrowUpFromLine,
  CheckCircle2,
  Download,
  FolderSync,
  History,
  Lock,
  PackageCheck,
  RefreshCw,
  Search,
  Trash2,
  Unlink,
  Upload
} from 'lucide-react'
import type {
  AuditEntityType,
  AuditLogEntry,
  SharedFolderSyncStatus,
  SyncConflictStrategy,
  SyncMergePreview
} from '../../../../shared/types'
import { useAppStore } from '../../stores/use-app-store'
import { cn } from '../../utils/cn'
import { useLang } from '../../utils/i18n'

type SyncTab = 'package' | 'shared-folder' | 'audit'

export function TeamSyncPage(): React.JSX.Element {
  const { dbInfo, refreshDbInfo } = useAppStore()
  const { tr } = useLang()

  const [tab, setTab] = useState<SyncTab>('package')
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  // Merge preview state (shared between .lastudio-sync import & LAN shared folder pull)
  const [preview, setPreview] = useState<SyncMergePreview | null>(null)
  const [strategy, setStrategy] = useState<SyncConflictStrategy>('skip-existing')

  // Shared folder state
  const [sharedStatus, setSharedStatus] = useState<SharedFolderSyncStatus | null>(null)

  // Audit log state
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([])
  const [auditFilter, setAuditFilter] = useState<AuditEntityType | 'all'>('all')
  const [auditQuery, setAuditQuery] = useState('')

  const showNotice = useCallback((type: 'success' | 'error', text: string) => {
    setNotice({ type, text })
    window.setTimeout(() => setNotice(null), 5500)
  }, [])

  const loadSharedStatus = useCallback(async () => {
    const res = await window.laStudio.teamSync.getSharedStatus()
    if (res.success && res.data) setSharedStatus(res.data)
  }, [])

  const loadAuditLogs = useCallback(async (filter: AuditEntityType | 'all' = auditFilter) => {
    const res = await window.laStudio.audit.list(filter)
    if (res.success && res.data) setAuditLogs(res.data)
  }, [auditFilter])

  useEffect(() => {
    void loadSharedStatus()
    void loadAuditLogs()
  }, [loadSharedStatus, loadAuditLogs])

  const handleExportPackage = async (): Promise<void> => {
    setBusy(true)
    const res = await window.laStudio.teamSync.exportPackage()
    setBusy(false)
    if (res.success) {
      showNotice('success', res.message)
      void loadAuditLogs()
    } else if (!res.message.includes('dibatalkan')) {
      showNotice('error', res.message)
    }
  }

  const handlePickPackagePreview = async (): Promise<void> => {
    setBusy(true)
    const res = await window.laStudio.teamSync.pickPreview()
    setBusy(false)
    if (res.success && res.data) {
      setPreview(res.data)
      setStrategy('skip-existing')
    } else if (!res.message.includes('dibatalkan')) {
      showNotice('error', res.message)
    }
  }

  const handleApplyMerge = async (): Promise<void> => {
    if (!preview) return
    setBusy(true)
    const res = await window.laStudio.teamSync.applyMerge(preview.filePath, strategy)
    setBusy(false)
    if (res.success) {
      setPreview(null)
      await refreshDbInfo()
      await loadAuditLogs()
      await loadSharedStatus()
      showNotice('success', res.message)
    } else {
      showNotice('error', res.message)
    }
  }

  const handlePickSharedFolder = async (): Promise<void> => {
    setBusy(true)
    const res = await window.laStudio.teamSync.pickSharedFolder()
    setBusy(false)
    if (res.success && res.data) {
      setSharedStatus(res.data)
      void loadAuditLogs()
      showNotice('success', res.message)
    } else if (!res.message.includes('dibatalkan')) {
      showNotice('error', res.message)
    }
  }

  const handleClearSharedFolder = async (): Promise<void> => {
    const res = await window.laStudio.teamSync.clearSharedFolder()
    if (res.success && res.data) {
      setSharedStatus(res.data)
      showNotice('success', res.message)
    }
  }

  const handlePushShared = async (): Promise<void> => {
    setBusy(true)
    const res = await window.laStudio.teamSync.pushShared()
    setBusy(false)
    if (res.success && res.data) {
      setSharedStatus(res.data)
      void loadAuditLogs()
      showNotice('success', res.message)
    } else {
      showNotice('error', res.message)
    }
  }

  const handlePullSharedPreview = async (): Promise<void> => {
    setBusy(true)
    const res = await window.laStudio.teamSync.pullSharedPreview()
    setBusy(false)
    if (res.success && res.data) {
      setPreview(res.data)
      setStrategy('skip-existing')
    } else {
      showNotice('error', res.message)
    }
  }

  const handleExportAuditCsv = async (): Promise<void> => {
    const res = await window.laStudio.audit.exportCsv()
    if (res.success) showNotice('success', res.message)
    else if (!res.message.includes('dibatalkan')) showNotice('error', res.message)
  }

  const handleClearAudit = async (): Promise<void> => {
    const ok = window.confirm(
      tr(
        'Bersihkan seluruh riwayat aktivitas (Audit Log) di workspace ini?',
        'Clear all activity logs (Audit Log) in this workspace?'
      )
    )
    if (!ok) return
    const res = await window.laStudio.audit.clear()
    if (res.success) {
      setAuditLogs([])
      showNotice('success', res.message)
    }
  }

  const filteredAuditLogs = useMemo(() => {
    const q = auditQuery.trim().toLowerCase()
    if (!q) return auditLogs
    return auditLogs.filter((l) =>
      `${l.action} ${l.entitySummary} ${l.actorName} ${l.details}`.toLowerCase().includes(q)
    )
  }, [auditLogs, auditQuery])

  const tabs: Array<{ id: SyncTab; label: string; icon: typeof PackageCheck }> = [
    {
      id: 'package',
      label: tr('Paket Sinkronisasi (.lastudio-sync)', 'Sync Package (.lastudio-sync)'),
      icon: PackageCheck
    },
    {
      id: 'shared-folder',
      label: tr('Folder Bersama / LAN Sync', 'Shared Folder / LAN Sync'),
      icon: FolderSync
    },
    {
      id: 'audit',
      label: tr('Riwayat Aktivitas (Audit Log)', 'Activity Audit Log'),
      icon: History
    }
  ]

  return (
    <div className="space-y-5">
      {notice && (
        <div
          className={cn(
            'flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-medium',
            notice.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-300'
              : 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-300'
          )}
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span className="break-all">{notice.text}</span>
        </div>
      )}

      {/* Tabs */}
      <div className="inline-flex flex-wrap gap-1 rounded-xl border border-[var(--la-border)] bg-[var(--la-surface)] p-1">
        {tabs.map((item) => {
          const Icon = item.icon
          const active = tab === item.id
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors',
                active
                  ? 'bg-[var(--la-ink)] text-[var(--la-surface)]'
                  : 'text-[var(--la-ink-secondary)] hover:text-[var(--la-ink)]'
              )}
            >
              <Icon className="h-3.5 w-3.5" />
              {item.label}
            </button>
          )
        })}
      </div>

      {/* TAB 1: SYNC PACKAGE */}
      {tab === 'package' && (
        <div className="grid gap-4 md:grid-cols-2">
          <div className="la-panel flex flex-col justify-between space-y-4 rounded-xl p-5">
            <div>
              <div className="flex items-center gap-2">
                <Upload className="h-4 w-4 text-[var(--la-accent)]" />
                <h2 className="text-sm font-semibold text-[var(--la-ink)]">
                  {tr('Ekspor Paket Sinkronisasi Tim', 'Export Team Sync Package')}
                </h2>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-[var(--la-ink-secondary)]">
                {tr(
                  'Kemas seluruh katalog buku, daftar arsip, kamus DDC/JRA, dan preset rename di workspace aktif menjadi 1 file .lastudio-sync untuk dibagikan ke rekan tim.',
                  'Bundle all books, archives, DDC/JRA dictionaries, and rename presets in the active workspace into a single .lastudio-sync file to share with teammates.'
                )}
              </p>
              <div className="mt-3 flex flex-wrap gap-2 text-[11px] text-[var(--la-ink-muted)]">
                <span className="rounded-md border border-[var(--la-border)] bg-[var(--la-surface-subtle)] px-2.5 py-1 font-mono">
                  {dbInfo?.booksCount ?? 0} {tr('buku', 'books')}
                </span>
                <span className="rounded-md border border-[var(--la-border)] bg-[var(--la-surface-subtle)] px-2.5 py-1 font-mono">
                  {dbInfo?.archivesCount ?? 0} {tr('arsip', 'archives')}
                </span>
              </div>
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleExportPackage()}
              className="la-btn-3d inline-flex w-fit items-center gap-1.5 rounded-lg bg-[var(--la-ink)] px-4 py-2 text-xs font-semibold text-[var(--la-surface)] disabled:opacity-50"
            >
              <Download className="h-3.5 w-3.5" />
              {tr('Ekspor .lastudio-sync', 'Export .lastudio-sync')}
            </button>
          </div>

          <div className="la-panel flex flex-col justify-between space-y-4 rounded-xl p-5">
            <div>
              <div className="flex items-center gap-2">
                <ArrowDownToLine className="h-4 w-4 text-[var(--la-archives)]" />
                <h2 className="text-sm font-semibold text-[var(--la-ink)]">
                  {tr('Impor & Gabung Paket Tim', 'Import & Merge Team Package')}
                </h2>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-[var(--la-ink-secondary)]">
                {tr(
                  'Gabungkan hasil input dari laptop rekan kerja tanpa menghapus data lokal. Dilengkapi deteksi duplikat otomatis (ISBN / Nomor Berkas) dan pilihan resolusi konflik.',
                  'Merge records from a teammate’s computer without wiping local data. Includes automatic duplicate detection (ISBN / File Code) and conflict resolution.'
                )}
              </p>
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={() => void handlePickPackagePreview()}
              className="la-btn-3d inline-flex w-fit items-center gap-1.5 rounded-lg bg-[var(--la-archives)] px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
            >
              <PackageCheck className="h-3.5 w-3.5" />
              {tr('Pilih File .lastudio-sync', 'Choose .lastudio-sync File')}
            </button>
          </div>
        </div>
      )}

      {/* TAB 2: SHARED FOLDER / LAN SYNC */}
      {tab === 'shared-folder' && (
        <div className="la-panel space-y-4 rounded-xl p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-[var(--la-ink)]">
                {tr('Sinkronisasi Folder Bersama (LAN / NAS / Cloud Drive)', 'Shared Folder Sync (LAN / NAS / Cloud Drive)')}
              </h2>
              <p className="mt-0.5 text-xs text-[var(--la-ink-muted)]">
                {tr(
                  'Hubungkan ke folder jaringan kantor (SMB/NAS) atau folder Google Drive / OneDrive Desktop untuk berbagi data antar staf dengan mekanisme file lock aman.',
                  'Connect to a local network share (SMB/NAS) or Google Drive / OneDrive Desktop folder to sync safely across staff devices with lockfile protection.'
                )}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void loadSharedStatus()}
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--la-border)] bg-[var(--la-surface-subtle)] px-2.5 py-2 text-xs font-medium text-[var(--la-ink-secondary)] hover:text-[var(--la-ink)]"
              >
                <RefreshCw className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void handlePickSharedFolder()}
                className="la-btn-3d inline-flex items-center gap-1.5 rounded-lg bg-[var(--la-ink)] px-3.5 py-2 text-xs font-semibold text-[var(--la-surface)] disabled:opacity-50"
              >
                <FolderSync className="h-3.5 w-3.5" />
                {sharedStatus?.folderPath
                  ? tr('Ganti Folder', 'Change Folder')
                  : tr('Pilih Folder Bersama', 'Choose Shared Folder')}
              </button>
            </div>
          </div>

          {sharedStatus?.folderPath ? (
            <div className="space-y-4 rounded-xl border border-[var(--la-border)] bg-[var(--la-surface-subtle)]/50 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <div className="text-[11px] text-[var(--la-ink-muted)]">
                    {tr('Lokasi Folder Terhubung:', 'Connected Folder Path:')}
                  </div>
                  <div className="mt-0.5 break-all font-mono font-semibold text-[var(--la-ink)]">
                    {sharedStatus.folderPath}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void handleClearSharedFolder()}
                  className="inline-flex items-center gap-1 rounded-md border border-[var(--la-border)] bg-[var(--la-surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--la-ink-muted)] hover:text-rose-600"
                >
                  <Unlink className="h-3 w-3" />
                  {tr('Lepas', 'Disconnect')}
                </button>
              </div>

              <div className="flex flex-wrap gap-3 text-[11px]">
                <span
                  className={cn(
                    'rounded-md px-2 py-1 font-medium',
                    sharedStatus.folderExists
                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                      : 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                  )}
                >
                  {sharedStatus.folderExists
                    ? tr('Folder Terjangkau', 'Folder Reachable')
                    : tr('Folder Tidak Ditemukan', 'Folder Unreachable')}
                </span>
                <span className="rounded-md border border-[var(--la-border)] bg-[var(--la-surface)] px-2 py-1 text-[var(--la-ink-secondary)]">
                  {sharedStatus.syncFileExists
                    ? tr(
                        `File tim tersedia (diubah: ${new Date(sharedStatus.syncFileModifiedAt).toLocaleString()})`,
                        `Team sync file found (updated: ${new Date(sharedStatus.syncFileModifiedAt).toLocaleString()})`
                      )
                    : tr('Belum ada file sinkronisasi di folder ini', 'No sync file in this folder yet')}
                </span>
                {sharedStatus.isLocked && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-amber-100 px-2 py-1 font-semibold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                    <Lock className="h-3 w-3" />
                    {tr(`Dikunci oleh ${sharedStatus.lockOwner}`, `Locked by ${sharedStatus.lockOwner}`)}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <button
                  type="button"
                  disabled={busy || !sharedStatus.folderExists || sharedStatus.isLocked}
                  onClick={() => void handlePushShared()}
                  className="la-btn-3d inline-flex items-center gap-1.5 rounded-lg bg-[var(--la-ink)] px-4 py-2 text-xs font-semibold text-[var(--la-surface)] disabled:opacity-50"
                >
                  <ArrowUpFromLine className="h-3.5 w-3.5" />
                  {tr('Push Data ke Folder Bersama', 'Push Data to Shared Folder')}
                </button>
                <button
                  type="button"
                  disabled={busy || !sharedStatus.syncFileExists}
                  onClick={() => void handlePullSharedPreview()}
                  className="la-btn-3d inline-flex items-center gap-1.5 rounded-lg bg-[var(--la-archives)] px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
                >
                  <ArrowDownToLine className="h-3.5 w-3.5" />
                  {tr('Pull & Pratinjau Gabungan', 'Pull & Preview Merge')}
                </button>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-[var(--la-border)] py-10 text-center text-xs text-[var(--la-ink-muted)]">
              {tr(
                'Belum ada folder bersama yang terhubung. Klik "Pilih Folder Bersama" untuk memulai sinkronisasi LAN / Cloud Drive.',
                'No shared folder connected yet. Click "Choose Shared Folder" to start LAN / Cloud Drive sync.'
              )}
            </div>
          )}
        </div>
      )}

      {/* SHARED MERGE PREVIEW & CONFLICT RESOLUTION CARD */}
      {preview && (tab === 'package' || tab === 'shared-folder') && (
        <div className="la-panel space-y-4 rounded-xl border-2 border-[var(--la-accent)]/50 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-[var(--la-ink)]">
                {tr('Pratinjau Penggabungan & Resolusi Konflik', 'Merge Preview & Conflict Resolution')}
              </h3>
              <p className="text-[11px] text-[var(--la-ink-muted)]">
                {preview.fileName} • {tr('Dari:', 'From:')}{' '}
                <strong>{preview.meta.exportedBy}</strong>
                {preview.meta.institutionName ? ` (${preview.meta.institutionName})` : ''} •{' '}
                {preview.meta.workspaceName}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setPreview(null)}
              className="rounded-lg border border-[var(--la-border)] px-2.5 py-1 text-xs text-[var(--la-ink-muted)] hover:text-[var(--la-ink)]"
            >
              {tr('Batal', 'Cancel')}
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-4">
            <div className="rounded-lg border border-[var(--la-border)] bg-[var(--la-surface-subtle)] p-3 text-xs">
              <div className="text-[11px] text-[var(--la-ink-muted)]">{tr('Buku Baru', 'New Books')}</div>
              <div className="mt-0.5 font-mono text-lg font-bold text-emerald-600 dark:text-emerald-400">
                +{preview.newBooksCount}
              </div>
            </div>
            <div className="rounded-lg border border-[var(--la-border)] bg-[var(--la-surface-subtle)] p-3 text-xs">
              <div className="text-[11px] text-[var(--la-ink-muted)]">{tr('Konflik Buku', 'Book Conflicts')}</div>
              <div className="mt-0.5 font-mono text-lg font-bold text-amber-600 dark:text-amber-400">
                {preview.conflictBooksCount}
              </div>
            </div>
            <div className="rounded-lg border border-[var(--la-border)] bg-[var(--la-surface-subtle)] p-3 text-xs">
              <div className="text-[11px] text-[var(--la-ink-muted)]">{tr('Arsip Baru', 'New Archives')}</div>
              <div className="mt-0.5 font-mono text-lg font-bold text-emerald-600 dark:text-emerald-400">
                +{preview.newArchivesCount}
              </div>
            </div>
            <div className="rounded-lg border border-[var(--la-border)] bg-[var(--la-surface-subtle)] p-3 text-xs">
              <div className="text-[11px] text-[var(--la-ink-muted)]">{tr('Konflik Arsip', 'Archive Conflicts')}</div>
              <div className="mt-0.5 font-mono text-lg font-bold text-amber-600 dark:text-amber-400">
                {preview.conflictArchivesCount}
              </div>
            </div>
          </div>

          {(preview.sampleBookConflicts.length > 0 || preview.sampleArchiveConflicts.length > 0) && (
            <div className="rounded-lg border border-amber-200 bg-amber-50/60 p-3 text-xs dark:border-amber-900/60 dark:bg-amber-950/20">
              <div className="flex items-center gap-1.5 font-semibold text-amber-800 dark:text-amber-300">
                <AlertTriangle className="h-3.5 w-3.5" />
                {tr('Contoh Data Duplikat / Konflik Terdeteksi:', 'Sample Duplicate / Conflict Records Detected:')}
              </div>
              <ul className="mt-1.5 space-y-1 text-[11px] text-[var(--la-ink-secondary)]">
                {[...preview.sampleBookConflicts, ...preview.sampleArchiveConflicts]
                  .slice(0, 5)
                  .map((c) => (
                    <li key={c.key} className="truncate">
                      • <strong>{c.label}</strong> ({tr('Lokal:', 'Local:')} {c.localSummary} →{' '}
                      {tr('Masuk:', 'Incoming:')} {c.incomingSummary})
                    </li>
                  ))}
              </ul>
            </div>
          )}

          <div>
            <div className="mb-2 text-xs font-semibold text-[var(--la-ink)]">
              {tr('Pilih Strategi Jika Ada Data Duplikat / Konflik:', 'Choose Conflict Resolution Strategy:')}
            </div>
            <div className="grid gap-2.5 sm:grid-cols-3">
              {(
                [
                  {
                    id: 'skip-existing',
                    title: tr('Lewati Duplikat (Aman)', 'Skip Duplicates (Safe)'),
                    desc: tr('Pertahankan data lokal, hanya tambahkan data baru.', 'Keep local records, only insert brand-new ones.')
                  },
                  {
                    id: 'overwrite-existing',
                    title: tr('Timpa dengan Data Masuk', 'Overwrite with Incoming'),
                    desc: tr('Perbarui data lokal yang cocok dengan versi terbaru tim.', 'Update matching local records with incoming team data.')
                  },
                  {
                    id: 'keep-both',
                    title: tr('Simpan Keduanya', 'Keep Both Copies'),
                    desc: tr('Tambahkan semua data masuk tanpa menimpa lokal.', 'Insert all incoming records alongside local records.')
                  }
                ] as Array<{ id: SyncConflictStrategy; title: string; desc: string }>
              ).map((opt) => (
                <label
                  key={opt.id}
                  className={cn(
                    'flex cursor-pointer items-start gap-2 rounded-lg border p-3 text-xs',
                    strategy === opt.id
                      ? 'border-[var(--la-accent)] bg-[var(--la-surface-subtle)]'
                      : 'border-[var(--la-border)] bg-[var(--la-surface)]'
                  )}
                >
                  <input
                    type="radio"
                    name="conflictStrategy"
                    checked={strategy === opt.id}
                    onChange={() => setStrategy(opt.id)}
                    className="mt-0.5 accent-[var(--la-accent)]"
                  />
                  <div>
                    <div className="font-semibold text-[var(--la-ink)]">{opt.title}</div>
                    <div className="mt-0.5 text-[11px] text-[var(--la-ink-muted)]">{opt.desc}</div>
                  </div>
                </label>
              ))}
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleApplyMerge()}
              className="la-btn-3d inline-flex items-center gap-1.5 rounded-lg bg-[var(--la-ink)] px-5 py-2 text-xs font-semibold text-[var(--la-surface)] disabled:opacity-50"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              {busy
                ? tr('Menggabungkan Data...', 'Merging Data...')
                : tr('Terapkan Penggabungan Sekarang', 'Apply Merge Now')}
            </button>
          </div>
        </div>
      )}

      {/* TAB 3: AUDIT LOG */}
      {tab === 'audit' && (
        <div className="la-panel space-y-4 rounded-xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'all', label: tr('Semua', 'All') },
                  { id: 'sync', label: tr('Sinkronisasi', 'Sync') },
                  { id: 'book', label: tr('Buku', 'Books') },
                  { id: 'archive', label: tr('Arsip', 'Archives') },
                  { id: 'system', label: tr('Sistem', 'System') }
                ] as Array<{ id: AuditEntityType | 'all'; label: string }>
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => {
                    setAuditFilter(f.id)
                    void loadAuditLogs(f.id)
                  }}
                  className={cn(
                    'rounded-lg px-2.5 py-1 text-xs font-medium transition-colors',
                    auditFilter === f.id
                      ? 'bg-[var(--la-ink)] text-[var(--la-surface)]'
                      : 'border border-[var(--la-border)] bg-[var(--la-surface-subtle)] text-[var(--la-ink-secondary)]'
                  )}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute top-2 left-2.5 h-3.5 w-3.5 text-[var(--la-ink-muted)]" />
                <input
                  type="text"
                  value={auditQuery}
                  onChange={(e) => setAuditQuery(e.target.value)}
                  placeholder={tr('Cari aktivitas...', 'Search logs...')}
                  className="la-input rounded-lg py-1.5 pr-3 pl-8 text-xs"
                />
              </div>
              <button
                type="button"
                onClick={() => void handleExportAuditCsv()}
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--la-border)] bg-[var(--la-surface-subtle)] px-2.5 py-1.5 text-xs font-medium text-[var(--la-ink)]"
              >
                <Download className="h-3.5 w-3.5" />
                CSV
              </button>
              <button
                type="button"
                onClick={() => void handleClearAudit()}
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--la-border)] bg-[var(--la-surface-subtle)] px-2.5 py-1.5 text-xs font-medium text-[var(--la-ink-muted)] hover:text-rose-600"
              >
                <Trash2 className="h-3.5 w-3.5" />
                {tr('Bersihkan', 'Clear')}
              </button>
            </div>
          </div>

          {filteredAuditLogs.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[var(--la-border)] py-10 text-center text-xs text-[var(--la-ink-muted)]">
              {tr(
                'Belum ada riwayat aktivitas tercatat di workspace ini.',
                'No activity logs recorded in this workspace yet.'
              )}
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-[var(--la-border)]">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--la-border)] bg-[var(--la-surface-subtle)] text-[10px] font-semibold tracking-wider text-[var(--la-ink-muted)] uppercase">
                    <th className="px-3 py-2">{tr('Waktu', 'Timestamp')}</th>
                    <th className="px-3 py-2">{tr('Aksi', 'Action')}</th>
                    <th className="px-3 py-2">{tr('Petugas', 'Actor')}</th>
                    <th className="px-3 py-2">{tr('Ringkasan & Detail', 'Summary & Details')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--la-border)]">
                  {filteredAuditLogs.map((log) => (
                    <tr key={log.id}>
                      <td className="px-3 py-2 font-mono text-[11px] whitespace-nowrap text-[var(--la-ink-muted)]">
                        {log.createdAt}
                      </td>
                      <td className="px-3 py-2 whitespace-nowrap">
                        <span className="rounded bg-[var(--la-surface-subtle)] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--la-ink)] ring-1 ring-[var(--la-border)]">
                          {log.action}
                        </span>
                      </td>
                      <td className="px-3 py-2 whitespace-nowrap text-[var(--la-ink-secondary)]">
                        {log.actorName}
                      </td>
                      <td className="px-3 py-2">
                        <div className="font-medium text-[var(--la-ink)]">{log.entitySummary}</div>
                        {log.details && (
                          <div className="mt-0.5 font-mono text-[10px] break-all text-[var(--la-ink-muted)]">
                            {log.details}
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

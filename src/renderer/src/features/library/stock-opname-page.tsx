import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  FileSpreadsheet,
  FileText,
  Plus,
  ScanBarcode,
  Search,
  Trash2,
  Volume2,
  VolumeX
} from 'lucide-react'
import type {
  StockOpnameItem,
  StockOpnameItemStatus,
  StockOpnameSession
} from '../../../../shared/types'
import { useAppStore } from '../../stores/use-app-store'
import { cn } from '../../utils/cn'
import { useLang } from '../../utils/i18n'
import { buildStockOpnameReportPdfHtml } from './stock-opname-report-template'

type FilterTab = 'all' | StockOpnameItemStatus

function playScanBeep(kind: 'found' | 'already-scanned' | 'unregistered'): void {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!AudioCtx) return
    const ctx = new AudioCtx()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.connect(gain)
    gain.connect(ctx.destination)

    if (kind === 'found') {
      osc.type = 'sine'
      osc.frequency.setValueAtTime(880, ctx.currentTime)
      gain.gain.setValueAtTime(0.12, ctx.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.14)
      osc.start()
      osc.stop(ctx.currentTime + 0.14)
    } else if (kind === 'already-scanned') {
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(520, ctx.currentTime)
      gain.gain.setValueAtTime(0.1, ctx.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.16)
      osc.start()
      osc.stop(ctx.currentTime + 0.16)
    } else {
      osc.type = 'sawtooth'
      osc.frequency.setValueAtTime(240, ctx.currentTime)
      gain.gain.setValueAtTime(0.12, ctx.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25)
      osc.start()
      osc.stop(ctx.currentTime + 0.25)
    }
  } catch {
    // Ignore audio context restriction errors
  }
}

export function StockOpnamePage(): React.JSX.Element {
  const { lang, tr } = useLang()
  const { settings } = useAppStore()
  const [sessions, setSessions] = useState<StockOpnameSession[]>([])
  const [activeSessionId, setActiveSessionId] = useState<number | null>(null)
  const [items, setItems] = useState<StockOpnameItem[]>([])
  const [loading, setLoading] = useState(true)

  const [newSessionName, setNewSessionName] = useState('')
  const [creatingSession, setCreatingSession] = useState(false)

  const [scanInput, setScanInput] = useState('')
  const [markDamagedMode, setMarkDamagedMode] = useState(false)
  const [soundEnabled, setSoundEnabled] = useState(true)
  const [scanFeedback, setScanFeedback] = useState<{
    outcome: 'found' | 'already-scanned' | 'unregistered'
    text: string
  } | null>(null)

  const [filterTab, setFilterTab] = useState<FilterTab>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [exportingCsv, setExportingCsv] = useState(false)
  const [exportingPdf, setExportingPdf] = useState(false)
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const scanInputRef = useRef<HTMLInputElement | null>(null)

  const showNotice = useCallback((type: 'success' | 'error', text: string) => {
    setNotice({ type, text })
    window.setTimeout(() => setNotice(null), 4500)
  }, [])

  const loadSessions = useCallback(async (preferredId?: number | null) => {
    setLoading(true)
    const res = await window.laStudio.stockOpname.listSessions()
    if (res.success && res.data) {
      setSessions(res.data)
      if (preferredId && res.data.some((s) => s.id === preferredId)) {
        setActiveSessionId(preferredId)
      } else if (res.data.length > 0) {
        setActiveSessionId((prev) =>
          prev && res.data!.some((s) => s.id === prev) ? prev : res.data![0].id
        )
      } else {
        setActiveSessionId(null)
      }
    }
    setLoading(false)
  }, [])

  const loadItems = useCallback(async (sessionId: number) => {
    const res = await window.laStudio.stockOpname.listItems(sessionId)
    if (res.success && res.data) {
      setItems(res.data)
    }
  }, [])

  useEffect(() => {
    void loadSessions()
  }, [loadSessions])

  useEffect(() => {
    if (activeSessionId !== null) {
      void loadItems(activeSessionId)
    } else {
      setItems([])
    }
  }, [activeSessionId, loadItems])

  const activeSession = useMemo(
    () => sessions.find((s) => s.id === activeSessionId) ?? null,
    [sessions, activeSessionId]
  )

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return items.filter((item) => {
      if (filterTab !== 'all' && item.status !== filterTab) return false
      if (!q) return true
      return (
        item.barcode.toLowerCase().includes(q) ||
        item.titleSnapshot.toLowerCase().includes(q) ||
        item.callNumberSnapshot.toLowerCase().includes(q)
      )
    })
  }, [items, filterTab, searchQuery])

  const handleCreateSession = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    const name =
      newSessionName.trim() ||
      `${tr('Stock Opname', 'Inventory Audit')} ${new Date().toLocaleDateString(
        lang === 'en' ? 'en-US' : 'id-ID',
        { month: 'long', year: 'numeric' }
      )}`
    setCreatingSession(true)
    const res = await window.laStudio.stockOpname.createSession(name)
    setCreatingSession(false)

    if (res.success && res.data) {
      setNewSessionName('')
      await loadSessions(res.data.id)
      showNotice('success', res.message)
      window.setTimeout(() => scanInputRef.current?.focus(), 80)
    } else {
      showNotice('error', res.message)
    }
  }

  const handleScanSubmit = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    if (!activeSessionId || !scanInput.trim()) return

    const code = scanInput.trim()
    setScanInput('')
    const res = await window.laStudio.stockOpname.scanBarcode(
      activeSessionId,
      code,
      markDamagedMode
    )

    if (res.success && res.data) {
      if (soundEnabled) playScanBeep(res.data.outcome)
      setScanFeedback({ outcome: res.data.outcome, text: res.data.message })
      await Promise.all([loadItems(activeSessionId), loadSessions(activeSessionId)])
    } else {
      showNotice('error', res.message)
    }

    scanInputRef.current?.focus()
  }

  const handleManualStatusChange = async (
    itemId: number,
    status: StockOpnameItemStatus
  ): Promise<void> => {
    if (!activeSessionId) return
    const res = await window.laStudio.stockOpname.updateItemStatus(itemId, status)
    if (res.success) {
      await Promise.all([loadItems(activeSessionId), loadSessions(activeSessionId)])
    }
  }

  const handleDeleteSession = async (session: StockOpnameSession): Promise<void> => {
    const confirmed = window.confirm(
      tr(
        `Hapus sesi stock opname "${session.name}" beserta seluruh hasil scannya?`,
        `Delete inventory audit session "${session.name}" and all its scan results?`
      )
    )
    if (!confirmed) return
    const res = await window.laStudio.stockOpname.deleteSession(session.id)
    if (res.success) {
      setScanFeedback(null)
      await loadSessions(null)
      showNotice('success', res.message)
    } else {
      showNotice('error', res.message)
    }
  }

  const handleExportCsv = async (): Promise<void> => {
    if (!activeSession) return
    setExportingCsv(true)
    const res = await window.laStudio.stockOpname.exportCsv(activeSession.id, activeSession.name)
    setExportingCsv(false)
    if (res.success && res.data) {
      showNotice('success', `${res.message} (${res.data.filePath})`)
    } else if (res.message !== 'Ekspor dibatalkan.') {
      showNotice('error', res.message)
    }
  }

  const handleExportPdf = async (): Promise<void> => {
    if (!activeSession) return
    setExportingPdf(true)
    const html = buildStockOpnameReportPdfHtml(activeSession, filteredItems, {
      institutionName: settings.institutionName,
      officerName: settings.profile.fullName,
      officerRole: settings.profile.roleTitle,
      officerId: settings.profile.employeeId,
      city: settings.profile.city,
      language: lang
    })
    const dateStamp = new Date().toISOString().slice(0, 10)
    const res = await window.laStudio.system.exportPdf({
      html,
      defaultFileName: `laporan-stock-opname-${dateStamp}.pdf`,
      landscape: false
    })
    setExportingPdf(false)
    if (res.success) showNotice('success', res.message)
    else if (res.message !== 'Ekspor PDF dibatalkan.') showNotice('error', res.message)
  }

  const progressPct =
    activeSession && activeSession.totalBooks > 0
      ? Math.round(
          ((activeSession.foundCount + activeSession.damagedCount) / activeSession.totalBooks) * 100
        )
      : 0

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

      {/* Session header + Create New Session */}
      <div className="la-panel flex flex-col gap-3 rounded-xl p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2.5">
          {sessions.length > 0 && (
            <select
              value={activeSessionId ?? ''}
              onChange={(e) => {
                setActiveSessionId(Number(e.target.value))
                setScanFeedback(null)
              }}
              className="la-input rounded-lg px-3 py-2 text-xs font-semibold"
            >
              {sessions.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.foundCount + s.damagedCount}/{s.totalBooks}{' '}
                  {tr('discan', 'scanned')})
                </option>
              ))}
            </select>
          )}
          {activeSession && (
            <button
              type="button"
              onClick={() => void handleDeleteSession(activeSession)}
              title={tr('Hapus sesi ini', 'Delete this session')}
              className="rounded-lg border border-[var(--la-border)] p-2 text-[var(--la-ink-muted)] hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <form onSubmit={(e) => void handleCreateSession(e)} className="flex flex-wrap gap-2">
          <input
            type="text"
            value={newSessionName}
            onChange={(e) => setNewSessionName(e.target.value)}
            placeholder={tr(
              'Nama sesi baru (mis. Inventarisasi Semester Genap 2026)',
              'New session name (e.g., Spring 2026 Inventory Audit)'
            )}
            className="la-input w-64 rounded-lg px-3 py-2 text-xs sm:w-72"
          />
          <button
            type="submit"
            disabled={creatingSession}
            className="la-btn-3d inline-flex items-center gap-1.5 rounded-lg bg-[var(--la-ink)] px-3.5 py-2 text-xs font-semibold text-[var(--la-surface)] disabled:opacity-50"
          >
            <Plus className="h-3.5 w-3.5" />
            {creatingSession ? tr('Membuat...', 'Creating...') : tr('Sesi Baru', 'New Session')}
          </button>
        </form>
      </div>

      {!loading && !activeSession ? (
        <div className="la-panel flex flex-col items-center justify-center rounded-xl px-6 py-16 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-[var(--la-border)] bg-[var(--la-library-soft)] text-[var(--la-library)]">
            <ClipboardCheck className="h-6 w-6" />
          </div>
          <h3 className="mt-3 text-sm font-semibold text-[var(--la-ink)]">
            {tr('Belum ada sesi Stock Opname', 'No Inventory Audit sessions yet')}
          </h3>
          <p className="mt-1 max-w-md text-xs text-[var(--la-ink-muted)]">
            {tr(
              'Buat sesi inventarisasi baru di atas untuk menyalin daftar katalog lokal dan mulai scan barcode buku di rak. Sesi tersimpan di SQLite dan bisa dijeda kapan saja.',
              'Create a new inventory audit session above to snapshot your local catalog and start scanning shelf barcodes. Sessions are saved in SQLite and can be paused anytime.'
            )}
          </p>
        </div>
      ) : activeSession ? (
        <>
          {/* Live Barcode Scanner Bar */}
          <form
            onSubmit={(e) => void handleScanSubmit(e)}
            className="la-panel rounded-xl border-2 border-[var(--la-library)]/40 bg-[var(--la-library-soft)]/30 p-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ScanBarcode className="h-4 w-4 text-[var(--la-library)]" />
                <span className="text-xs font-semibold text-[var(--la-ink)]">
                  {tr(
                    'Scan Barcode Buku di Rak (Tekan Enter / USB Scanner)',
                    'Scan Shelf Book Barcode (Press Enter / USB Scanner)'
                  )}
                </span>
              </div>
              <div className="flex items-center gap-3 text-xs">
                <label className="inline-flex cursor-pointer items-center gap-1.5 text-[var(--la-ink-secondary)]">
                  <input
                    type="checkbox"
                    checked={markDamagedMode}
                    onChange={(e) => setMarkDamagedMode(e.target.checked)}
                    className="h-3.5 w-3.5 rounded accent-amber-600"
                  />
                  <span>{tr('Tandai Rusak saat Scan', 'Mark Damaged on Scan')}</span>
                </label>
                <button
                  type="button"
                  onClick={() => setSoundEnabled((v) => !v)}
                  className="inline-flex items-center gap-1 rounded-md border border-[var(--la-border)] bg-[var(--la-surface)] px-2 py-1 text-[11px] text-[var(--la-ink-secondary)]"
                >
                  {soundEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
                  {soundEnabled ? tr('Suara Aktif', 'Sound On') : tr('Bisu', 'Muted')}
                </button>
              </div>
            </div>

            <div className="mt-2.5 flex gap-2">
              <input
                ref={scanInputRef}
                type="text"
                value={scanInput}
                onChange={(e) => setScanInput(e.target.value)}
                placeholder={tr(
                  'Arahkan kursor ke sini lalu scan kode barcode atau ISBN...',
                  'Focus here and scan barcode or ISBN...'
                )}
                className="la-input flex-1 rounded-lg bg-[var(--la-surface)] px-3.5 py-2.5 font-mono text-sm font-semibold"
              />
              <button
                type="submit"
                className="la-btn-3d rounded-lg bg-[var(--la-library)] px-4 py-2 text-xs font-semibold text-white"
              >
                {tr('Cek Barcode', 'Check Barcode')}
              </button>
            </div>

            {scanFeedback && (
              <div
                className={cn(
                  'mt-2.5 flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold',
                  scanFeedback.outcome === 'found' &&
                    'bg-emerald-100 text-emerald-900 dark:bg-emerald-950/70 dark:text-emerald-200',
                  scanFeedback.outcome === 'already-scanned' &&
                    'bg-amber-100 text-amber-900 dark:bg-amber-950/70 dark:text-amber-200',
                  scanFeedback.outcome === 'unregistered' &&
                    'bg-rose-100 text-rose-900 dark:bg-rose-950/70 dark:text-rose-200'
                )}
              >
                {scanFeedback.outcome === 'found' ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                ) : (
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                )}
                <span>{scanFeedback.text}</span>
              </div>
            )}

            {/* Progress Bar */}
            <div className="mt-3">
              <div className="flex items-center justify-between text-[11px] text-[var(--la-ink-muted)]">
                <span>
                  {tr('Progres Inventarisasi:', 'Audit Progress:')}{' '}
                  <strong>{activeSession.foundCount + activeSession.damagedCount}</strong>{' '}
                  {tr('dari', 'of')} <strong>{activeSession.totalBooks}</strong>{' '}
                  {tr('koleksi terverifikasi', 'items verified')}
                </span>
                <span className="font-mono font-bold text-[var(--la-library)]">{progressPct}%</span>
              </div>
              <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-[var(--la-border)]">
                <div
                  className="h-full rounded-full bg-[var(--la-library)] transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>
          </form>

          {/* Clickable Status Filter Strip */}
          <div className="la-panel grid divide-y divide-[var(--la-border)] overflow-hidden rounded-xl sm:grid-cols-5 sm:divide-x sm:divide-y-0">
            {(
              [
                { id: 'all', label: tr('Semua Item', 'All Items'), count: items.length, color: 'text-[var(--la-ink)]' },
                { id: 'found', label: tr('Ada di Rak', 'Found'), count: activeSession.foundCount, color: 'text-emerald-600 dark:text-emerald-400' },
                { id: 'missing', label: tr('Belum / Hilang', 'Missing'), count: activeSession.missingCount, color: 'text-rose-600 dark:text-rose-400' },
                { id: 'damaged', label: tr('Rusak', 'Damaged'), count: activeSession.damagedCount, color: 'text-amber-600 dark:text-amber-400' },
                { id: 'unregistered', label: tr('Tdk Terdaftar', 'Unregistered'), count: activeSession.unregisteredCount, color: 'text-indigo-600 dark:text-indigo-400' }
              ] as const
            ).map((card) => (
              <button
                key={card.id}
                type="button"
                onClick={() => setFilterTab(card.id)}
                className={cn(
                  'px-4 py-3 text-left transition-colors',
                  filterTab === card.id
                    ? 'bg-[var(--la-library-soft)]'
                    : 'bg-[var(--la-surface)] hover:bg-[var(--la-surface-subtle)]/70'
                )}
              >
                <div className="text-[11px] font-medium text-[var(--la-ink-muted)]">{card.label}</div>
                <div className={cn('mt-0.5 font-mono text-lg font-bold tabular-nums', card.color)}>
                  {card.count}
                </div>
              </button>
            ))}
          </div>

          {/* Filter & Export Toolbar */}
          <div className="la-panel flex flex-col gap-3 rounded-xl p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 sm:max-w-sm">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--la-ink-muted)]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={tr(
                  'Cari barcode, nomor panggil, atau judul...',
                  'Search barcode, call number, or title...'
                )}
                className="la-input w-full rounded-lg py-2 pr-3 pl-9 text-xs"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={exportingCsv || items.length === 0}
                onClick={() => void handleExportCsv()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--la-border)] bg-[var(--la-surface)] px-3 py-2 text-xs font-medium text-[var(--la-ink-secondary)] hover:text-[var(--la-ink)] disabled:opacity-50"
              >
                <FileSpreadsheet className="h-3.5 w-3.5 text-[var(--la-archives)]" />
                {exportingCsv
                  ? tr('Mengekspor...', 'Exporting...')
                  : tr('Ekspor Laporan CSV', 'Export CSV Report')}
              </button>
              <button
                type="button"
                disabled={exportingPdf || filteredItems.length === 0}
                onClick={() => void handleExportPdf()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--la-border)] bg-[var(--la-surface)] px-3 py-2 text-xs font-medium text-[var(--la-ink-secondary)] hover:text-[var(--la-ink)] disabled:opacity-50"
              >
                <FileText className="h-3.5 w-3.5 text-[var(--la-danger)]" />
                {exportingPdf
                  ? tr('Membuat PDF...', 'Generating PDF...')
                  : tr('Berita Acara PDF (A4)', 'Audit Report PDF (A4)')}
              </button>
            </div>
          </div>

          {/* Items Table */}
          <div className="la-panel overflow-hidden rounded-xl">
            <div className="max-h-[420px] overflow-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead className="sticky top-0 bg-[var(--la-surface-subtle)]">
                  <tr className="border-b border-[var(--la-border)] text-[11px] font-semibold tracking-wider text-[var(--la-ink-muted)] uppercase">
                    <th className="px-4 py-3">Barcode</th>
                    <th className="px-4 py-3">
                      {tr('Judul & Nomor Panggil', 'Title & Call Number')}
                    </th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">
                      {tr('Ubah Status Cepat', 'Quick Status Update')}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--la-border)]">
                  {filteredItems.map((item) => (
                    <tr key={item.id} className="hover:bg-[var(--la-surface-subtle)]/50">
                      <td className="px-4 py-2.5 font-mono text-[11px] font-semibold text-[var(--la-ink)]">
                        {item.barcode}
                      </td>
                      <td className="max-w-md px-4 py-2.5">
                        <div className="truncate font-semibold text-[var(--la-ink)]">
                          {item.titleSnapshot}
                        </div>
                        {item.callNumberSnapshot && (
                          <div className="font-mono text-[11px] text-[var(--la-ink-muted)]">
                            {item.callNumberSnapshot}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-2.5 whitespace-nowrap">
                        <span
                          className={cn(
                            'inline-block rounded-full px-2.5 py-0.5 text-[10px] font-semibold',
                            item.status === 'found' &&
                              'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300',
                            item.status === 'missing' &&
                              'bg-rose-100 text-rose-800 dark:bg-rose-950/70 dark:text-rose-300',
                            item.status === 'damaged' &&
                              'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300',
                            item.status === 'unregistered' &&
                              'bg-indigo-100 text-indigo-800 dark:bg-indigo-950/70 dark:text-indigo-300'
                          )}
                        >
                          {item.status === 'found'
                            ? tr('Ada di Rak', 'Found')
                            : item.status === 'damaged'
                              ? tr('Rusak', 'Damaged')
                              : item.status === 'unregistered'
                                ? tr('Tidak Terdaftar', 'Unregistered')
                                : tr('Belum Discan', 'Missing')}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-right whitespace-nowrap">
                        {item.status !== 'unregistered' && (
                          <div className="inline-flex gap-1">
                            <button
                              type="button"
                              onClick={() => void handleManualStatusChange(item.id, 'found')}
                              className="rounded border border-[var(--la-border)] px-2 py-0.5 text-[10px] font-medium text-emerald-700 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950/40"
                            >
                              {tr('Ada', 'Found')}
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleManualStatusChange(item.id, 'damaged')}
                              className="rounded border border-[var(--la-border)] px-2 py-0.5 text-[10px] font-medium text-amber-700 hover:bg-amber-50 dark:text-amber-400 dark:hover:bg-amber-950/40"
                            >
                              {tr('Rusak', 'Damaged')}
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleManualStatusChange(item.id, 'missing')}
                              className="rounded border border-[var(--la-border)] px-2 py-0.5 text-[10px] font-medium text-rose-700 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
                            >
                              {tr('Hilang', 'Missing')}
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                  {filteredItems.length === 0 && (
                    <tr>
                      <td colSpan={4} className="px-4 py-10 text-center text-xs text-[var(--la-ink-muted)]">
                        {tr(
                          'Tidak ada item yang cocok dengan filter ini.',
                          'No items match this filter.'
                        )}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : null}
    </div>
  )
}

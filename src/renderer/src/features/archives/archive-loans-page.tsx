import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle,
  BookOpenCheck,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileText,
  Plus,
  Search,
  Trash2,
  X
} from 'lucide-react'
import type {
  ArchiveLoanInput,
  ArchiveLoanRecord,
  ArchiveRecord
} from '../../../../shared/types'
import { useAppStore } from '../../stores/use-app-store'
import { cn } from '../../utils/cn'
import { useLang } from '../../utils/i18n'
import { buildArchiveOutCardPdfHtml } from './archive-outcard-template'

type LoanFilter = 'all' | 'borrowed' | 'overdue' | 'returned'

function getTodayIso(): string {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function addDaysIso(baseIso: string, days: number): string {
  const date = new Date(`${baseIso}T00:00:00`)
  date.setDate(date.getDate() + days)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function formatShortDate(isoDate: string, lang: 'id' | 'en'): string {
  if (!isoDate.trim()) return '—'
  const parsed = new Date(isoDate.length === 10 ? `${isoDate}T00:00:00` : isoDate)
  if (Number.isNaN(parsed.getTime())) return isoDate
  return parsed.toLocaleDateString(lang === 'en' ? 'en-US' : 'id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  })
}

function createInitialForm(firstArchiveId: number): ArchiveLoanInput {
  const today = getTodayIso()
  return {
    archiveId: firstArchiveId,
    borrowerName: '',
    borrowerUnit: '',
    borrowerContact: '',
    purpose: '',
    loanDate: today,
    dueDate: addDaysIso(today, 7),
    notes: ''
  }
}

export function ArchiveLoansPage(): React.JSX.Element {
  const { settings } = useAppStore()
  const { lang, tr } = useLang()
  const [loans, setLoans] = useState<ArchiveLoanRecord[]>([])
  const [archives, setArchives] = useState<ArchiveRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<LoanFilter>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [form, setForm] = useState<ArchiveLoanInput>(() => createInitialForm(0))
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const [exportingLoanId, setExportingLoanId] = useState<number | null>(null)
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const todayIso = useMemo(() => getTodayIso(), [])

  const showNotice = useCallback((type: 'success' | 'error', text: string) => {
    setNotice({ type, text })
    window.setTimeout(() => setNotice(null), 4000)
  }, [])

  const loadData = useCallback(async () => {
    setLoading(true)
    const [loansRes, archivesRes] = await Promise.all([
      window.laStudio.archiveLoans.list(),
      window.laStudio.archives.list()
    ])
    if (loansRes.success && loansRes.data) {
      setLoans(loansRes.data)
    }
    if (archivesRes.success && archivesRes.data) {
      setArchives(archivesRes.data)
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    void loadData()
  }, [loadData])

  const isOverdue = useCallback(
    (loan: ArchiveLoanRecord): boolean =>
      loan.status === 'borrowed' && Boolean(loan.dueDate) && loan.dueDate < todayIso,
    [todayIso]
  )

  const stats = useMemo(() => {
    let active = 0
    let overdue = 0
    let returned = 0
    for (const loan of loans) {
      if (loan.status === 'returned') {
        returned += 1
      } else {
        active += 1
        if (isOverdue(loan)) {
          overdue += 1
        }
      }
    }
    return { total: loans.length, active, overdue, returned }
  }, [loans, isOverdue])

  const visibleLoans = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return loans.filter((loan) => {
      if (filter === 'borrowed' && loan.status !== 'borrowed') return false
      if (filter === 'overdue' && !isOverdue(loan)) return false
      if (filter === 'returned' && loan.status !== 'returned') return false

      if (!q) return true
      return (
        loan.archiveCodeSnapshot.toLowerCase().includes(q) ||
        loan.archiveDescSnapshot.toLowerCase().includes(q) ||
        loan.boxLocationSnapshot.toLowerCase().includes(q) ||
        loan.borrowerName.toLowerCase().includes(q) ||
        loan.borrowerUnit.toLowerCase().includes(q) ||
        loan.purpose.toLowerCase().includes(q)
      )
    })
  }, [loans, filter, searchQuery, isOverdue])

  const openNewLoanModal = (): void => {
    setFormError('')
    setForm(createInitialForm(archives[0]?.id ?? 0))
    setModalOpen(true)
  }

  const handleCreateLoan = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    if (!form.archiveId) {
      setFormError(
        tr('Pilih berkas arsip yang akan dipinjam terlebih dahulu.', 'Please select an archive record first.')
      )
      return
    }
    if (!form.borrowerName.trim()) {
      setFormError(tr('Nama peminjam wajib diisi.', 'Borrower name is required.'))
      return
    }
    if (!form.loanDate || !form.dueDate) {
      setFormError(
        tr('Tanggal pinjam dan jatuh tempo wajib diisi.', 'Loan date and due date are required.')
      )
      return
    }
    if (form.dueDate < form.loanDate) {
      setFormError(
        tr(
          'Tanggal jatuh tempo tidak boleh lebih awal dari tanggal pinjam.',
          'Due date cannot be earlier than loan date.'
        )
      )
      return
    }

    setSaving(true)
    setFormError('')
    const res = await window.laStudio.archiveLoans.create({
      ...form,
      borrowerName: form.borrowerName.trim(),
      borrowerUnit: form.borrowerUnit.trim(),
      borrowerContact: form.borrowerContact.trim(),
      purpose: form.purpose.trim(),
      notes: form.notes.trim()
    })
    setSaving(false)

    if (res.success) {
      setModalOpen(false)
      await loadData()
      showNotice(
        'success',
        res.message || tr('Peminjaman arsip berhasil dicatat.', 'Archive loan recorded successfully.')
      )
    } else {
      setFormError(res.message || tr('Gagal mencatat peminjaman.', 'Failed to record loan.'))
    }
  }

  const handleMarkReturned = async (loan: ArchiveLoanRecord): Promise<void> => {
    const confirmed = window.confirm(
      tr(
        `Tandai arsip "${loan.archiveDescSnapshot}" dari ${loan.borrowerName} sudah dikembalikan?`,
        `Mark archive "${loan.archiveDescSnapshot}" borrowed by ${loan.borrowerName} as returned?`
      )
    )
    if (!confirmed) return

    const res = await window.laStudio.archiveLoans.markReturned(loan.id)
    if (res.success) {
      await loadData()
      showNotice(
        'success',
        res.message || tr('Arsip ditandai sudah dikembalikan.', 'Archive marked as returned.')
      )
    } else {
      showNotice('error', res.message)
    }
  }

  const handleDeleteLoan = async (loan: ArchiveLoanRecord): Promise<void> => {
    const confirmed = window.confirm(
      tr(
        `Hapus riwayat bon pinjam "${loan.archiveDescSnapshot}" (${loan.borrowerName})?`,
        `Delete loan record "${loan.archiveDescSnapshot}" (${loan.borrowerName})?`
      )
    )
    if (!confirmed) return

    const res = await window.laStudio.archiveLoans.delete(loan.id)
    if (res.success) {
      await loadData()
      showNotice('success', res.message || tr('Riwayat peminjaman dihapus.', 'Loan record deleted.'))
    } else {
      showNotice('error', res.message)
    }
  }

  const handlePrintOutCard = async (loan: ArchiveLoanRecord): Promise<void> => {
    setExportingLoanId(loan.id)
    const html = buildArchiveOutCardPdfHtml({
      loan,
      institutionName: settings.institutionName,
      unitName: settings.profile.unitName,
      officerName: settings.profile.fullName,
      city: settings.profile.city,
      language: settings.language
    })

    const slipNo = `BP-${String(loan.id).padStart(4, '0')}`
    const res = await window.laStudio.system.exportPdf({
      html,
      defaultFileName: `${tr('bon-pinjam-arsip', 'archive-outcard')}-${slipNo}.pdf`,
      landscape: false
    })
    setExportingLoanId(null)

    if (res.success) {
      showNotice(
        'success',
        res.message || tr('Bon Pinjam PDF berhasil dibuat.', 'Out-Card PDF exported successfully.')
      )
    } else if (res.message !== 'Ekspor PDF dibatalkan.') {
      showNotice('error', res.message)
    }
  }

  const filterTabs: Array<{ id: LoanFilter; label: string; count: number }> = [
    { id: 'all', label: tr('Semua', 'All'), count: stats.total },
    { id: 'borrowed', label: tr('Sedang Dipinjam', 'Active Loans'), count: stats.active },
    { id: 'overdue', label: tr('Terlambat', 'Overdue'), count: stats.overdue },
    { id: 'returned', label: tr('Kembali', 'Returned'), count: stats.returned }
  ]

  return (
    <div className="space-y-5">
      {/* Feedback banner */}
      {notice && (
        <div
          className={
            notice.type === 'success'
              ? 'flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-300'
              : 'flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-800 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-300'
          }
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span className="break-all">{notice.text}</span>
        </div>
      )}

      {/* Summary KPI Cards */}
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="la-panel flex items-center justify-between rounded-xl px-4 py-3.5">
          <div>
            <p className="text-[11px] font-medium text-[var(--la-ink-muted)]">
              {tr('Sedang Dipinjam', 'Active Loans')}
            </p>
            <p className="mt-1 font-mono text-2xl font-bold text-amber-600 tabular-nums dark:text-amber-400">
              {stats.active}
            </p>
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400">
            <Clock className="h-5 w-5" />
          </div>
        </div>

        <div className="la-panel flex items-center justify-between rounded-xl px-4 py-3.5">
          <div>
            <p className="text-[11px] font-medium text-[var(--la-ink-muted)]">
              {tr('Terlambat', 'Overdue')}
            </p>
            <p className="mt-1 font-mono text-2xl font-bold text-rose-600 tabular-nums dark:text-rose-400">
              {stats.overdue}
            </p>
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-50 text-rose-600 dark:bg-rose-950/50 dark:text-rose-400">
            <AlertTriangle className="h-5 w-5" />
          </div>
        </div>

        <div className="la-panel flex items-center justify-between rounded-xl px-4 py-3.5">
          <div>
            <p className="text-[11px] font-medium text-[var(--la-ink-muted)]">
              {tr('Sudah Dikembalikan', 'Returned')}
            </p>
            <p className="mt-1 font-mono text-2xl font-bold text-emerald-600 tabular-nums dark:text-emerald-400">
              {stats.returned}
            </p>
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400">
            <BookOpenCheck className="h-5 w-5" />
          </div>
        </div>
      </div>

      {/* Filter Tabs + Search + Action Toolbar */}
      <div className="la-panel flex flex-col gap-3 rounded-xl p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          {filterTabs.map((tab) => {
            const active = filter === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors',
                  active
                    ? 'bg-[var(--la-archives)] text-white'
                    : 'border border-[var(--la-border)] bg-[var(--la-surface)] text-[var(--la-ink-secondary)] hover:bg-[var(--la-surface-subtle)] hover:text-[var(--la-ink)]'
                )}
              >
                <span>{tab.label}</span>
                <span
                  className={cn(
                    'rounded-full px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums',
                    active
                      ? 'bg-white/20 text-white'
                      : 'bg-[var(--la-surface-subtle)] text-[var(--la-ink-muted)]'
                  )}
                >
                  {tab.count}
                </span>
              </button>
            )
          })}
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative flex-1 sm:w-64">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--la-ink-muted)]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={tr(
                'Cari peminjam, unit, kode arsip...',
                'Search borrower, unit, archive code...'
              )}
              className="la-input w-full rounded-lg py-2 pr-3 pl-9 text-xs"
            />
          </div>

          <button
            type="button"
            onClick={openNewLoanModal}
            className="la-btn-3d inline-flex items-center justify-center gap-1.5 rounded-lg bg-[var(--la-archives)] px-3.5 py-2 text-xs font-semibold text-white"
          >
            <Plus className="h-3.5 w-3.5" />
            {tr('Catat Bon Pinjam', 'Record Out-Card')}
          </button>
        </div>
      </div>

      {/* Loans Table */}
      <div className="la-panel overflow-hidden rounded-xl">
        {loading ? (
          <div className="divide-y divide-[var(--la-border)] p-4">
            {[1, 2, 3].map((row) => (
              <div key={row} className="flex items-center gap-4 py-3">
                <div className="h-4 w-24 animate-pulse rounded bg-[var(--la-surface-subtle)]" />
                <div className="h-4 w-1/3 animate-pulse rounded bg-[var(--la-surface-subtle)]" />
                <div className="h-4 w-20 animate-pulse rounded bg-[var(--la-surface-subtle)]" />
                <div className="ml-auto h-4 w-28 animate-pulse rounded bg-[var(--la-surface-subtle)]" />
              </div>
            ))}
          </div>
        ) : visibleLoans.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-[var(--la-border)] bg-[var(--la-surface-subtle)] text-[var(--la-archives)]">
              <ClipboardCheck className="h-6 w-6" />
            </div>
            <h3 className="mt-3 text-sm font-semibold text-[var(--la-ink)]">
              {searchQuery || filter !== 'all'
                ? tr('Tidak ada data bon pinjam yang cocok', 'No matching loan records')
                : tr('Belum ada peminjaman arsip fisik', 'No physical archive loans yet')}
            </h3>
            <p className="mt-1 max-w-sm text-xs text-[var(--la-ink-muted)]">
              {searchQuery || filter !== 'all'
                ? tr(
                    'Coba ubah tab filter atau kata kunci pencarian.',
                    'Try changing the filter tab or search keyword.'
                  )
                : tr(
                    'Catat setiap peminjaman arsip fisik dan cetak kartu kendali Out-Card (PDF) untuk diletakkan di boks.',
                    'Track physical archive checkouts and print an Out-Card slip (PDF) to place inside the archive box.'
                  )}
            </p>
            {!searchQuery && filter === 'all' && (
              <button
                type="button"
                onClick={openNewLoanModal}
                className="la-btn-3d mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[var(--la-archives)] px-4 py-2 text-xs font-semibold text-white"
              >
                <Plus className="h-3.5 w-3.5" />
                {tr('Catat Peminjaman Pertama', 'Record First Loan')}
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--la-border)] bg-[var(--la-surface-subtle)]/70 text-[11px] font-semibold tracking-wider text-[var(--la-ink-muted)] uppercase">
                  <th className="px-4 py-3">{tr('Berkas Arsip & Lokasi', 'Archive & Location')}</th>
                  <th className="px-4 py-3">{tr('Peminjam & Keperluan', 'Borrower & Purpose')}</th>
                  <th className="px-4 py-3">{tr('Jadwal Pinjam', 'Loan Schedule')}</th>
                  <th className="px-4 py-3">{tr('Status', 'Status')}</th>
                  <th className="px-4 py-3 text-right">{tr('Aksi', 'Actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--la-border)]">
                {visibleLoans.map((loan) => {
                  const overdue = isOverdue(loan)
                  const returned = loan.status === 'returned'
                  return (
                    <tr
                      key={loan.id}
                      className="transition-colors hover:bg-[var(--la-surface-subtle)]/50"
                    >
                      <td className="max-w-xs px-4 py-3">
                        <div className="flex items-center gap-1.5">
                          <span className="inline-block rounded bg-[var(--la-surface-subtle)] px-1.5 py-0.5 font-mono text-[11px] font-bold text-[var(--la-ink)]">
                            {loan.archiveCodeSnapshot || `#${loan.archiveId}`}
                          </span>
                          {loan.boxLocationSnapshot && (
                            <span className="rounded border border-[var(--la-border)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--la-ink-muted)]">
                              {loan.boxLocationSnapshot}
                            </span>
                          )}
                        </div>
                        <div className="mt-1 font-semibold text-[var(--la-ink)]">
                          {loan.archiveDescSnapshot}
                        </div>
                      </td>

                      <td className="max-w-xs px-4 py-3">
                        <div className="font-semibold text-[var(--la-ink)]">{loan.borrowerName}</div>
                        <div className="mt-0.5 text-[11px] text-[var(--la-ink-muted)]">
                          {[loan.borrowerUnit, loan.borrowerContact].filter(Boolean).join(' • ') ||
                            '—'}
                        </div>
                        {loan.purpose && (
                          <div className="mt-0.5 text-[11px] text-[var(--la-ink-secondary)]">
                            {tr('Keperluan:', 'Purpose:')} {loan.purpose}
                          </div>
                        )}
                      </td>

                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="text-[11px] text-[var(--la-ink-secondary)]">
                          <span className="text-[var(--la-ink-muted)]">
                            {tr('Pinjam:', 'Out:')}
                          </span>{' '}
                          <span className="font-medium">{formatShortDate(loan.loanDate, lang)}</span>
                        </div>
                        <div
                          className={cn(
                            'mt-0.5 text-[11px]',
                            overdue
                              ? 'font-semibold text-rose-600 dark:text-rose-400'
                              : 'text-[var(--la-ink-secondary)]'
                          )}
                        >
                          <span className={overdue ? '' : 'text-[var(--la-ink-muted)]'}>
                            {tr('Tempo:', 'Due:')}
                          </span>{' '}
                          <span className="font-medium">{formatShortDate(loan.dueDate, lang)}</span>
                        </div>
                        {returned && loan.returnedAt && (
                          <div className="mt-0.5 text-[11px] text-emerald-600 dark:text-emerald-400">
                            {tr('Kembali:', 'Returned:')} {formatShortDate(loan.returnedAt, lang)}
                          </div>
                        )}
                      </td>

                      <td className="px-4 py-3 whitespace-nowrap">
                        {returned ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300">
                            {tr('Dikembalikan', 'Returned')}
                          </span>
                        ) : overdue ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 text-[11px] font-semibold text-rose-800 dark:bg-rose-950/70 dark:text-rose-300">
                            <AlertTriangle className="h-3 w-3" />
                            {tr('Terlambat', 'Overdue')}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 dark:bg-amber-950/70 dark:text-amber-300">
                            {tr('Dipinjam', 'Borrowed')}
                          </span>
                        )}
                      </td>

                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={exportingLoanId === loan.id}
                            onClick={() => void handlePrintOutCard(loan)}
                            className="inline-flex items-center gap-1 rounded-lg border border-[var(--la-border)] bg-[var(--la-surface)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--la-ink-secondary)] transition-colors hover:border-[var(--la-archives)] hover:text-[var(--la-ink)] disabled:opacity-50"
                          >
                            <FileText className="h-3.5 w-3.5 text-[var(--la-danger)]" />
                            {exportingLoanId === loan.id
                              ? tr('Mencetak...', 'Printing...')
                              : tr('Cetak Bon Pinjam (PDF)', 'Print Out-Card (PDF)')}
                          </button>

                          {!returned && (
                            <button
                              type="button"
                              onClick={() => void handleMarkReturned(loan)}
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[11px] font-semibold text-white transition-colors hover:bg-emerald-500"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              {tr('Tandai Kembali', 'Mark Returned')}
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => void handleDeleteLoan(loan)}
                            title={tr('Hapus riwayat pinjam', 'Delete loan record')}
                            className="rounded-md p-1.5 text-[var(--la-ink-muted)] transition-colors hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50 dark:hover:text-rose-400"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* New Loan Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="la-panel flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl shadow-2xl">
            <div className="flex items-center justify-between border-b border-[var(--la-border)] px-5 py-4">
              <div>
                <h2 className="text-sm font-bold text-[var(--la-ink)]">
                  {tr('Catat Bon Pinjam Arsip Fisik', 'Record Physical Archive Loan')}
                </h2>
                <p className="mt-0.5 text-[11px] text-[var(--la-ink-muted)]">
                  {tr(
                    'Pilih berkas arsip dan lengkapi identitas peminjam untuk mencetak kartu Out-Card.',
                    'Select the archive record and fill in borrower details to print an Out-Card slip.'
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1.5 text-[var(--la-ink-muted)] hover:bg-[var(--la-surface-subtle)] hover:text-[var(--la-ink)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={(e) => void handleCreateLoan(e)} className="space-y-4 overflow-y-auto p-5">
              {formError && (
                <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-300">
                  {formError}
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--la-ink)]">
                  {tr('Berkas Arsip yang Dipinjam', 'Archive Record')} *
                </label>
                {archives.length === 0 ? (
                  <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:border-amber-900 dark:bg-amber-950/50 dark:text-amber-300">
                    {tr(
                      'Belum ada berkas di Daftar Arsip. Tambahkan arsip terlebih dahulu sebelum mencatat peminjaman.',
                      'No records exist in the Archive Register yet. Add an archive record first before creating a loan.'
                    )}
                  </div>
                ) : (
                  <select
                    value={form.archiveId}
                    onChange={(e) => setForm({ ...form, archiveId: Number(e.target.value) })}
                    className="la-input w-full rounded-lg px-3 py-2 text-xs"
                    required
                  >
                    {archives.map((arc) => {
                      const loc = [
                        arc.rackLocation ? `${tr('Rak', 'Rack')} ${arc.rackLocation}` : '',
                        arc.boxNumber ? `${tr('Boks', 'Box')} ${arc.boxNumber}` : ''
                      ]
                        .filter(Boolean)
                        .join(' / ')
                      return (
                        <option key={arc.id} value={arc.id}>
                          [{arc.archiveCode || arc.classificationCode || `#${arc.id}`}] {arc.description}
                          {loc ? ` — ${loc}` : ''}
                        </option>
                      )
                    })}
                  </select>
                )}
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--la-ink)]">
                    {tr('Nama Peminjam', 'Borrower Name')} *
                  </label>
                  <input
                    type="text"
                    value={form.borrowerName}
                    onChange={(e) => setForm({ ...form, borrowerName: e.target.value })}
                    placeholder={tr('Contoh: Budi Santoso', 'e.g. Jane Doe')}
                    className="la-input w-full rounded-lg px-3 py-2 text-xs"
                    required
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--la-ink)]">
                    {tr('Unit / Bagian / Instansi', 'Unit / Department')}
                  </label>
                  <input
                    type="text"
                    value={form.borrowerUnit}
                    onChange={(e) => setForm({ ...form, borrowerUnit: e.target.value })}
                    placeholder={tr('Contoh: Subbag Keuangan', 'e.g. Finance Division')}
                    className="la-input w-full rounded-lg px-3 py-2 text-xs"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--la-ink)]">
                    {tr('Kontak (HP / Email)', 'Contact (Phone / Email)')}
                  </label>
                  <input
                    type="text"
                    value={form.borrowerContact}
                    onChange={(e) => setForm({ ...form, borrowerContact: e.target.value })}
                    placeholder={tr('0812-xxxx / email', 'Phone or email')}
                    className="la-input w-full rounded-lg px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--la-ink)]">
                    {tr('Keperluan Peminjaman', 'Purpose')}
                  </label>
                  <input
                    type="text"
                    value={form.purpose}
                    onChange={(e) => setForm({ ...form, purpose: e.target.value })}
                    placeholder={tr('Contoh: Audit internal / Verifikasi', 'e.g. Internal audit / Verification')}
                    className="la-input w-full rounded-lg px-3 py-2 text-xs"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--la-ink)]">
                    {tr('Tanggal Pinjam', 'Loan Date')} *
                  </label>
                  <input
                    type="date"
                    value={form.loanDate}
                    onChange={(e) => setForm({ ...form, loanDate: e.target.value })}
                    className="la-input w-full rounded-lg px-3 py-2 text-xs"
                    required
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--la-ink)]">
                    {tr('Jatuh Tempo Kembali', 'Due Date')} *
                  </label>
                  <input
                    type="date"
                    value={form.dueDate}
                    onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                    className="la-input w-full rounded-lg px-3 py-2 text-xs"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--la-ink)]">
                  {tr('Catatan Tambahan', 'Notes')}
                </label>
                <textarea
                  rows={2}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder={tr(
                    'Kondisi fisik berkas saat dipinjam atau catatan khusus...',
                    'Physical condition at checkout or special remarks...'
                  )}
                  className="la-input w-full rounded-lg px-3 py-2 text-xs"
                />
              </div>

              <div className="flex items-center justify-end gap-2 border-t border-[var(--la-border)] pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-[var(--la-border)] bg-[var(--la-surface)] px-3.5 py-2 text-xs font-medium text-[var(--la-ink-secondary)] hover:bg-[var(--la-surface-subtle)]"
                >
                  {tr('Batal', 'Cancel')}
                </button>
                <button
                  type="submit"
                  disabled={saving || archives.length === 0}
                  className="la-btn-3d inline-flex items-center gap-1.5 rounded-lg bg-[var(--la-archives)] px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
                >
                  <Plus className="h-3.5 w-3.5" />
                  {saving ? tr('Menyimpan...', 'Saving...') : tr('Simpan Bon Pinjam', 'Save Loan')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

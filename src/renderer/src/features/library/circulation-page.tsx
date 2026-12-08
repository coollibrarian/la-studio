import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  CreditCard,
  Edit3,
  FileText,
  Plus,
  RotateCcw,
  ScanBarcode,
  Search,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  X
} from 'lucide-react'
import type {
  BookRecord,
  LibraryLoanRecord,
  LibraryMemberInput,
  LibraryMemberRecord,
  LibraryMemberStatus
} from '../../../../shared/types'
import { useAppStore } from '../../stores/use-app-store'
import { buildCode39SvgString, sanitizeCode39Value } from '../../utils/barcode-svg'
import { cn } from '../../utils/cn'
import { useLang } from '../../utils/i18n'
import { buildMemberCardsPdfHtml } from './member-card-template'

type ActiveTab = 'loans' | 'members' | 'cards'
type LoanFilter = 'all' | 'borrowed' | 'overdue' | 'returned'

const MEMBER_TYPES: Array<{ value: string; idLabel: string; enLabel: string }> = [
  { value: 'Siswa', idLabel: 'Siswa', enLabel: 'Student (School)' },
  { value: 'Mahasiswa', idLabel: 'Mahasiswa', enLabel: 'University Student' },
  { value: 'Guru', idLabel: 'Guru', enLabel: 'Teacher' },
  { value: 'Dosen', idLabel: 'Dosen', enLabel: 'Lecturer' },
  { value: 'Umum', idLabel: 'Umum', enLabel: 'General Public' }
]

function formatDateInput(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function addDays(baseIsoDate: string, days: number): string {
  const parsed = new Date(`${baseIsoDate}T00:00:00`)
  if (Number.isNaN(parsed.getTime())) {
    const fallback = new Date()
    fallback.setDate(fallback.getDate() + days)
    return formatDateInput(fallback)
  }
  parsed.setDate(parsed.getDate() + days)
  return formatDateInput(parsed)
}

function computeOverdueDays(dueDate: string, status: LibraryLoanRecord['status']): number {
  if (status !== 'borrowed' || !dueDate) return 0
  const due = new Date(`${dueDate.slice(0, 10)}T00:00:00`)
  if (Number.isNaN(due.getTime())) return 0
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const diffMs = today.getTime() - due.getTime()
  if (diffMs <= 0) return 0
  return Math.floor(diffMs / 86_400_000)
}

function formatRupiah(amount: number, lang: 'id' | 'en'): string {
  const formatted = amount.toLocaleString(lang === 'en' ? 'en-US' : 'id-ID')
  return `Rp ${formatted}`
}

function createEmptyMemberForm(suggestedCode: string): LibraryMemberInput {
  return {
    memberCode: suggestedCode,
    fullName: '',
    memberType: 'Siswa',
    departmentOrClass: '',
    phone: '',
    email: '',
    status: 'active',
    notes: ''
  }
}

export function CirculationPage(): React.JSX.Element {
  const { lang, tr } = useLang()
  const { settings } = useAppStore()

  const [activeTab, setActiveTab] = useState<ActiveTab>('loans')
  const [members, setMembers] = useState<LibraryMemberRecord[]>([])
  const [loans, setLoans] = useState<LibraryLoanRecord[]>([])
  const [books, setBooks] = useState<BookRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  // Loans tab state
  const todayStr = useMemo(() => formatDateInput(new Date()), [])
  const [selectedMemberId, setSelectedMemberId] = useState<string>('')
  const [selectedBookId, setSelectedBookId] = useState<string>('')
  const [bookBarcodeInput, setBookBarcodeInput] = useState('')
  const [bookTitleInput, setBookTitleInput] = useState('')
  const [loanDate, setLoanDate] = useState(todayStr)
  const [dueDate, setDueDate] = useState(() => addDays(todayStr, 7))
  const [loanNotes, setLoanNotes] = useState('')
  const [savingLoan, setSavingLoan] = useState(false)
  const [dailyFine, setDailyFine] = useState<number>(500)
  const [loanFilter, setLoanFilter] = useState<LoanFilter>('all')
  const [loanSearch, setLoanSearch] = useState('')

  // Members tab state
  const [memberSearch, setMemberSearch] = useState('')
  const [memberStatusFilter, setMemberStatusFilter] = useState<'all' | LibraryMemberStatus>('all')
  const [editingMemberId, setEditingMemberId] = useState<number | null>(null)
  const [showMemberForm, setShowMemberForm] = useState(false)
  const [memberForm, setMemberForm] = useState<LibraryMemberInput>(() =>
    createEmptyMemberForm('MBR-001')
  )
  const [savingMember, setSavingMember] = useState(false)

  // Print cards tab state
  const [selectedCardMemberIds, setSelectedCardMemberIds] = useState<number[]>([])
  const [exportingCards, setExportingCards] = useState(false)

  const showNotice = useCallback((type: 'success' | 'error', text: string) => {
    setNotice({ type, text })
    window.setTimeout(() => setNotice(null), 4500)
  }, [])

  const nextMemberCode = useMemo(() => {
    const nextNum = members.length + 1
    return `MBR-${String(nextNum).padStart(3, '0')}`
  }, [members.length])

  const loadAllData = useCallback(async () => {
    setLoading(true)
    const [membersRes, loansRes, booksRes] = await Promise.all([
      window.laStudio.circulation.listMembers(),
      window.laStudio.circulation.listLoans(),
      window.laStudio.library.listBooks()
    ])
    if (membersRes.success && membersRes.data) {
      setMembers(membersRes.data)
      setSelectedCardMemberIds((prev) => {
        if (prev.length > 0) {
          const validIds = new Set(membersRes.data!.map((m) => m.id))
          return prev.filter((id) => validIds.has(id))
        }
        return membersRes.data!.filter((m) => m.status === 'active').map((m) => m.id)
      })
    }
    if (loansRes.success && loansRes.data) {
      setLoans(loansRes.data)
    }
    if (booksRes.success && booksRes.data) {
      setBooks(booksRes.data)
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    void loadAllData()
  }, [loadAllData])

  const activeMembers = useMemo(
    () => members.filter((m) => m.status === 'active'),
    [members]
  )

  const activeLoansCountByMember = useMemo(() => {
    const map = new Map<number, number>()
    for (const loan of loans) {
      if (loan.status === 'borrowed') {
        map.set(loan.memberId, (map.get(loan.memberId) ?? 0) + 1)
      }
    }
    return map
  }, [loans])

  const loanStats = useMemo(() => {
    let borrowed = 0
    let overdue = 0
    let returned = 0
    let totalRecordedFines = 0

    for (const loan of loans) {
      if (loan.status === 'borrowed') {
        borrowed += 1
        if (computeOverdueDays(loan.dueDate, loan.status) > 0) {
          overdue += 1
        }
      } else {
        returned += 1
        totalRecordedFines += loan.fineAmount || 0
      }
    }
    return { borrowed, overdue, returned, totalRecordedFines }
  }, [loans])

  const filteredLoans = useMemo(() => {
    const q = loanSearch.trim().toLowerCase()
    return loans.filter((loan) => {
      const overdueDays = computeOverdueDays(loan.dueDate, loan.status)
      if (loanFilter === 'borrowed' && loan.status !== 'borrowed') return false
      if (loanFilter === 'overdue' && (loan.status !== 'borrowed' || overdueDays <= 0)) {
        return false
      }
      if (loanFilter === 'returned' && loan.status !== 'returned') return false
      if (!q) return true
      return (
        loan.memberNameSnapshot.toLowerCase().includes(q) ||
        loan.memberCodeSnapshot.toLowerCase().includes(q) ||
        loan.bookTitleSnapshot.toLowerCase().includes(q) ||
        loan.bookBarcodeSnapshot.toLowerCase().includes(q)
      )
    })
  }, [loans, loanFilter, loanSearch])

  const filteredMembers = useMemo(() => {
    const q = memberSearch.trim().toLowerCase()
    return members.filter((m) => {
      if (memberStatusFilter !== 'all' && m.status !== memberStatusFilter) return false
      if (!q) return true
      return (
        m.fullName.toLowerCase().includes(q) ||
        m.memberCode.toLowerCase().includes(q) ||
        m.memberType.toLowerCase().includes(q) ||
        m.departmentOrClass.toLowerCase().includes(q) ||
        m.phone.toLowerCase().includes(q)
      )
    })
  }, [members, memberSearch, memberStatusFilter])

  const selectedCardMembers = useMemo(() => {
    const idSet = new Set(selectedCardMemberIds)
    return members.filter((m) => idSet.has(m.id))
  }, [members, selectedCardMemberIds])

  const handleBarcodeChange = (value: string): void => {
    setBookBarcodeInput(value)
    const trimmed = value.trim().toLowerCase()
    if (!trimmed) {
      setSelectedBookId('')
      return
    }
    const matched = books.find(
      (b) =>
        b.barcode.trim().toLowerCase() === trimmed ||
        b.isbn.trim().toLowerCase() === trimmed
    )
    if (matched) {
      setSelectedBookId(String(matched.id))
      setBookTitleInput(matched.title)
    } else {
      setSelectedBookId('')
    }
  }

  const handleCatalogBookPick = (bookIdStr: string): void => {
    setSelectedBookId(bookIdStr)
    if (!bookIdStr) return
    const matched = books.find((b) => String(b.id) === bookIdStr)
    if (matched) {
      setBookBarcodeInput(matched.barcode || matched.isbn || '')
      setBookTitleInput(matched.title)
    }
  }

  const handleLoanDateChange = (newLoanDate: string): void => {
    setLoanDate(newLoanDate)
    if (newLoanDate) {
      setDueDate(addDays(newLoanDate, 7))
    }
  }

  const handleCreateLoan = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    const memberId = Number(selectedMemberId)
    if (!memberId) {
      showNotice('error', tr('Pilih anggota aktif terlebih dahulu.', 'Please select an active member first.'))
      return
    }
    const cleanTitle = bookTitleInput.trim()
    const cleanBarcode = bookBarcodeInput.trim()
    if (!cleanTitle && !cleanBarcode) {
      showNotice(
        'error',
        tr('Scan barcode buku atau pilih buku dari katalog.', 'Scan a book barcode or pick a book from the catalog.')
      )
      return
    }

    setSavingLoan(true)
    const res = await window.laStudio.circulation.createLoan({
      memberId,
      bookId: selectedBookId ? Number(selectedBookId) : null,
      bookTitleSnapshot: cleanTitle || cleanBarcode,
      bookBarcodeSnapshot: cleanBarcode || '—',
      loanDate: loanDate || todayStr,
      dueDate: dueDate || addDays(loanDate || todayStr, 7),
      notes: loanNotes.trim()
    })
    setSavingLoan(false)

    if (res.success) {
      setSelectedBookId('')
      setBookBarcodeInput('')
      setBookTitleInput('')
      setLoanNotes('')
      showNotice('success', tr('Peminjaman berhasil dicatat.', 'Loan recorded successfully.'))
      await loadAllData()
    } else {
      showNotice('error', res.message || tr('Gagal mencatat peminjaman.', 'Failed to record loan.'))
    }
  }

  const handleReturnLoan = async (loan: LibraryLoanRecord): Promise<void> => {
    const overdueDays = computeOverdueDays(loan.dueDate, loan.status)
    const fineAmount = overdueDays * Math.max(0, dailyFine)
    const res = await window.laStudio.circulation.markLoanReturned(loan.id, fineAmount)
    if (res.success) {
      showNotice(
        'success',
        fineAmount > 0
          ? tr(
              `Buku dikembalikan. Denda tercatat: ${formatRupiah(fineAmount, lang)}.`,
              `Book returned. Fine recorded: ${formatRupiah(fineAmount, lang)}.`
            )
          : tr('Buku berhasil dikembalikan tepat waktu.', 'Book returned on time.')
      )
      await loadAllData()
    } else {
      showNotice('error', res.message || tr('Gagal memproses pengembalian.', 'Failed to process return.'))
    }
  }

  const handleDeleteLoan = async (loan: LibraryLoanRecord): Promise<void> => {
    const confirmed = window.confirm(
      tr(
        `Hapus riwayat peminjaman "${loan.bookTitleSnapshot}" oleh ${loan.memberNameSnapshot}?`,
        `Delete loan record "${loan.bookTitleSnapshot}" by ${loan.memberNameSnapshot}?`
      )
    )
    if (!confirmed) return
    const res = await window.laStudio.circulation.deleteLoan(loan.id)
    if (res.success) {
      showNotice('success', tr('Riwayat peminjaman dihapus.', 'Loan record deleted.'))
      await loadAllData()
    } else {
      showNotice('error', res.message || tr('Gagal menghapus peminjaman.', 'Failed to delete loan.'))
    }
  }

  const openAddMemberForm = (): void => {
    setEditingMemberId(null)
    setMemberForm(createEmptyMemberForm(nextMemberCode))
    setShowMemberForm(true)
  }

  const openEditMemberForm = (member: LibraryMemberRecord): void => {
    setEditingMemberId(member.id)
    setMemberForm({
      memberCode: member.memberCode,
      fullName: member.fullName,
      memberType: member.memberType || 'Siswa',
      departmentOrClass: member.departmentOrClass,
      phone: member.phone,
      email: member.email,
      status: member.status,
      notes: member.notes
    })
    setShowMemberForm(true)
  }

  const handleSaveMember = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    if (!memberForm.fullName.trim()) {
      showNotice('error', tr('Nama lengkap anggota wajib diisi.', 'Member full name is required.'))
      return
    }
    const payload: LibraryMemberInput = {
      ...memberForm,
      memberCode: memberForm.memberCode.trim() || nextMemberCode,
      fullName: memberForm.fullName.trim(),
      departmentOrClass: memberForm.departmentOrClass.trim(),
      phone: memberForm.phone.trim(),
      email: memberForm.email.trim(),
      notes: memberForm.notes.trim()
    }

    setSavingMember(true)
    const res =
      editingMemberId !== null
        ? await window.laStudio.circulation.updateMember(editingMemberId, payload)
        : await window.laStudio.circulation.createMember(payload)
    setSavingMember(false)

    if (res.success) {
      setShowMemberForm(false)
      setEditingMemberId(null)
      showNotice(
        'success',
        editingMemberId !== null
          ? tr('Data anggota berhasil diperbarui.', 'Member details updated.')
          : tr('Anggota baru berhasil ditambahkan.', 'New member added.')
      )
      await loadAllData()
    } else {
      showNotice('error', res.message || tr('Gagal menyimpan data anggota.', 'Failed to save member.'))
    }
  }

  const handleDeleteMember = async (member: LibraryMemberRecord): Promise<void> => {
    const confirmed = window.confirm(
      tr(
        `Hapus anggota "${member.fullName}" (${member.memberCode})?`,
        `Delete member "${member.fullName}" (${member.memberCode})?`
      )
    )
    if (!confirmed) return
    const res = await window.laStudio.circulation.deleteMember(member.id)
    if (res.success) {
      showNotice('success', tr('Data anggota dihapus.', 'Member deleted.'))
      await loadAllData()
    } else {
      showNotice('error', res.message || tr('Gagal menghapus anggota.', 'Failed to delete member.'))
    }
  }

  const toggleCardMember = (memberId: number): void => {
    setSelectedCardMemberIds((prev) =>
      prev.includes(memberId) ? prev.filter((id) => id !== memberId) : [...prev, memberId]
    )
  }

  const handleExportMemberCardsPdf = async (): Promise<void> => {
    if (selectedCardMembers.length === 0) {
      showNotice(
        'error',
        tr('Pilih minimal satu anggota untuk dicetak kartunya.', 'Select at least one member to print cards.')
      )
      return
    }
    setExportingCards(true)
    const institutionName =
      settings.profile.institutionName.trim() ||
      settings.institutionName.trim() ||
      tr('Perpustakaan', 'Library')

    const html = buildMemberCardsPdfHtml({
      members: selectedCardMembers,
      institutionName,
      institutionLogoDataUrl: settings.profile.institutionLogoDataUrl || undefined,
      city: settings.profile.city || undefined,
      language: lang
    })

    const res = await window.laStudio.system.exportPdf({
      html,
      defaultFileName: `kartu-anggota-${todayStr}.pdf`,
      landscape: false,
      preferCssPageSize: true
    })
    setExportingCards(false)

    if (res.success && res.data) {
      showNotice(
        'success',
        tr(
          `PDF ${selectedCardMembers.length} kartu anggota disimpan di ${res.data.filePath}`,
          `PDF with ${selectedCardMembers.length} member cards saved to ${res.data.filePath}`
        )
      )
    } else if (res.message) {
      showNotice('error', res.message)
    }
  }

  const getMemberTypeDisplay = (memberType: string): string => {
    const found = MEMBER_TYPES.find((item) => item.value.toLowerCase() === memberType.toLowerCase())
    if (!found) return memberType || '—'
    return lang === 'en' ? found.enLabel : found.idLabel
  }

  const institutionDisplayName =
    settings.profile.institutionName.trim() ||
    settings.institutionName.trim() ||
    tr('PERPUSTAKAAN', 'LIBRARY')

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      {/* Notice Toast */}
      {notice && (
        <div
          className={cn(
            'flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm font-medium',
            notice.type === 'success'
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
              : 'border-[var(--la-danger)]/40 bg-[var(--la-danger-soft)] text-[var(--la-danger)]'
          )}
        >
          <div className="flex items-center gap-2">
            {notice.type === 'success' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0" />
            )}
            <span>{notice.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="rounded p-1 opacity-70 hover:opacity-100"
            aria-label={tr('Tutup notifikasi', 'Dismiss notification')}
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Top KPI Summary Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="la-panel rounded-xl p-4">
          <div className="flex items-center justify-between text-xs font-medium text-[var(--la-ink-muted)]">
            <span>{tr('Anggota Aktif', 'Active Members')}</span>
            <Users className="h-4 w-4 text-[var(--la-library)]" />
          </div>
          <div className="mt-1.5 text-2xl font-bold tabular-nums text-[var(--la-ink)]">
            {activeMembers.length}
          </div>
          <div className="mt-0.5 text-[11px] text-[var(--la-ink-muted)]">
            {tr(`dari ${members.length} total anggota`, `of ${members.length} total members`)}
          </div>
        </div>

        <div className="la-panel rounded-xl p-4">
          <div className="flex items-center justify-between text-xs font-medium text-[var(--la-ink-muted)]">
            <span>{tr('Sedang Dipinjam', 'Active Loans')}</span>
            <BookOpen className="h-4 w-4 text-[var(--la-accent)]" />
          </div>
          <div className="mt-1.5 text-2xl font-bold tabular-nums text-[var(--la-ink)]">
            {loanStats.borrowed}
          </div>
          <div className="mt-0.5 text-[11px] text-[var(--la-ink-muted)]">
            {tr(`${loanStats.returned} sudah dikembalikan`, `${loanStats.returned} returned`)}
          </div>
        </div>

        <div className="la-panel rounded-xl p-4">
          <div className="flex items-center justify-between text-xs font-medium text-[var(--la-ink-muted)]">
            <span>{tr('Terlambat', 'Overdue')}</span>
            <AlertCircle className="h-4 w-4 text-[var(--la-danger)]" />
          </div>
          <div
            className={cn(
              'mt-1.5 text-2xl font-bold tabular-nums',
              loanStats.overdue > 0 ? 'text-[var(--la-danger)]' : 'text-[var(--la-ink)]'
            )}
          >
            {loanStats.overdue}
          </div>
          <div className="mt-0.5 text-[11px] text-[var(--la-ink-muted)]">
            {tr('melewati jatuh tempo', 'past due date')}
          </div>
        </div>

        <div className="la-panel rounded-xl p-4">
          <div className="flex items-center justify-between text-xs font-medium text-[var(--la-ink-muted)]">
            <span>{tr('Total Denda Tercatat', 'Recorded Fines')}</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="mt-1.5 text-xl font-bold tabular-nums text-[var(--la-ink)]">
            {formatRupiah(loanStats.totalRecordedFines, lang)}
          </div>
          <div className="mt-0.5 text-[11px] text-[var(--la-ink-muted)]">
            {tr(`Tarif: ${formatRupiah(dailyFine, lang)}/hari`, `Rate: ${formatRupiah(dailyFine, lang)}/day`)}
          </div>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="la-panel flex flex-wrap items-center gap-2 rounded-xl p-2">
        <button
          type="button"
          onClick={() => setActiveTab('loans')}
          className={cn(
            'flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors',
            activeTab === 'loans'
              ? 'bg-[var(--la-accent)] text-white shadow-sm'
              : 'text-[var(--la-ink-secondary)] hover:bg-[var(--la-surface-subtle)]'
          )}
        >
          <BookOpen className="h-4 w-4" />
          <span>{tr('Peminjaman & Pengembalian', 'Loans & Returns')}</span>
          {loanStats.borrowed > 0 && (
            <span
              className={cn(
                'rounded-full px-2 py-0.5 text-[11px] tabular-nums',
                activeTab === 'loans'
                  ? 'bg-white/20 text-white'
                  : 'bg-[var(--la-accent-soft)] text-[var(--la-accent)]'
              )}
            >
              {loanStats.borrowed}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('members')}
          className={cn(
            'flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors',
            activeTab === 'members'
              ? 'bg-[var(--la-accent)] text-white shadow-sm'
              : 'text-[var(--la-ink-secondary)] hover:bg-[var(--la-surface-subtle)]'
          )}
        >
          <Users className="h-4 w-4" />
          <span>{tr('Daftar Anggota', 'Members')}</span>
          <span
            className={cn(
              'rounded-full px-2 py-0.5 text-[11px] tabular-nums',
              activeTab === 'members'
                ? 'bg-white/20 text-white'
                : 'bg-[var(--la-surface-subtle)] text-[var(--la-ink-muted)]'
            )}
          >
            {members.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('cards')}
          className={cn(
            'flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors',
            activeTab === 'cards'
              ? 'bg-[var(--la-accent)] text-white shadow-sm'
              : 'text-[var(--la-ink-secondary)] hover:bg-[var(--la-surface-subtle)]'
          )}
        >
          <CreditCard className="h-4 w-4" />
          <span>{tr('Cetak Kartu Anggota', 'Print Member Cards')}</span>
        </button>
      </div>

      {/* TAB 1: LOANS & RETURNS */}
      {activeTab === 'loans' && (
        <div className="space-y-5">
          {/* Quick Loan Form */}
          <form onSubmit={handleCreateLoan} className="la-panel rounded-xl p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-[var(--la-ink)]">
                  {tr('Catat Peminjaman Cepat', 'Quick Loan Entry')}
                </h2>
                <p className="text-xs text-[var(--la-ink-muted)]">
                  {tr(
                    'Pilih anggota aktif, lalu scan barcode buku atau pilih langsung dari katalog lokal.',
                    'Select an active member, then scan a book barcode or pick directly from the local catalog.'
                  )}
                </p>
              </div>
              {activeMembers.length === 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('members')
                    openAddMemberForm()
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--la-accent)]/40 bg-[var(--la-accent-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--la-accent)] hover:opacity-90"
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  <span>{tr('Tambah Anggota Dulu', 'Add Member First')}</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-4">
              <div className="lg:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-[var(--la-ink-secondary)]">
                  {tr('Anggota Peminjam', 'Borrowing Member')} *
                </label>
                <select
                  value={selectedMemberId}
                  onChange={(e) => setSelectedMemberId(e.target.value)}
                  className="la-input w-full rounded-lg px-3 py-2 text-sm"
                  required
                >
                  <option value="">
                    {activeMembers.length > 0
                      ? tr('-- Pilih Anggota Aktif --', '-- Select Active Member --')
                      : tr('Belum ada anggota aktif', 'No active members yet')}
                  </option>
                  {activeMembers.map((m) => (
                    <option key={m.id} value={String(m.id)}>
                      {m.memberCode} — {m.fullName}
                      {m.departmentOrClass ? ` (${m.departmentOrClass})` : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--la-ink-secondary)]">
                  {tr('Scan / Ketik Barcode Buku', 'Scan / Enter Book Barcode')}
                </label>
                <div className="relative">
                  <ScanBarcode className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[var(--la-ink-muted)]" />
                  <input
                    type="text"
                    value={bookBarcodeInput}
                    onChange={(e) => handleBarcodeChange(e.target.value)}
                    placeholder={tr('Scan barcode / ISBN...', 'Scan barcode / ISBN...')}
                    className="la-input w-full rounded-lg py-2 pl-9 pr-3 text-sm font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--la-ink-secondary)]">
                  {tr('Atau Pilih dari Katalog', 'Or Pick from Catalog')}
                </label>
                <select
                  value={selectedBookId}
                  onChange={(e) => handleCatalogBookPick(e.target.value)}
                  className="la-input w-full rounded-lg px-3 py-2 text-sm"
                >
                  <option value="">
                    {tr('-- Pilih Buku Katalog --', '-- Pick Catalog Book --')}
                  </option>
                  {books.map((book) => (
                    <option key={book.id} value={String(book.id)}>
                      {book.barcode ? `[${book.barcode}] ` : ''}
                      {book.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="lg:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-[var(--la-ink-secondary)]">
                  {tr('Judul Buku', 'Book Title')} *
                </label>
                <input
                  type="text"
                  value={bookTitleInput}
                  onChange={(e) => setBookTitleInput(e.target.value)}
                  placeholder={tr(
                    'Otomatis terisi dari barcode/katalog atau ketik manual...',
                    'Auto-filled from barcode/catalog or type manually...'
                  )}
                  className="la-input w-full rounded-lg px-3 py-2 text-sm"
                  required
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--la-ink-secondary)]">
                  {tr('Tanggal Pinjam', 'Loan Date')}
                </label>
                <input
                  type="date"
                  value={loanDate}
                  onChange={(e) => handleLoanDateChange(e.target.value)}
                  className="la-input w-full rounded-lg px-3 py-2 text-sm tabular-nums"
                  required
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--la-ink-secondary)]">
                  {tr('Jatuh Tempo (+7 hari)', 'Due Date (+7 days)')}
                </label>
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="la-input w-full rounded-lg px-3 py-2 text-sm tabular-nums"
                  required
                />
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <input
                type="text"
                value={loanNotes}
                onChange={(e) => setLoanNotes(e.target.value)}
                placeholder={tr('Catatan opsional (mis. kondisi buku)...', 'Optional notes (e.g. book condition)...')}
                className="la-input flex-1 min-w-[220px] rounded-lg px-3 py-2 text-sm"
              />
              <button
                type="submit"
                disabled={savingLoan || activeMembers.length === 0}
                className="la-btn-3d inline-flex items-center gap-2 rounded-lg bg-[var(--la-accent)] px-4 py-2 text-sm font-semibold text-white hover:bg-[var(--la-accent-hover)] disabled:opacity-50"
              >
                <Plus className="h-4 w-4" />
                <span>
                  {savingLoan
                    ? tr('Menyimpan...', 'Saving...')
                    : tr('Catat Peminjaman', 'Record Loan')}
                </span>
              </button>
            </div>
          </form>

          {/* Filter & Fine Config Bar */}
          <div className="la-panel flex flex-wrap items-center justify-between gap-3 rounded-xl p-4">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'all', label: tr('Semua', 'All'), count: loans.length },
                  { id: 'borrowed', label: tr('Dipinjam', 'Active'), count: loanStats.borrowed },
                  { id: 'overdue', label: tr('Terlambat', 'Overdue'), count: loanStats.overdue },
                  { id: 'returned', label: tr('Dikembalikan', 'Returned'), count: loanStats.returned }
                ] as Array<{ id: LoanFilter; label: string; count: number }>
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setLoanFilter(tab.id)}
                  className={cn(
                    'rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors',
                    loanFilter === tab.id
                      ? 'bg-[var(--la-accent-soft)] text-[var(--la-accent)] border border-[var(--la-accent)]/30'
                      : 'text-[var(--la-ink-muted)] hover:bg-[var(--la-surface-subtle)]'
                  )}
                >
                  {tab.label} ({tab.count})
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2 text-xs">
                <span className="font-medium text-[var(--la-ink-muted)]">
                  {tr('Denda/hari (Rp):', 'Daily Fine (Rp):')}
                </span>
                <input
                  type="number"
                  min={0}
                  step={100}
                  value={dailyFine}
                  onChange={(e) => setDailyFine(Math.max(0, Number(e.target.value) || 0))}
                  className="la-input w-24 rounded-lg px-2.5 py-1.5 text-xs font-semibold tabular-nums"
                />
              </div>

              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-2 h-3.5 w-3.5 text-[var(--la-ink-muted)]" />
                <input
                  type="text"
                  value={loanSearch}
                  onChange={(e) => setLoanSearch(e.target.value)}
                  placeholder={tr('Cari peminjam / buku...', 'Search member / book...')}
                  className="la-input w-56 rounded-lg py-1.5 pl-8 pr-3 text-xs"
                />
              </div>
            </div>
          </div>

          {/* Loans Table */}
          <div className="la-panel overflow-hidden rounded-xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[var(--la-border)] bg-[var(--la-surface-subtle)] text-xs font-semibold uppercase tracking-wide text-[var(--la-ink-muted)]">
                    <th className="px-4 py-3">{tr('Anggota', 'Member')}</th>
                    <th className="px-4 py-3">{tr('Buku & Barcode', 'Book & Barcode')}</th>
                    <th className="px-4 py-3">{tr('Pinjam / Tempo', 'Loan / Due')}</th>
                    <th className="px-4 py-3">{tr('Keterlambatan & Denda', 'Overdue & Fine')}</th>
                    <th className="px-4 py-3">{tr('Status', 'Status')}</th>
                    <th className="px-4 py-3 text-right">{tr('Aksi', 'Actions')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--la-border)]">
                  {loading ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-10 text-center text-sm text-[var(--la-ink-muted)]">
                        {tr('Memuat data sirkulasi...', 'Loading circulation data...')}
                      </td>
                    </tr>
                  ) : filteredLoans.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-10 text-center text-sm text-[var(--la-ink-muted)]">
                        {tr(
                          'Belum ada data peminjaman yang cocok dengan filter.',
                          'No loan records match the current filter.'
                        )}
                      </td>
                    </tr>
                  ) : (
                    filteredLoans.map((loan) => {
                      const overdueDays = computeOverdueDays(loan.dueDate, loan.status)
                      const estimatedFine = overdueDays * Math.max(0, dailyFine)
                      const isReturned = loan.status === 'returned'

                      return (
                        <tr
                          key={loan.id}
                          className="hover:bg-[var(--la-surface-subtle)]/50 transition-colors"
                        >
                          <td className="px-4 py-3">
                            <div className="font-semibold text-[var(--la-ink)]">
                              {loan.memberNameSnapshot}
                            </div>
                            <div className="font-mono text-xs text-[var(--la-ink-muted)]">
                              {loan.memberCodeSnapshot}
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <div className="font-medium text-[var(--la-ink)]">
                              {loan.bookTitleSnapshot}
                            </div>
                            <div className="font-mono text-xs text-[var(--la-ink-muted)]">
                              {loan.bookBarcodeSnapshot || '—'}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-xs tabular-nums">
                            <div className="text-[var(--la-ink)]">{loan.loanDate}</div>
                            <div className="text-[var(--la-ink-muted)]">
                              {tr('Tempo:', 'Due:')} {loan.dueDate}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-xs tabular-nums">
                            {isReturned ? (
                              <div className="text-[var(--la-ink-secondary)]">
                                {loan.fineAmount > 0 ? (
                                  <span className="font-semibold text-amber-700 dark:text-amber-400">
                                    {formatRupiah(loan.fineAmount, lang)}
                                  </span>
                                ) : (
                                  <span className="text-[var(--la-ink-muted)]">
                                    {tr('Tidak ada denda', 'No fine')}
                                  </span>
                                )}
                                {loan.returnedAt && (
                                  <div className="text-[11px] text-[var(--la-ink-muted)]">
                                    {tr('Kembali:', 'Returned:')} {loan.returnedAt.slice(0, 10)}
                                  </div>
                                )}
                              </div>
                            ) : overdueDays > 0 ? (
                              <div>
                                <div className="font-bold text-[var(--la-danger)]">
                                  {tr(`Terlambat ${overdueDays} hari`, `${overdueDays} day(s) overdue`)}
                                </div>
                                <div className="font-semibold text-[var(--la-ink)]">
                                  {formatRupiah(estimatedFine, lang)}
                                </div>
                              </div>
                            ) : (
                              <span className="text-emerald-700 dark:text-emerald-400">
                                {tr('Tepat waktu', 'On schedule')}
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            {isReturned ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                                <CheckCircle2 className="h-3 w-3" />
                                {tr('Dikembalikan', 'Returned')}
                              </span>
                            ) : overdueDays > 0 ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--la-danger-soft)] px-2.5 py-0.5 text-xs font-semibold text-[var(--la-danger)]">
                                <AlertCircle className="h-3 w-3" />
                                {tr('Terlambat', 'Overdue')}
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--la-accent-soft)] px-2.5 py-0.5 text-xs font-semibold text-[var(--la-accent)]">
                                <BookOpen className="h-3 w-3" />
                                {tr('Dipinjam', 'Borrowed')}
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              {!isReturned && (
                                <button
                                  type="button"
                                  onClick={() => void handleReturnLoan(loan)}
                                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                                >
                                  <RotateCcw className="h-3.5 w-3.5" />
                                  <span>{tr('Kembalikan', 'Return')}</span>
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => void handleDeleteLoan(loan)}
                                className="rounded-lg p-1.5 text-[var(--la-ink-muted)] hover:bg-[var(--la-danger-soft)] hover:text-[var(--la-danger)]"
                                title={tr('Hapus riwayat', 'Delete record')}
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      )
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: MEMBERS */}
      {activeTab === 'members' && (
        <div className="space-y-5">
          {/* Toolbar */}
          <div className="la-panel flex flex-wrap items-center justify-between gap-3 rounded-xl p-4">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[var(--la-ink-muted)]" />
                <input
                  type="text"
                  value={memberSearch}
                  onChange={(e) => setMemberSearch(e.target.value)}
                  placeholder={tr('Cari nama, kode, kelas/unit...', 'Search name, code, class/dept...')}
                  className="la-input w-64 rounded-lg py-2 pl-9 pr-3 text-sm"
                />
              </div>

              <select
                value={memberStatusFilter}
                onChange={(e) =>
                  setMemberStatusFilter(e.target.value as 'all' | LibraryMemberStatus)
                }
                className="la-input rounded-lg px-3 py-2 text-sm"
              >
                <option value="all">{tr('Semua Status', 'All Statuses')}</option>
                <option value="active">{tr('Aktif', 'Active')}</option>
                <option value="inactive">{tr('Nonaktif', 'Inactive')}</option>
              </select>
            </div>

            <button
              type="button"
              onClick={openAddMemberForm}
              className="la-btn-3d inline-flex items-center gap-2 rounded-lg bg-[var(--la-accent)] px-4 py-2 text-sm font-semibold text-white hover:bg-[var(--la-accent-hover)]"
            >
              <UserPlus className="h-4 w-4" />
              <span>{tr('Tambah Anggota', 'Add Member')}</span>
            </button>
          </div>

          {/* Add / Edit Member Form */}
          {showMemberForm && (
            <form onSubmit={handleSaveMember} className="la-panel rounded-xl p-5">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-sm font-bold text-[var(--la-ink)]">
                  {editingMemberId !== null
                    ? tr('Edit Data Anggota', 'Edit Member Details')
                    : tr('Tambah Anggota Baru', 'Add New Member')}
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setShowMemberForm(false)
                    setEditingMemberId(null)
                  }}
                  className="rounded-lg p-1 text-[var(--la-ink-muted)] hover:bg-[var(--la-surface-subtle)]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--la-ink-secondary)]">
                    {tr('Kode Anggota', 'Member Code')} *
                  </label>
                  <input
                    type="text"
                    value={memberForm.memberCode}
                    onChange={(e) =>
                      setMemberForm((prev) => ({ ...prev, memberCode: e.target.value }))
                    }
                    placeholder="MBR-001"
                    className="la-input w-full rounded-lg px-3 py-2 font-mono text-sm"
                    required
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-[var(--la-ink-secondary)]">
                    {tr('Nama Lengkap', 'Full Name')} *
                  </label>
                  <input
                    type="text"
                    value={memberForm.fullName}
                    onChange={(e) =>
                      setMemberForm((prev) => ({ ...prev, fullName: e.target.value }))
                    }
                    placeholder={tr('Nama lengkap anggota...', 'Member full name...')}
                    className="la-input w-full rounded-lg px-3 py-2 text-sm"
                    required
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--la-ink-secondary)]">
                    {tr('Jenis Anggota', 'Member Type')}
                  </label>
                  <select
                    value={memberForm.memberType}
                    onChange={(e) =>
                      setMemberForm((prev) => ({ ...prev, memberType: e.target.value }))
                    }
                    className="la-input w-full rounded-lg px-3 py-2 text-sm"
                  >
                    {MEMBER_TYPES.map((t) => (
                      <option key={t.value} value={t.value}>
                        {lang === 'en' ? t.enLabel : t.idLabel}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--la-ink-secondary)]">
                    {tr('Kelas / Jurusan / Unit', 'Class / Department')}
                  </label>
                  <input
                    type="text"
                    value={memberForm.departmentOrClass}
                    onChange={(e) =>
                      setMemberForm((prev) => ({ ...prev, departmentOrClass: e.target.value }))
                    }
                    placeholder={tr('Mis. XII IPA 1 / Prodi Ilmu Perpustakaan', 'e.g. Grade 12 / Library Science')}
                    className="la-input w-full rounded-lg px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--la-ink-secondary)]">
                    {tr('Nomor Telepon / WA', 'Phone Number')}
                  </label>
                  <input
                    type="text"
                    value={memberForm.phone}
                    onChange={(e) => setMemberForm((prev) => ({ ...prev, phone: e.target.value }))}
                    placeholder="08..."
                    className="la-input w-full rounded-lg px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--la-ink-secondary)]">
                    Email
                  </label>
                  <input
                    type="email"
                    value={memberForm.email}
                    onChange={(e) => setMemberForm((prev) => ({ ...prev, email: e.target.value }))}
                    placeholder="nama@contoh.id"
                    className="la-input w-full rounded-lg px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--la-ink-secondary)]">
                    Status
                  </label>
                  <select
                    value={memberForm.status}
                    onChange={(e) =>
                      setMemberForm((prev) => ({
                        ...prev,
                        status: e.target.value as LibraryMemberStatus
                      }))
                    }
                    className="la-input w-full rounded-lg px-3 py-2 text-sm"
                  >
                    <option value="active">{tr('Aktif', 'Active')}</option>
                    <option value="inactive">{tr('Nonaktif', 'Inactive')}</option>
                  </select>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                <input
                  type="text"
                  value={memberForm.notes}
                  onChange={(e) => setMemberForm((prev) => ({ ...prev, notes: e.target.value }))}
                  placeholder={tr('Catatan tambahan (opsional)...', 'Additional notes (optional)...')}
                  className="la-input flex-1 min-w-[220px] rounded-lg px-3 py-2 text-sm"
                />
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowMemberForm(false)
                      setEditingMemberId(null)
                    }}
                    className="rounded-lg border border-[var(--la-border)] px-4 py-2 text-sm font-medium text-[var(--la-ink-secondary)] hover:bg-[var(--la-surface-subtle)]"
                  >
                    {tr('Batal', 'Cancel')}
                  </button>
                  <button
                    type="submit"
                    disabled={savingMember}
                    className="la-btn-3d inline-flex items-center gap-2 rounded-lg bg-[var(--la-accent)] px-4 py-2 text-sm font-semibold text-white hover:bg-[var(--la-accent-hover)] disabled:opacity-50"
                  >
                    <UserCheck className="h-4 w-4" />
                    <span>
                      {savingMember
                        ? tr('Menyimpan...', 'Saving...')
                        : editingMemberId !== null
                          ? tr('Simpan Perubahan', 'Save Changes')
                          : tr('Simpan Anggota', 'Save Member')}
                    </span>
                  </button>
                </div>
              </div>
            </form>
          )}

          {/* Members Table */}
          <div className="la-panel overflow-hidden rounded-xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[var(--la-border)] bg-[var(--la-surface-subtle)] text-xs font-semibold uppercase tracking-wide text-[var(--la-ink-muted)]">
                    <th className="px-4 py-3">{tr('Kode', 'Code')}</th>
                    <th className="px-4 py-3">{tr('Nama Anggota', 'Member Name')}</th>
                    <th className="px-4 py-3">{tr('Jenis & Kelas/Unit', 'Type & Class/Dept')}</th>
                    <th className="px-4 py-3">{tr('Kontak', 'Contact')}</th>
                    <th className="px-4 py-3">{tr('Status', 'Status')}</th>
                    <th className="px-4 py-3 text-right">{tr('Aksi', 'Actions')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--la-border)]">
                  {loading ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-10 text-center text-sm text-[var(--la-ink-muted)]">
                        {tr('Memuat daftar anggota...', 'Loading members...')}
                      </td>
                    </tr>
                  ) : filteredMembers.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-10 text-center text-sm text-[var(--la-ink-muted)]">
                        {tr(
                          'Belum ada anggota terdaftar. Klik "Tambah Anggota" untuk mulai.',
                          'No members registered yet. Click "Add Member" to get started.'
                        )}
                      </td>
                    </tr>
                  ) : (
                    filteredMembers.map((member) => {
                      const activeLoans = activeLoansCountByMember.get(member.id) ?? 0
                      return (
                        <tr
                          key={member.id}
                          className="hover:bg-[var(--la-surface-subtle)]/50 transition-colors"
                        >
                          <td className="px-4 py-3 font-mono text-xs font-bold text-[var(--la-ink)]">
                            {member.memberCode}
                          </td>
                          <td className="px-4 py-3">
                            <div className="font-semibold text-[var(--la-ink)]">
                              {member.fullName}
                            </div>
                            {activeLoans > 0 && (
                              <div className="text-[11px] font-medium text-[var(--la-accent)]">
                                {tr(
                                  `${activeLoans} buku sedang dipinjam`,
                                  `${activeLoans} active loan(s)`
                                )}
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-3 text-xs">
                            <div className="font-medium text-[var(--la-ink)]">
                              {getMemberTypeDisplay(member.memberType)}
                            </div>
                            <div className="text-[var(--la-ink-muted)]">
                              {member.departmentOrClass || '—'}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-xs text-[var(--la-ink-secondary)]">
                            <div>{member.phone || '—'}</div>
                            {member.email && (
                              <div className="text-[var(--la-ink-muted)]">{member.email}</div>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            {member.status === 'active' ? (
                              <span className="inline-flex rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                                {tr('Aktif', 'Active')}
                              </span>
                            ) : (
                              <span className="inline-flex rounded-full bg-[var(--la-surface-subtle)] px-2.5 py-0.5 text-xs font-semibold text-[var(--la-ink-muted)]">
                                {tr('Nonaktif', 'Inactive')}
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => openEditMemberForm(member)}
                                className="rounded-lg p-1.5 text-[var(--la-ink-muted)] hover:bg-[var(--la-surface-subtle)] hover:text-[var(--la-ink)]"
                                title={tr('Edit anggota', 'Edit member')}
                              >
                                <Edit3 className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleDeleteMember(member)}
                                className="rounded-lg p-1.5 text-[var(--la-ink-muted)] hover:bg-[var(--la-danger-soft)] hover:text-[var(--la-danger)]"
                                title={tr('Hapus anggota', 'Delete member')}
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      )
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: PRINT MEMBER CARDS */}
      {activeTab === 'cards' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Left: Member Selection */}
          <div className="la-panel rounded-xl p-4 lg:col-span-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-[var(--la-ink)]">
                  {tr('Pilih Anggota untuk Dicetak', 'Select Members to Print')}
                </h2>
                <p className="text-xs text-[var(--la-ink-muted)]">
                  {tr(
                    'Ukuran kartu standar ID CR80 (85.6 × 54 mm) pada kertas A4.',
                    'Standard CR80 ID-card size (85.6 × 54 mm) on A4 grid.'
                  )}
                </p>
              </div>
              <span className="rounded-full bg-[var(--la-accent-soft)] px-2.5 py-1 text-xs font-bold tabular-nums text-[var(--la-accent)]">
                {selectedCardMembers.length} {tr('dipilih', 'selected')}
              </span>
            </div>

            <div className="mb-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setSelectedCardMemberIds(activeMembers.map((m) => m.id))}
                className="rounded-lg border border-[var(--la-border)] bg-[var(--la-surface-subtle)] px-2.5 py-1 text-xs font-semibold text-[var(--la-ink-secondary)] hover:border-[var(--la-border-strong)]"
              >
                {tr('Pilih Semua Aktif', 'Select All Active')} ({activeMembers.length})
              </button>
              <button
                type="button"
                onClick={() => setSelectedCardMemberIds(members.map((m) => m.id))}
                className="rounded-lg border border-[var(--la-border)] bg-[var(--la-surface-subtle)] px-2.5 py-1 text-xs font-semibold text-[var(--la-ink-secondary)] hover:border-[var(--la-border-strong)]"
              >
                {tr('Pilih Semua', 'Select All')} ({members.length})
              </button>
              <button
                type="button"
                onClick={() => setSelectedCardMemberIds([])}
                className="rounded-lg border border-[var(--la-border)] px-2.5 py-1 text-xs font-medium text-[var(--la-ink-muted)] hover:bg-[var(--la-surface-subtle)]"
              >
                {tr('Kosongkan', 'Clear')}
              </button>
            </div>

            <div className="max-h-[420px] space-y-1.5 overflow-y-auto pr-1">
              {members.length === 0 ? (
                <div className="rounded-lg border border-dashed border-[var(--la-border)] p-6 text-center text-xs text-[var(--la-ink-muted)]">
                  {tr(
                    'Belum ada anggota. Tambahkan anggota di tab Daftar Anggota terlebih dahulu.',
                    'No members yet. Add members in the Members tab first.'
                  )}
                </div>
              ) : (
                members.map((member) => {
                  const checked = selectedCardMemberIds.includes(member.id)
                  return (
                    <label
                      key={member.id}
                      className={cn(
                        'flex cursor-pointer items-center justify-between gap-3 rounded-lg border px-3 py-2 text-xs transition-colors',
                        checked
                          ? 'border-[var(--la-accent)]/50 bg-[var(--la-accent-soft)]/50'
                          : 'border-[var(--la-border)] bg-[var(--la-surface)] hover:bg-[var(--la-surface-subtle)]'
                      )}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleCardMember(member.id)}
                          className="h-4 w-4 accent-[var(--la-accent)]"
                        />
                        <div className="min-w-0">
                          <div className="truncate font-semibold text-[var(--la-ink)]">
                            {member.fullName}
                          </div>
                          <div className="truncate text-[11px] text-[var(--la-ink-muted)]">
                            <span className="font-mono">{member.memberCode}</span> •{' '}
                            {getMemberTypeDisplay(member.memberType)}
                            {member.departmentOrClass ? ` • ${member.departmentOrClass}` : ''}
                          </div>
                        </div>
                      </div>
                      {member.status === 'inactive' && (
                        <span className="shrink-0 rounded bg-[var(--la-surface-subtle)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--la-ink-muted)]">
                          {tr('Nonaktif', 'Inactive')}
                        </span>
                      )}
                    </label>
                  )
                })
              )}
            </div>
          </div>

          {/* Right: Live Preview + Export PDF */}
          <div className="la-panel flex flex-col rounded-xl p-4 lg:col-span-7">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold text-[var(--la-ink)]">
                  {tr('Pratinjau Kartu Anggota (CR80)', 'Member Card Live Preview (CR80)')}
                </h2>
                <p className="text-xs text-[var(--la-ink-muted)]">
                  {tr(
                    'Menampilkan hingga 4 kartu pertama; semua kartu terpilih akan masuk ke PDF.',
                    'Showing up to first 4 cards; all selected cards will be exported to PDF.'
                  )}
                </p>
              </div>

              <button
                type="button"
                disabled={exportingCards || selectedCardMembers.length === 0}
                onClick={() => void handleExportMemberCardsPdf()}
                className="la-btn-3d inline-flex items-center gap-2 rounded-lg bg-[var(--la-accent)] px-4 py-2 text-sm font-semibold text-white hover:bg-[var(--la-accent-hover)] disabled:opacity-50"
              >
                <FileText className="h-4 w-4" />
                <span>
                  {exportingCards
                    ? tr('Membuat PDF...', 'Generating PDF...')
                    : tr('Ekspor PDF Kartu Anggota', 'Export Member Cards PDF')}
                </span>
              </button>
            </div>

            {selectedCardMembers.length === 0 ? (
              <div className="flex flex-1 items-center justify-center rounded-xl border border-dashed border-[var(--la-border)] p-10 text-center text-sm text-[var(--la-ink-muted)]">
                {tr(
                  'Centang anggota di sebelah kiri untuk melihat pratinjau kartu.',
                  'Check members on the left to preview their cards.'
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {selectedCardMembers.slice(0, 4).map((member) => {
                  const safeCode = sanitizeCode39Value(member.memberCode || `MBR${member.id}`)
                  const barcodeSvg = buildCode39SvgString(safeCode, {
                    height: 28,
                    narrowWidth: 1.15
                  })
                  const initials =
                    member.fullName
                      .trim()
                      .split(/\s+/)
                      .slice(0, 2)
                      .map((p) => p[0]?.toUpperCase() ?? '')
                      .join('') || 'M'

                  return (
                    <div
                      key={member.id}
                      className="overflow-hidden rounded-xl border border-dashed border-[var(--la-border-strong)] bg-white text-[#171614] shadow-sm"
                    >
                      {/* Card Header */}
                      <div className="flex items-center justify-between gap-2 border-b-2 border-[#c89d47] bg-gradient-to-br from-[#1f1b14] to-[#3a2f1d] px-3 py-2 text-white">
                        <div className="flex items-center gap-2 min-w-0">
                          {settings.profile.institutionLogoDataUrl ? (
                            <img
                              src={settings.profile.institutionLogoDataUrl}
                              alt="Logo"
                              className="h-7 w-7 shrink-0 rounded bg-white object-contain p-0.5"
                            />
                          ) : (
                            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded bg-[#9a742b] text-[10px] font-extrabold text-white">
                              {institutionDisplayName.slice(0, 2).toUpperCase()}
                            </div>
                          )}
                          <div className="min-w-0">
                            <div className="text-[8px] font-bold uppercase tracking-wider text-[#e5c886]">
                              {tr('KARTU ANGGOTA', 'MEMBER CARD')}
                            </div>
                            <div className="truncate text-[10px] font-bold">
                              {institutionDisplayName}
                            </div>
                          </div>
                        </div>
                        <span className="shrink-0 rounded-full border border-[#e5c886]/50 bg-[#d6b46c]/20 px-2 py-0.5 text-[9px] font-bold text-[#f6eed9]">
                          {getMemberTypeDisplay(member.memberType)}
                        </span>
                      </div>

                      {/* Card Body */}
                      <div className="flex items-center gap-3 px-3 py-2.5">
                        <div className="flex h-12 w-10 shrink-0 items-center justify-center rounded-md border border-[#d6b46c] bg-[#f6eed9] text-xs font-extrabold text-[#7f5e1f]">
                          {initials}
                        </div>
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="truncate text-xs font-extrabold text-[#171614]">
                            {member.fullName}
                          </div>
                          <div className="text-[10px] text-[#6e6656]">
                            {tr('ID:', 'ID:')}{' '}
                            <span className="font-mono font-bold text-[#171614]">
                              {member.memberCode}
                            </span>
                          </div>
                          <div className="truncate text-[10px] text-[#6e6656]">
                            {tr('Unit:', 'Dept:')}{' '}
                            <span className="font-semibold text-[#171614]">
                              {member.departmentOrClass || '—'}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Card Barcode Footer */}
                      <div className="border-t border-[#e2d9c5] bg-[#faf8f3] px-3 py-1.5">
                        <div
                          className="h-7 overflow-hidden"
                          dangerouslySetInnerHTML={{ __html: barcodeSvg }}
                        />
                        <div className="mt-0.5 flex items-center justify-between text-[9px] text-[#64748b]">
                          <span className="font-mono font-bold tracking-wider text-[#171614]">
                            {safeCode}
                          </span>
                          <span>{todayStr}</span>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

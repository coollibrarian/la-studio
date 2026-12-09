import { useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  CloudDownload,
  Globe,
  Loader2,
  UserRound
} from 'lucide-react'
import type { InstitutionType, ModuleId, UserProfile } from '../../../../shared/types'
import { useAppStore } from '../../stores/use-app-store'
import { cn } from '../../utils/cn'
import { useLang } from '../../utils/i18n'
import { IconArchiveFolder, IconCatalogBook, IconDualStudio } from '../ui/studio-icons'
import { TiltSurface } from '../ui/tilt-surface'
import laStudioLogo from '../../assets/la-studio-logo.png'

type SelectionMode = 'library' | 'archives' | 'both'

interface ModeOption {
  id: SelectionMode
  title: string
  audience: string
  description: string
  features: string[]
  modules: ModuleId[]
}

const INSTITUTION_TYPES: Array<{ value: InstitutionType; labelId: string; labelEn: string }> = [
  { value: 'Sekolah', labelId: 'Sekolah', labelEn: 'School' },
  { value: 'Universitas', labelId: 'Universitas', labelEn: 'University' },
  { value: 'Instansi Pemerintah', labelId: 'Instansi Pemerintah', labelEn: 'Government Agency' },
  { value: 'Perusahaan / Swasta', labelId: 'Perusahaan / Swasta', labelEn: 'Private Company' },
  {
    value: 'Perpustakaan Umum / Komunitas',
    labelId: 'Perpustakaan Umum / Komunitas',
    labelEn: 'Public / Community Library'
  },
  { value: 'Pribadi / Lainnya', labelId: 'Pribadi / Lainnya', labelEn: 'Personal / Other' }
]

export function ModePicker(): React.JSX.Element {
  const { settings, downloadModule, completeOnboarding, setLanguage } = useAppStore()
  const { isEn, tr } = useLang()
  const [step, setStep] = useState<1 | 2>(1)
  const [selected, setSelected] = useState<SelectionMode>('both')
  const [profile, setProfile] = useState<UserProfile>({
    ...settings.profile,
    institutionName: settings.profile.institutionName || settings.institutionName
  })
  const [errorText, setErrorText] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [progressText, setProgressText] = useState('')

  const modeOptions: ModeOption[] = [
    {
      id: 'library',
      title: tr('Mode Pustakawan', 'Librarian Mode'),
      audience: tr('Sekolah, Kampus, Instansi & Umum', 'Schools, Campuses, Agencies & Public'),
      description: tr(
        'Fokus untuk pengolahan koleksi buku perpustakaan dan ekspor cepat ke SLiMS / INLISLite.',
        'Focused on library book cataloging, barcode labels, stock opname, and SLiMS / MARC21 export.'
      ),
      features: [
        tr(
          'Katalog Cepat (ISBN & Manual) + Ekspor CSV SLiMS / MARC21',
          'Quick Catalog (ISBN & Manual) + SLiMS / MARC21 Export'
        ),
        tr(
          'Panduan DDC Umum, Cetak Label + Barcode & Stock Opname',
          'DDC Directory, Spine + Barcode Labels & Stock Opname'
        ),
        tr(
          'Batch File Renamer & PDF Toolkit Offline',
          'Batch File Renamer & Offline PDF Toolkit'
        )
      ],
      modules: ['library']
    },
    {
      id: 'archives',
      title: tr('Mode Arsiparis', 'Archivist Mode'),
      audience: tr(
        'Instansi, Universitas, Kantor & Organisasi',
        'Agencies, Universities, Offices & Organizations'
      ),
      description: tr(
        'Fokus untuk pemberkasan arsip, jadwal retensi (JRA), dan label boks arsip.',
        'Focused on records filing, automated Retention Schedules (JRA), and box/folder labeling.'
      ),
      features: [
        tr(
          'Daftar Arsip, Kalkulator JRA & Usul Musnah/Serah (ANRI)',
          'Archive Register, JRA Calculator & Disposal Lists (ANRI)'
        ),
        tr(
          'Cetak Label Boks & Map Arsip + QR Code Offline (PDF)',
          'Box & Folder Label Printer + Offline QR Code (PDF)'
        ),
        tr(
          'Batch File Renamer & PDF Toolkit Offline untuk hasil scan',
          'Batch File Renamer & Offline PDF Toolkit for scans'
        )
      ],
      modules: ['archives']
    },
    {
      id: 'both',
      title: tr('Studio Lengkap', 'Full Studio'),
      audience: tr('Pustakawan & Arsiparis', 'Librarian & Archivist'),
      description: tr(
        'Aktifkan seluruh alat bantu Perpustakaan dan Kearsipan dalam satu ruang kerja.',
        'Enable all Library and Archives tools together in a single local-first workspace.'
      ),
      features: [
        tr(
          'Seluruh fitur Modul Pustakawan (Katalog, DDC, Label & Stock Opname)',
          'All Librarian Module tools (Catalog, DDC, Labels & Stock Opname)'
        ),
        tr(
          'Seluruh fitur Modul Arsiparis (Daftar Arsip, JRA & Label Boks QR)',
          'All Archivist Module tools (Archives, JRA & QR Box Labels)'
        ),
        tr(
          'Utilitas Batch File Renamer & PDF Toolkit Offline',
          'Batch File Renamer & Offline PDF Toolkit utilities'
        )
      ],
      modules: ['library', 'archives']
    }
  ]

  const roleSuggestions = isEn
    ? ['Librarian', 'Archivist', 'Head Librarian', 'Records Officer', 'Admin Staff']
    : ['Pustakawan', 'Arsiparis', 'Kepala Perpustakaan', 'Staf Tata Usaha', 'Pengelola Arsip']

  const handleContinue = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    if (!profile.fullName.trim()) {
      setErrorText(
        tr('Nama pengguna wajib diisi agar profil tersimpan.', 'Full name is required to save your profile.')
      )
      return
    }
    if (!profile.institutionName.trim()) {
      setErrorText(
        tr('Nama instansi / lembaga wajib diisi.', 'Institution / organization name is required.')
      )
      return
    }

    setErrorText('')
    setSubmitting(true)

    const chosen = modeOptions.find((opt) => opt.id === selected)
    const targetModules: ModuleId[] = chosen ? chosen.modules : ['library', 'archives']

    for (const modId of targetModules) {
      const latestInstalled = useAppStore.getState().settings.installedModules
      if (latestInstalled.includes(modId)) continue

      const label =
        modId === 'library'
          ? tr('Modul Pustakawan', 'Librarian Module')
          : tr('Modul Arsiparis', 'Archivist Module')
      setProgressText(
        tr(`Mengunduh ${label} secara online...`, `Installing ${label}...`)
      )
      const result = await downloadModule(modId)
      if (!result.success) {
        setSubmitting(false)
        setProgressText('')
        setErrorText(result.message)
        return
      }
    }

    setProgressText(
      tr('Menyimpan profil & menyiapkan LA Studio...', 'Saving profile & preparing LA Studio...')
    )
    await completeOnboarding(targetModules, profile)
    setSubmitting(false)
    setProgressText('')
  }

  return (
    <div className="flex min-h-screen w-screen flex-col items-center justify-center bg-[var(--la-canvas)] px-6 py-10 text-[var(--la-ink)]">
      <div className="w-full max-w-4xl">
        {/* Header + Step Indicator + Language Switch */}
        <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="mb-3 flex items-center gap-3">
              <div
                className="flex h-11 w-11 items-center justify-center rounded-xl p-1.5 shadow-sm"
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
              <div>
                <span className="block text-sm font-semibold tracking-tight text-[var(--la-ink)]">
                  LA Studio
                </span>
                <span className="block text-[11px] text-[var(--la-ink-muted)]">
                  Library & Archives Studio
                </span>
              </div>
            </div>
            <h1 className="text-2xl font-semibold tracking-[-0.02em] text-[var(--la-ink)]">
              {step === 1
                ? tr('Selamat datang — pilih modul kerja', 'Welcome — choose your workspace mode')
                : tr('Lengkapi profil pengguna & instansi', 'Complete user & institution profile')}
            </h1>
            <p className="mt-1 max-w-xl text-sm text-[var(--la-ink-secondary)]">
              {step === 1
                ? tr(
                    'Pilih modul Pustakawan, Arsiparis, atau keduanya. Modul yang dipilih akan dipasang lokal dan dapat dipakai offline kapan saja.',
                    'Choose the Librarian module, Archivist module, or both. Selected modules are installed locally and work offline anytime.'
                  )
                : tr(
                    'Data profil ini tersimpan lokal di perangkatmu dan otomatis dipakai pada kop label serta tanda tangan laporan PDF.',
                    'This profile is saved locally on your device and automatically used for PDF label headers and report signatures.'
                  )}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {/* Quick Language Toggle */}
            <button
              type="button"
              onClick={() => void setLanguage(isEn ? 'id' : 'en')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--la-border)] bg-[var(--la-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--la-ink-secondary)] hover:border-[var(--la-border-strong)] hover:text-[var(--la-ink)]"
            >
              <Globe className="h-3.5 w-3.5 text-[var(--la-accent)]" />
              {isEn ? 'EN' : 'ID'}
            </button>

            {/* Clean 2-step indicator */}
            <div className="inline-flex items-center gap-2 rounded-lg border border-[var(--la-border)] bg-[var(--la-surface)] px-3 py-1.5 text-xs">
              <span
                className={cn(
                  'font-semibold',
                  step === 1 ? 'text-[var(--la-accent)]' : 'text-[var(--la-archives)]'
                )}
              >
                {tr('1. Mode Kerja', '1. Workspace Mode')}
              </span>
              <span className="text-[var(--la-ink-muted)]">/</span>
              <span
                className={cn(
                  'font-semibold',
                  step === 2 ? 'text-[var(--la-accent)]' : 'text-[var(--la-ink-muted)]'
                )}
              >
                {tr('2. Profil & Instansi', '2. Profile & Institution')}
              </span>
            </div>
          </div>
        </div>

        {/* STEP 1: Mode Selection */}
        {step === 1 && (
          <div className="la-stage-enter space-y-5">
            <div className="grid gap-3 md:grid-cols-3">
              {modeOptions.map((option) => {
                const isSelected = selected === option.id
                return (
                  <TiltSurface key={option.id} maxTiltDeg={4.5} className="rounded-xl">
                    <button
                      type="button"
                      onClick={() => setSelected(option.id)}
                      className={cn(
                        'flex h-full w-full flex-col rounded-xl border p-5 text-left transition-all duration-150',
                        isSelected
                          ? 'border-[var(--la-accent)] bg-[var(--la-surface)] shadow-md ring-1 ring-[var(--la-accent)]'
                          : 'border-[var(--la-border)] bg-[var(--la-surface)]/80 hover:border-[var(--la-border-strong)] hover:bg-[var(--la-surface)]'
                      )}
                    >
                      <div className="mb-4 flex items-center justify-between">
                        <div
                          className={cn(
                            'flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--la-border)] bg-[var(--la-surface-subtle)]',
                            option.id === 'library' && 'text-[var(--la-library)]',
                            option.id === 'archives' && 'text-[var(--la-archives)]',
                            option.id === 'both' && 'text-[var(--la-ink)]'
                          )}
                        >
                          {option.id === 'library' && <IconCatalogBook className="h-5 w-5" />}
                          {option.id === 'archives' && <IconArchiveFolder className="h-5 w-5" />}
                          {option.id === 'both' && <IconDualStudio className="h-5 w-5" />}
                        </div>

                        <div
                          className={cn(
                            'flex h-5 w-5 items-center justify-center rounded-full border transition-colors',
                            isSelected
                              ? 'border-[var(--la-accent)] bg-[var(--la-accent)] text-white'
                              : 'border-[var(--la-border-strong)]'
                          )}
                        >
                          {isSelected && <Check className="h-3 w-3" />}
                        </div>
                      </div>

                      <h2 className="text-[15px] font-semibold tracking-[-0.01em] text-[var(--la-ink)]">
                        {option.title}
                      </h2>
                      <p className="mt-0.5 text-xs font-medium text-[var(--la-ink-muted)]">
                        {option.audience}
                      </p>
                      <p className="mt-2 text-xs leading-relaxed text-[var(--la-ink-secondary)]">
                        {option.description}
                      </p>

                      <ul className="mt-4 space-y-1.5 border-t border-[var(--la-border)] pt-3 text-xs text-[var(--la-ink-secondary)]">
                        {option.features.map((feat) => (
                          <li key={feat} className="flex items-start gap-2">
                            <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--la-archives)]" />
                            <span>{feat}</span>
                          </li>
                        ))}
                      </ul>
                    </button>
                  </TiltSurface>
                )
              })}
            </div>

            <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
              <div className="inline-flex items-center gap-2 text-xs text-[var(--la-ink-muted)]">
                <CloudDownload className="h-4 w-4 text-[var(--la-accent)]" />
                <span>
                  {tr(
                    'Kamu dapat mengaktifkan atau menambah modul lain kapan saja di menu Kelola Modul.',
                    'You can enable or add other modules anytime from the Manage Modules page.'
                  )}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setStep(2)}
                className="la-btn-3d inline-flex shrink-0 items-center gap-2 rounded-lg bg-[var(--la-ink)] px-5 py-2.5 text-sm font-semibold text-[var(--la-surface)]"
              >
                {tr('Lanjut Isi Profil', 'Continue to Profile')}
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: User & Institution Profile */}
        {step === 2 && (
          <form
            onSubmit={(e) => void handleContinue(e)}
            className="la-panel la-stage-enter rounded-2xl p-6"
          >
            <div className="grid gap-6 md:grid-cols-2">
              {/* Left: Personal Info */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 border-b border-[var(--la-border)] pb-2.5">
                  <UserRound className="h-4 w-4 text-[var(--la-library)]" />
                  <h2 className="text-sm font-semibold text-[var(--la-ink)]">
                    {tr('Informasi Pengguna', 'User Information')}
                  </h2>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[var(--la-ink-secondary)]">
                    {tr('Nama Lengkap', 'Full Name')}{' '}
                    <span className="text-[var(--la-danger)]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={profile.fullName}
                    onChange={(e) => setProfile((p) => ({ ...p, fullName: e.target.value }))}
                    placeholder={tr('Contoh: Nadia Putri, S.IP.', 'Example: Nadia Putri, MLIS')}
                    className="la-input mt-1 w-full rounded-lg px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[var(--la-ink-secondary)]">
                    {tr('Posisi / Jabatan', 'Role / Job Title')}
                  </label>
                  <input
                    type="text"
                    value={profile.roleTitle}
                    onChange={(e) => setProfile((p) => ({ ...p, roleTitle: e.target.value }))}
                    placeholder={tr(
                      'Contoh: Pustakawan / Arsiparis / Staf TU',
                      'Example: Librarian / Archivist / Records Staff'
                    )}
                    className="la-input mt-1 w-full rounded-lg px-3 py-2 text-sm"
                  />
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {roleSuggestions.map((role) => (
                      <button
                        key={role}
                        type="button"
                        onClick={() => setProfile((p) => ({ ...p, roleTitle: role }))}
                        className="rounded border border-[var(--la-border)] bg-[var(--la-surface-subtle)] px-2 py-0.5 text-[10px] font-medium text-[var(--la-ink-secondary)] hover:border-[var(--la-border-strong)] hover:text-[var(--la-ink)]"
                      >
                        {role}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[var(--la-ink-secondary)]">
                      {tr('NIP / ID Pegawai', 'Employee ID')}{' '}
                      <span className="text-[var(--la-ink-muted)]">
                        {tr('(opsional)', '(optional)')}
                      </span>
                    </label>
                    <input
                      type="text"
                      value={profile.employeeId}
                      onChange={(e) => setProfile((p) => ({ ...p, employeeId: e.target.value }))}
                      placeholder="19980101..."
                      className="la-input mt-1 w-full rounded-lg px-3 py-2 font-mono text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[var(--la-ink-secondary)]">
                      Email{' '}
                      <span className="text-[var(--la-ink-muted)]">
                        {tr('(opsional)', '(optional)')}
                      </span>
                    </label>
                    <input
                      type="email"
                      value={profile.email}
                      onChange={(e) => setProfile((p) => ({ ...p, email: e.target.value }))}
                      placeholder={tr('nama@instansi.id', 'name@institution.org')}
                      className="la-input mt-1 w-full rounded-lg px-3 py-2 text-xs"
                    />
                  </div>
                </div>
              </div>

              {/* Right: Institution Info */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 border-b border-[var(--la-border)] pb-2.5">
                  <Building2 className="h-4 w-4 text-[var(--la-archives)]" />
                  <h2 className="text-sm font-semibold text-[var(--la-ink)]">
                    {tr('Informasi Instansi', 'Institution Information')}
                  </h2>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[var(--la-ink-secondary)]">
                    {tr('Nama Instansi / Lembaga', 'Institution / Organization Name')}{' '}
                    <span className="text-[var(--la-danger)]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={profile.institutionName}
                    onChange={(e) => setProfile((p) => ({ ...p, institutionName: e.target.value }))}
                    placeholder={tr(
                      'Contoh: Perpustakaan Universitas / Dinas / Sekolah',
                      'Example: University Library / Records Center / School'
                    )}
                    className="la-input mt-1 w-full rounded-lg px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[var(--la-ink-secondary)]">
                    {tr('Jenis Instansi', 'Institution Type')}
                  </label>
                  <select
                    value={profile.institutionType}
                    onChange={(e) =>
                      setProfile((p) => ({
                        ...p,
                        institutionType: e.target.value as InstitutionType
                      }))
                    }
                    className="la-input mt-1 w-full rounded-lg px-3 py-2 text-sm"
                  >
                    {INSTITUTION_TYPES.map((type) => (
                      <option key={type.value} value={type.value}>
                        {isEn ? type.labelEn : type.labelId}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[var(--la-ink-secondary)]">
                      {tr('Unit Kerja / Bagian', 'Department / Unit')}{' '}
                      <span className="text-[var(--la-ink-muted)]">
                        {tr('(opsional)', '(optional)')}
                      </span>
                    </label>
                    <input
                      type="text"
                      value={profile.unitName}
                      onChange={(e) => setProfile((p) => ({ ...p, unitName: e.target.value }))}
                      placeholder={tr('Contoh: Unit Kearsipan', 'Example: Archives Unit')}
                      className="la-input mt-1 w-full rounded-lg px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[var(--la-ink-secondary)]">
                      {tr('Kota / Kab.', 'City')}{' '}
                      <span className="text-[var(--la-ink-muted)]">
                        {tr('(opsional)', '(optional)')}
                      </span>
                    </label>
                    <input
                      type="text"
                      value={profile.city}
                      onChange={(e) => setProfile((p) => ({ ...p, city: e.target.value }))}
                      placeholder={tr('Contoh: Yogyakarta', 'Example: Jakarta')}
                      className="la-input mt-1 w-full rounded-lg px-3 py-2 text-xs"
                    />
                  </div>
                </div>
              </div>
            </div>

            {errorText && (
              <p className="mt-4 rounded-lg bg-[var(--la-danger-soft)] px-3 py-2 text-xs font-medium text-[var(--la-danger)]">
                {errorText}
              </p>
            )}

            <div className="mt-6 flex items-center justify-between border-t border-[var(--la-border)] pt-4">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="la-press-3d inline-flex items-center gap-1.5 rounded-lg border border-[var(--la-border)] bg-[var(--la-surface-subtle)] px-4 py-2 text-xs font-medium text-[var(--la-ink-secondary)] hover:border-[var(--la-border-strong)] hover:text-[var(--la-ink)]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                {tr('Kembali Pilih Mode', 'Back to Mode')}
              </button>

              <button
                type="submit"
                disabled={submitting}
                className="la-btn-3d inline-flex items-center gap-2 rounded-lg bg-[var(--la-ink)] px-5 py-2.5 text-sm font-semibold text-[var(--la-surface)] disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    {progressText || tr('Memasang Modul...', 'Installing Modules...')}
                  </>
                ) : (
                  <>
                    {tr('Pasang Modul & Buka LA Studio', 'Install Modules & Open LA Studio')}
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}

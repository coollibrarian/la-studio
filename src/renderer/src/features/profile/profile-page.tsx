import { useEffect, useRef, useState } from 'react'
import {
  Building2,
  Camera,
  Check,
  CheckCircle2,
  ImagePlus,
  Mail,
  MapPin,
  Trash2,
  UserRound
} from 'lucide-react'
import type { InstitutionType, UserProfile } from '../../../../shared/types'
import { TiltSurface } from '../../components/ui/tilt-surface'
import { useAppStore } from '../../stores/use-app-store'

const INSTITUTION_TYPES: InstitutionType[] = [
  'Sekolah',
  'Universitas',
  'Instansi Pemerintah',
  'Perusahaan / Swasta',
  'Perpustakaan Umum / Komunitas',
  'Pribadi / Lainnya'
]

function getInstitutionTypeLabel(type: InstitutionType, isEn: boolean): string {
  if (!isEn) return type
  switch (type) {
    case 'Sekolah':
      return 'School'
    case 'Universitas':
      return 'University'
    case 'Instansi Pemerintah':
      return 'Government Agency'
    case 'Perusahaan / Swasta':
      return 'Company / Private'
    case 'Perpustakaan Umum / Komunitas':
      return 'Public / Community Library'
    case 'Pribadi / Lainnya':
      return 'Personal / Other'
    default:
      return type
  }
}

function getInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
  if (parts.length === 0) return 'LA'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
}

function resizeImageToSquareDataUrl(file: File, size = 256, isEn = false): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () =>
      reject(new Error(isEn ? 'Failed to read image file.' : 'Gagal membaca file gambar.'))
    reader.onload = () => {
      const img = new Image()
      img.onerror = () =>
        reject(new Error(isEn ? 'File is not a valid image.' : 'File bukan gambar yang valid.'))
      img.onload = () => {
        const canvas = document.createElement('canvas')
        canvas.width = size
        canvas.height = size
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          reject(new Error(isEn ? 'Canvas is unavailable.' : 'Canvas tidak tersedia.'))
          return
        }
        const minSide = Math.min(img.width, img.height)
        const sx = (img.width - minSide) / 2
        const sy = (img.height - minSide) / 2
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size)
        resolve(canvas.toDataURL('image/jpeg', 0.86))
      }
      img.src = String(reader.result ?? '')
    }
    reader.readAsDataURL(file)
  })
}

function resizeLogoPreserveAspect(file: File, maxSide = 256, isEn = false): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () =>
      reject(new Error(isEn ? 'Failed to read logo file.' : 'Gagal membaca file logo.'))
    reader.onload = () => {
      const img = new Image()
      img.onerror = () =>
        reject(new Error(isEn ? 'File is not a valid image.' : 'File bukan gambar yang valid.'))
      img.onload = () => {
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height))
        const width = Math.max(1, Math.round(img.width * scale))
        const height = Math.max(1, Math.round(img.height * scale))
        const canvas = document.createElement('canvas')
        canvas.width = width
        canvas.height = height
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          reject(new Error(isEn ? 'Canvas is unavailable.' : 'Canvas tidak tersedia.'))
          return
        }
        ctx.drawImage(img, 0, 0, width, height)
        resolve(canvas.toDataURL('image/png'))
      }
      img.src = String(reader.result ?? '')
    }
    reader.readAsDataURL(file)
  })
}

export function ProfilePage(): React.JSX.Element {
  const { settings, updateProfile } = useAppStore()
  const isEn = settings.language === 'en'
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const logoInputRef = useRef<HTMLInputElement | null>(null)
  const [form, setForm] = useState<UserProfile>(settings.profile)
  const [saving, setSaving] = useState(false)
  const [savedNotice, setSavedNotice] = useState(false)
  const [photoError, setPhotoError] = useState('')
  const [logoError, setLogoError] = useState('')

  useEffect(() => {
    setForm(settings.profile)
  }, [settings.profile])

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>): Promise<void> => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return

    if (!file.type.startsWith('image/')) {
      setPhotoError(
        isEn ? 'Please select an image file (JPG, PNG, WebP).' : 'Pilih file gambar (JPG, PNG, WebP).'
      )
      return
    }

    setPhotoError('')
    try {
      const dataUrl = await resizeImageToSquareDataUrl(file, 256, isEn)
      const nextProfile: UserProfile = { ...form, avatarDataUrl: dataUrl }
      setForm(nextProfile)
      await updateProfile(nextProfile)
      setSavedNotice(true)
      window.setTimeout(() => setSavedNotice(false), 2500)
    } catch (error) {
      setPhotoError(
        error instanceof Error
          ? error.message
          : isEn
            ? 'Failed to process photo.'
            : 'Gagal memproses foto profil.'
      )
    }
  }

  const handleRemovePhoto = async (): Promise<void> => {
    const nextProfile: UserProfile = { ...form, avatarDataUrl: '' }
    setForm(nextProfile)
    await updateProfile(nextProfile)
    setSavedNotice(true)
    window.setTimeout(() => setSavedNotice(false), 2500)
  }

  const handleLogoChange = async (e: React.ChangeEvent<HTMLInputElement>): Promise<void> => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return

    if (!file.type.startsWith('image/')) {
      setLogoError(
        isEn ? 'Please select an image file (PNG, JPG, WebP).' : 'Pilih file gambar (PNG, JPG, WebP).'
      )
      return
    }

    setLogoError('')
    try {
      const dataUrl = await resizeLogoPreserveAspect(file, 256, isEn)
      const nextProfile: UserProfile = { ...form, institutionLogoDataUrl: dataUrl }
      setForm(nextProfile)
      await updateProfile(nextProfile)
      setSavedNotice(true)
      window.setTimeout(() => setSavedNotice(false), 2500)
    } catch (error) {
      setLogoError(
        error instanceof Error
          ? error.message
          : isEn
            ? 'Failed to process logo.'
            : 'Gagal memproses logo instansi.'
      )
    }
  }

  const handleRemoveLogo = async (): Promise<void> => {
    const nextProfile: UserProfile = { ...form, institutionLogoDataUrl: '' }
    setForm(nextProfile)
    await updateProfile(nextProfile)
    setSavedNotice(true)
    window.setTimeout(() => setSavedNotice(false), 2500)
  }

  const handleSave = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    setSaving(true)
    await updateProfile(form)
    setSaving(false)
    setSavedNotice(true)
    window.setTimeout(() => setSavedNotice(false), 3000)
  }

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Left: 3D Identity Card Preview */}
      <div className="space-y-4 lg:col-span-4">
        <TiltSurface maxTiltDeg={4} className="rounded-2xl">
          <div className="la-panel rounded-2xl p-5">
            <div className="flex items-center gap-3.5">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                title={isEn ? 'Change profile photo' : 'Ubah foto profil'}
                className="group relative h-14 w-14 shrink-0 overflow-hidden rounded-xl ring-1 ring-[var(--la-gold)]/60"
              >
                {form.avatarDataUrl ? (
                  <img
                    src={form.avatarDataUrl}
                    alt={form.fullName || (isEn ? 'Profile Photo' : 'Foto Profil')}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-[var(--la-ink)] text-sm font-bold tracking-tight text-[var(--la-surface)]">
                    {getInitials(form.fullName)}
                  </div>
                )}
                <div className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 transition-opacity group-hover:opacity-100">
                  <Camera className="h-4 w-4 text-white" />
                </div>
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) => void handlePhotoChange(e)}
                className="hidden"
              />

              <div className="min-w-0">
                <h2 className="truncate text-sm font-semibold text-[var(--la-ink)]">
                  {form.fullName || (isEn ? 'Unnamed User' : 'Pengguna LA Studio')}
                </h2>
                <p className="truncate text-xs text-[var(--la-ink-muted)]">
                  {form.roleTitle || (isEn ? 'Librarian / Archivist' : 'Pustakawan / Arsiparis')}
                </p>
                {form.employeeId && (
                  <p className="mt-0.5 truncate font-mono text-[11px] text-[var(--la-ink-secondary)]">
                    ID: {form.employeeId}
                  </p>
                )}
              </div>
            </div>

            {/* Photo action buttons */}
            <div className="mt-3.5 flex items-center gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="la-press-3d inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-[var(--la-border)] bg-[var(--la-surface-subtle)] px-2.5 py-1.5 text-xs font-medium text-[var(--la-ink-secondary)] hover:border-[var(--la-border-strong)] hover:text-[var(--la-ink)]"
              >
                <Camera className="h-3.5 w-3.5 text-[var(--la-accent)]" />
                {form.avatarDataUrl
                  ? isEn
                    ? 'Change Photo'
                    : 'Ganti Foto'
                  : isEn
                    ? 'Upload Photo'
                    : 'Upload Foto'}
              </button>

              {form.avatarDataUrl && (
                <button
                  type="button"
                  onClick={() => void handleRemovePhoto()}
                  title={isEn ? 'Remove photo' : 'Hapus foto'}
                  className="la-press-3d inline-flex items-center justify-center rounded-lg border border-[var(--la-border)] bg-[var(--la-surface-subtle)] p-1.5 text-[var(--la-ink-muted)] hover:border-[var(--la-danger)] hover:text-[var(--la-danger)]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {photoError && (
              <p className="mt-2 rounded-md bg-[var(--la-danger-soft)] px-2.5 py-1.5 text-[11px] text-[var(--la-danger)]">
                {photoError}
              </p>
            )}

            <div className="mt-4 space-y-2 border-t border-[var(--la-border)] pt-4 text-xs text-[var(--la-ink-secondary)]">
              <div className="flex items-start gap-2.5">
                {form.institutionLogoDataUrl ? (
                  <img
                    src={form.institutionLogoDataUrl}
                    alt={form.institutionName || (isEn ? 'Institution Logo' : 'Logo Instansi')}
                    className="mt-0.5 h-7 w-7 shrink-0 rounded-md border border-[var(--la-border)] bg-[var(--la-surface-subtle)] object-contain p-0.5"
                  />
                ) : (
                  <Building2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--la-archives)]" />
                )}
                <div className="min-w-0">
                  <div className="font-semibold text-[var(--la-ink)]">
                    {form.institutionName || (isEn ? 'Institution not set' : 'Instansi belum diisi')}
                  </div>
                  <div className="text-[11px] text-[var(--la-ink-muted)]">
                    {getInstitutionTypeLabel(form.institutionType, isEn)}
                    {form.unitName ? ` • ${form.unitName}` : ''}
                  </div>
                </div>
              </div>

              {form.city && (
                <div className="flex items-center gap-2 text-[11px] text-[var(--la-ink-muted)]">
                  <MapPin className="h-3.5 w-3.5 shrink-0" />
                  <span>{form.city}</span>
                </div>
              )}

              {form.email && (
                <div className="flex items-center gap-2 text-[11px] text-[var(--la-ink-muted)]">
                  <Mail className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{form.email}</span>
                </div>
              )}
            </div>
          </div>
        </TiltSurface>

        <div className="la-panel-subtle rounded-xl p-4 text-xs leading-relaxed text-[var(--la-ink-secondary)]">
          {isEn
            ? 'Your profile is saved locally in SQLite and automatically populates PDF label headers and report signature blocks.'
            : 'Profil ini tersimpan lokal di SQLite dan otomatis mengisi kop cetak label PDF serta blok tanda tangan petugas pada laporan daftar arsip.'}
        </div>
      </div>

      {/* Right: Editable Profile Form */}
      <form
        onSubmit={(e) => void handleSave(e)}
        className="la-panel space-y-5 rounded-2xl p-6 lg:col-span-8"
      >
        {savedNotice && (
          <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-300">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>
              {isEn ? 'Profile saved successfully.' : 'Profil pengguna & instansi berhasil disimpan.'}
            </span>
          </div>
        )}

        <div>
          <div className="mb-3 flex items-center gap-2 border-b border-[var(--la-border)] pb-2">
            <UserRound className="h-4 w-4 text-[var(--la-library)]" />
            <h3 className="text-sm font-semibold text-[var(--la-ink)]">
              {isEn ? 'Personal Information' : 'Data Diri Pengguna'}
            </h3>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-[var(--la-ink-secondary)]">
                {isEn ? 'Full Name' : 'Nama Lengkap'}
              </label>
              <input
                type="text"
                value={form.fullName}
                onChange={(e) => setForm((p) => ({ ...p, fullName: e.target.value }))}
                placeholder={isEn ? 'Example: Nadia Putri, M.LIS.' : 'Contoh: Nadia Putri, S.IP.'}
                className="la-input mt-1 w-full rounded-lg px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--la-ink-secondary)]">
                {isEn ? 'Role / Position' : 'Posisi / Jabatan'}
              </label>
              <input
                type="text"
                value={form.roleTitle}
                onChange={(e) => setForm((p) => ({ ...p, roleTitle: e.target.value }))}
                placeholder={isEn ? 'Example: Librarian / Archivist' : 'Contoh: Pustakawan / Arsiparis'}
                className="la-input mt-1 w-full rounded-lg px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--la-ink-secondary)]">
                {isEn ? 'Employee / Staff ID' : 'NIP / ID Pegawai'}
              </label>
              <input
                type="text"
                value={form.employeeId}
                onChange={(e) => setForm((p) => ({ ...p, employeeId: e.target.value }))}
                placeholder={isEn ? 'Optional' : 'Opsional'}
                className="la-input mt-1 w-full rounded-lg px-3 py-2 font-mono text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--la-ink-secondary)]">
                Email
              </label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                placeholder={isEn ? 'name@institution.org' : 'nama@instansi.id'}
                className="la-input mt-1 w-full rounded-lg px-3 py-2 text-sm"
              />
            </div>
          </div>
        </div>

        <div>
          <div className="mb-3 flex items-center gap-2 border-b border-[var(--la-border)] pb-2">
            <Building2 className="h-4 w-4 text-[var(--la-archives)]" />
            <h3 className="text-sm font-semibold text-[var(--la-ink)]">
              {isEn ? 'Institution Details' : 'Data Lembaga / Instansi'}
            </h3>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[var(--la-ink-secondary)]">
                {isEn ? 'Institution Logo (shown in top header)' : 'Logo Instansi (tampil di header atas)'}
              </label>
              <div className="mt-1.5 flex flex-wrap items-center gap-3 rounded-xl border border-[var(--la-border)] bg-[var(--la-surface-subtle)]/70 p-3">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[var(--la-border)] bg-[var(--la-surface)] p-1">
                  {form.institutionLogoDataUrl ? (
                    <img
                      src={form.institutionLogoDataUrl}
                      alt={isEn ? 'Institution Logo' : 'Logo Instansi'}
                      className="h-full w-full object-contain"
                    />
                  ) : (
                    <Building2 className="h-5 w-5 text-[var(--la-ink-muted)]" />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="text-xs font-medium text-[var(--la-ink)]">
                    {form.institutionLogoDataUrl
                      ? isEn
                        ? 'Institution logo active'
                        : 'Logo instansi aktif'
                      : isEn
                        ? 'No institution logo uploaded'
                        : 'Belum ada logo instansi'}
                  </div>
                  <div className="text-[11px] text-[var(--la-ink-muted)]">
                    {isEn
                      ? 'PNG with transparent background recommended. Displayed next to institution name in the header.'
                      : 'Disarankan PNG transparan. Otomatis tampil di sebelah nama instansi pada header atas.'}
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <input
                    ref={logoInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/svg+xml"
                    onChange={(e) => void handleLogoChange(e)}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => logoInputRef.current?.click()}
                    className="la-press-3d inline-flex items-center gap-1.5 rounded-lg border border-[var(--la-border)] bg-[var(--la-surface)] px-3 py-1.5 text-xs font-medium text-[var(--la-ink-secondary)] hover:border-[var(--la-border-strong)] hover:text-[var(--la-ink)]"
                  >
                    <ImagePlus className="h-3.5 w-3.5 text-[var(--la-accent)]" />
                    {form.institutionLogoDataUrl
                      ? isEn
                        ? 'Change'
                        : 'Ganti Logo'
                      : isEn
                        ? 'Upload Logo'
                        : 'Upload Logo'}
                  </button>
                  {form.institutionLogoDataUrl && (
                    <button
                      type="button"
                      onClick={() => void handleRemoveLogo()}
                      title={isEn ? 'Remove logo' : 'Hapus logo instansi'}
                      className="la-press-3d rounded-lg border border-[var(--la-border)] bg-[var(--la-surface)] p-1.5 text-[var(--la-ink-muted)] hover:border-[var(--la-danger)] hover:text-[var(--la-danger)]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
              {logoError && (
                <p className="mt-1.5 rounded-md bg-[var(--la-danger-soft)] px-2.5 py-1.5 text-[11px] text-[var(--la-danger)]">
                  {logoError}
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--la-ink-secondary)]">
                {isEn ? 'Institution Name' : 'Nama Instansi / Lembaga'}
              </label>
              <input
                type="text"
                value={form.institutionName}
                onChange={(e) => setForm((p) => ({ ...p, institutionName: e.target.value }))}
                placeholder={
                  isEn
                    ? 'Example: University Library / Records Office / School'
                    : 'Contoh: Perpustakaan Universitas / Dinas / Sekolah'
                }
                className="la-input mt-1 w-full rounded-lg px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--la-ink-secondary)]">
                {isEn ? 'Institution Type' : 'Jenis Instansi'}
              </label>
              <select
                value={form.institutionType}
                onChange={(e) =>
                  setForm((p) => ({ ...p, institutionType: e.target.value as InstitutionType }))
                }
                className="la-input mt-1 w-full rounded-lg px-3 py-2 text-sm"
              >
                {INSTITUTION_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {getInstitutionTypeLabel(type, isEn)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--la-ink-secondary)]">
                {isEn ? 'Department / Unit' : 'Unit Kerja / Bagian'}
              </label>
              <input
                type="text"
                value={form.unitName}
                onChange={(e) => setForm((p) => ({ ...p, unitName: e.target.value }))}
                placeholder={
                  isEn
                    ? 'Example: Records Unit / Central Library'
                    : 'Contoh: Bagian Tata Usaha / Perpustakaan Pusat'
                }
                className="la-input mt-1 w-full rounded-lg px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--la-ink-secondary)]">
                {isEn ? 'City' : 'Kota / Kabupaten'}
              </label>
              <input
                type="text"
                value={form.city}
                onChange={(e) => setForm((p) => ({ ...p, city: e.target.value }))}
                placeholder={isEn ? 'Example: Bandung' : 'Contoh: Bandung'}
                className="la-input mt-1 w-full rounded-lg px-3 py-2 text-sm"
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end border-t border-[var(--la-border)] pt-4">
          <button
            type="submit"
            disabled={saving}
            className="la-btn-3d inline-flex items-center gap-1.5 rounded-lg bg-[var(--la-ink)] px-5 py-2.5 text-xs font-semibold text-[var(--la-surface)] disabled:opacity-60"
          >
            {savedNotice ? (
              <>
                <Check className="h-3.5 w-3.5" />
                {isEn ? 'Saved' : 'Tersimpan'}
              </>
            ) : saving ? (
              isEn ? 'Saving...' : 'Menyimpan...'
            ) : isEn ? (
              'Save Profile'
            ) : (
              'Simpan Profil'
            )}
          </button>
        </div>
      </form>
    </div>
  )
}

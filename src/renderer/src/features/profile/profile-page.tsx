import { useEffect, useRef, useState } from 'react'
import {
  Building2,
  Camera,
  Check,
  CheckCircle2,
  Download,
  ExternalLink,
  Eye,
  ImagePlus,
  Mail,
  MapPin,
  Share2,
  Trash2,
  UserRound
} from 'lucide-react'
import {
  DEFAULT_USER_SOCIAL_LINKS,
  type InstitutionType,
  type UserProfile,
  type UserSocialLinks
} from '../../../../shared/types'
import { TiltSurface } from '../../components/ui/tilt-surface'
import { useAppStore } from '../../stores/use-app-store'

type SocialPlatformKey = keyof UserSocialLinks

const INSTITUTION_TYPES: InstitutionType[] = [
  'Sekolah',
  'Universitas',
  'Instansi Pemerintah',
  'Perusahaan / Swasta',
  'Perpustakaan Umum / Komunitas',
  'Pribadi / Lainnya'
]

function SocialBrandIcon({
  platform,
  className = 'h-3.5 w-3.5'
}: {
  platform: SocialPlatformKey
  className?: string
}): React.JSX.Element {
  switch (platform) {
    case 'linkedin':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M19 3A2 2 0 0 1 21 5V19A2 2 0 0 1 19 21H5A2 2 0 0 1 3 19V5A2 2 0 0 1 5 3H19ZM8.34 17.34V10.67H6.12V17.34H8.34ZM7.23 9.76C7.94 9.76 8.51 9.18 8.51 8.47C8.51 7.76 7.94 7.19 7.23 7.19C6.52 7.19 5.95 7.76 5.95 8.47C5.95 9.18 6.52 9.76 7.23 9.76ZM17.34 17.34V13.68C17.34 11.88 16.95 10.5 14.85 10.5C13.84 10.5 13.16 11.05 12.88 11.58H12.85V10.67H10.72V17.34H12.94V14.04C12.94 13.17 13.1 12.33 14.18 12.33C15.24 12.33 15.26 13.32 15.26 14.09V17.34H17.34Z" />
        </svg>
      )
    case 'facebook':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M14 13.5H16.5L17.5 9.5H14V7.5C14 6.47 14 5.5 16 5.5H17.5V2.14C17.17 2.1 15.94 2 14.64 2C11.93 2 10 3.66 10 6.7V9.5H7V13.5H10V22H14V13.5Z" />
        </svg>
      )
    case 'instagram':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className} aria-hidden="true">
          <rect x="3" y="3" width="18" height="18" rx="5" />
          <circle cx="12" cy="12" r="4" />
          <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
        </svg>
      )
    case 'tiktok':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M16.6 5.82A4.28 4.28 0 0 1 15.54 3H12.45V15.4A2.59 2.59 0 0 1 9.86 18A2.59 2.59 0 0 1 7.27 15.4A2.59 2.59 0 0 1 9.86 12.81C10.14 12.81 10.41 12.85 10.67 12.94V9.78A5.68 5.68 0 0 0 9.86 9.72A5.68 5.68 0 0 0 4.18 15.4A5.68 5.68 0 0 0 9.86 21.08A5.68 5.68 0 0 0 15.54 15.4V9.01A7.35 7.35 0 0 0 19.82 10.4V7.31A4.3 4.3 0 0 1 16.6 5.82Z" />
        </svg>
      )
    case 'x':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M18.244 2.25H21.552L14.325 10.51L22.827 21.75H16.17L10.956 14.933L4.99 21.75H1.68L9.41 12.915L1.254 2.25H8.08L12.793 8.481L18.244 2.25ZM17.083 19.77H18.916L7.084 4.126H5.117L17.083 19.77Z" />
        </svg>
      )
    case 'whatsapp':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91C2.13 13.66 2.59 15.36 3.45 16.86L2.05 22L7.3 20.62C8.75 21.41 10.38 21.83 12.04 21.83C17.5 21.83 21.95 17.38 21.95 11.92C21.95 9.27 20.92 6.78 19.05 4.91C17.18 3.03 14.69 2 12.04 2ZM17.85 16.01C17.6 16.71 16.41 17.34 15.84 17.42C15.33 17.5 14.68 17.53 13.97 17.3C13.53 17.16 12.97 16.97 12.25 16.66C9.22 15.35 7.24 12.3 7.09 12.1C6.94 11.9 5.86 10.46 5.86 8.97C5.86 7.48 6.64 6.75 6.92 6.45C7.19 6.15 7.52 6.07 7.72 6.07C7.92 6.07 8.12 6.07 8.3 6.08C8.48 6.09 8.73 6.01 8.98 6.61C9.23 7.21 9.83 8.7 9.91 8.85C9.98 9 10.03 9.18 9.93 9.38C9.83 9.58 9.78 9.7 9.63 9.88C9.48 10.05 9.32 10.27 9.18 10.4C9.03 10.55 8.88 10.71 9.05 11.01C9.23 11.31 9.83 12.29 10.72 13.09C11.87 14.11 12.84 14.43 13.14 14.58C13.44 14.73 13.62 14.7 13.79 14.5C13.97 14.3 14.55 13.62 14.75 13.32C14.95 13.02 15.15 13.07 15.42 13.17C15.7 13.27 17.18 14 17.48 14.15C17.78 14.3 17.98 14.37 18.05 14.5C18.13 14.62 18.13 15.3 17.85 16.01Z" />
        </svg>
      )
  }
}

const SOCIAL_PLATFORMS: Array<{
  key: SocialPlatformKey
  label: string
  placeholderId: string
  placeholderEn: string
}> = [
  {
    key: 'linkedin',
    label: 'LinkedIn',
    placeholderId: 'linkedin.com/in/username',
    placeholderEn: 'linkedin.com/in/username'
  },
  {
    key: 'facebook',
    label: 'Facebook',
    placeholderId: 'facebook.com/username',
    placeholderEn: 'facebook.com/username'
  },
  {
    key: 'instagram',
    label: 'Instagram',
    placeholderId: '@username atau instagram.com/...',
    placeholderEn: '@username or instagram.com/...'
  },
  {
    key: 'tiktok',
    label: 'TikTok',
    placeholderId: '@username atau tiktok.com/@...',
    placeholderEn: '@username or tiktok.com/@...'
  },
  {
    key: 'x',
    label: 'X (Twitter)',
    placeholderId: '@username atau x.com/...',
    placeholderEn: '@username or x.com/...'
  },
  {
    key: 'whatsapp',
    label: 'WhatsApp',
    placeholderId: '0812xxxx atau wa.me/62812xxxx',
    placeholderEn: '+62812xxxx or wa.me/62812xxxx'
  }
]

function buildSocialUrl(platform: SocialPlatformKey, rawValue: string): string {
  const val = rawValue.trim()
  if (!val) return ''
  if (/^https?:\/\//i.test(val)) return val
  if (/^(www\.)?[a-z0-9-]+\.[a-z]{2,}/i.test(val)) {
    return `https://${val}`
  }

  const handle = val.replace(/^@+/, '')
  switch (platform) {
    case 'linkedin':
      return `https://www.linkedin.com/in/${handle}`
    case 'facebook':
      return `https://www.facebook.com/${handle}`
    case 'instagram':
      return `https://www.instagram.com/${handle}`
    case 'tiktok':
      return `https://www.tiktok.com/@${handle}`
    case 'x':
      return `https://x.com/${handle}`
    case 'whatsapp': {
      let digits = val.replace(/\D/g, '')
      if (digits.startsWith('0')) {
        digits = `62${digits.slice(1)}`
      }
      return digits ? `https://wa.me/${digits}` : ''
    }
  }
}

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

/**
 * Crops & resizes uploaded profile photo to crisp 3x4 portrait ratio (360x480)
 * so both sidebar avatar & formal 3x4 pas foto preview look sharp.
 */
function resizeImageTo3x4DataUrl(
  file: File,
  targetWidth = 360,
  targetHeight = 480,
  isEn = false
): Promise<string> {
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
        canvas.width = targetWidth
        canvas.height = targetHeight
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          reject(new Error(isEn ? 'Canvas is unavailable.' : 'Canvas tidak tersedia.'))
          return
        }
        const targetRatio = targetWidth / targetHeight
        const srcRatio = img.width / img.height
        let sx = 0
        let sy = 0
        let sw = img.width
        let sh = img.height

        if (srcRatio > targetRatio) {
          sw = img.height * targetRatio
          sx = (img.width - sw) / 2
        } else {
          sh = img.width / targetRatio
          sy = Math.max(0, (img.height - sh) * 0.25)
        }

        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, targetWidth, targetHeight)
        resolve(canvas.toDataURL('image/jpeg', 0.9))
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

function normalizeProfile(profile: UserProfile): UserProfile {
  return {
    ...profile,
    socialLinks: {
      ...DEFAULT_USER_SOCIAL_LINKS,
      ...(profile.socialLinks ?? {})
    }
  }
}

export function ProfilePage(): React.JSX.Element {
  const { settings, updateProfile } = useAppStore()
  const isEn = settings.language === 'en'
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const logoInputRef = useRef<HTMLInputElement | null>(null)
  const [form, setForm] = useState<UserProfile>(() => normalizeProfile(settings.profile))
  const [saving, setSaving] = useState(false)
  const [savedNotice, setSavedNotice] = useState(false)
  const [photoError, setPhotoError] = useState('')
  const [logoError, setLogoError] = useState('')
  const [show3x4Preview, setShow3x4Preview] = useState(true)

  useEffect(() => {
    setForm(normalizeProfile(settings.profile))
  }, [settings.profile])

  const socialLinks: UserSocialLinks = {
    ...DEFAULT_USER_SOCIAL_LINKS,
    ...(form.socialLinks ?? {})
  }

  const activeSocialItems = SOCIAL_PLATFORMS.map((p) => ({
    ...p,
    raw: socialLinks[p.key],
    href: buildSocialUrl(p.key, socialLinks[p.key])
  })).filter((item) => Boolean(item.href))

  const updateSocialField = (key: SocialPlatformKey, value: string): void => {
    setForm((prev) => ({
      ...prev,
      socialLinks: {
        ...DEFAULT_USER_SOCIAL_LINKS,
        ...(prev.socialLinks ?? {}),
        [key]: value
      }
    }))
  }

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
      const dataUrl = await resizeImageTo3x4DataUrl(file, 360, 480, isEn)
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

  const handleDownload3x4 = (): void => {
    if (!form.avatarDataUrl) return
    const link = document.createElement('a')
    const safeName = (form.fullName || 'pas-foto').toLowerCase().replace(/[^a-z0-9]+/g, '-')
    link.href = form.avatarDataUrl
    link.download = `${safeName}-3x4.jpg`
    link.click()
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
    <>
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: 3D Identity Card Preview */}
        <div className="space-y-4 lg:col-span-4">
          <TiltSurface maxTiltDeg={4} className="rounded-2xl">
            <div className="la-panel rounded-2xl p-5">
              <div className="flex items-center gap-3.5">
                <button
                  type="button"
                  onClick={() =>
                    form.avatarDataUrl
                      ? setShow3x4Preview((prev) => !prev)
                      : fileInputRef.current?.click()
                  }
                  title={
                    form.avatarDataUrl
                      ? isEn
                        ? 'Toggle 3x4 portrait preview'
                        : 'Tampilkan / sembunyikan preview 3x4'
                      : isEn
                        ? 'Upload profile photo'
                        : 'Upload foto profil'
                  }
                  className="group relative aspect-[3/4] w-14 shrink-0 overflow-hidden rounded-xl ring-1 ring-[var(--la-gold)]/60"
                >
                  {form.avatarDataUrl ? (
                    <img
                      src={form.avatarDataUrl}
                      alt={form.fullName || (isEn ? 'Profile Photo' : 'Foto Profil')}
                      className="h-full w-full object-cover object-top"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-[var(--la-ink)] text-sm font-bold tracking-tight text-[var(--la-surface)]">
                      {getInitials(form.fullName)}
                    </div>
                  )}
                  <div className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 transition-opacity group-hover:opacity-100">
                    {form.avatarDataUrl ? (
                      <Eye className="h-4 w-4 text-white" />
                    ) : (
                      <Camera className="h-4 w-4 text-white" />
                    )}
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

              {/* Photo action buttons: Change Photo + Preview 3x4 + Remove */}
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
                  <>
                    <button
                      type="button"
                      onClick={() => setShow3x4Preview((prev) => !prev)}
                      title={
                        show3x4Preview
                          ? isEn
                            ? 'Hide 3x4 preview below'
                            : 'Sembunyikan preview 3x4'
                          : isEn
                            ? 'Show 3x4 preview below'
                            : 'Tampilkan preview 3x4'
                      }
                      className="la-press-3d inline-flex items-center justify-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors"
                      style={
                        show3x4Preview
                          ? {
                              borderColor: 'var(--la-border-gold-strong)',
                              backgroundColor: 'var(--la-accent-soft)',
                              color: 'var(--la-accent)'
                            }
                          : {
                              borderColor: 'var(--la-border)',
                              backgroundColor: 'var(--la-surface-subtle)',
                              color: 'var(--la-ink-secondary)'
                            }
                      }
                    >
                      <Eye className="h-3.5 w-3.5" />
                      <span>3×4</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleRemovePhoto()}
                      title={isEn ? 'Remove photo' : 'Hapus foto'}
                      className="la-press-3d inline-flex items-center justify-center rounded-lg border border-[var(--la-border)] bg-[var(--la-surface-subtle)] p-1.5 text-[var(--la-ink-muted)] hover:border-[var(--la-danger)] hover:text-[var(--la-danger)]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </>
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

              {/* Clickable Social Media Badges (Optional) */}
              {activeSocialItems.length > 0 && (
                <div className="mt-4 border-t border-[var(--la-border)] pt-3.5">
                  <div className="mb-2 text-[10px] font-semibold tracking-wider text-[var(--la-ink-muted)] uppercase">
                    {isEn ? 'Social Media' : 'Media Sosial'}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {activeSocialItems.map((item) => (
                      <a
                        key={item.key}
                        href={item.href}
                        target="_blank"
                        rel="noreferrer"
                        title={`${item.label}: ${item.href}`}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--la-border)] bg-[var(--la-surface-subtle)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--la-ink-secondary)] transition-colors hover:border-[var(--la-border-gold-strong)] hover:bg-[var(--la-accent-soft)] hover:text-[var(--la-accent)]"
                      >
                        <SocialBrandIcon platform={item.key} className="h-3.5 w-3.5" />
                        <span>{item.label}</span>
                        <ExternalLink className="h-2.5 w-2.5 opacity-65" />
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </TiltSurface>

          {/* Inline 3x4 Portrait Preview Card directly below Profile Card */}
          {show3x4Preview && (
            <div className="la-panel rounded-2xl p-5">
              <div className="flex items-center justify-between border-b border-[var(--la-border)] pb-3">
                <div>
                  <h3 className="text-xs font-semibold text-[var(--la-ink)]">
                    {isEn ? '3×4 Portrait Preview' : 'Preview Pas Foto 3×4'}
                  </h3>
                  <p className="font-mono text-[10.5px] text-[var(--la-ink-muted)]">
                    3 × 4 cm (360 × 480 px)
                  </p>
                </div>
                {form.avatarDataUrl && (
                  <button
                    type="button"
                    onClick={handleDownload3x4}
                    className="la-press-3d inline-flex items-center gap-1.5 rounded-lg border border-[var(--la-border-gold)] bg-[var(--la-accent-soft)] px-2.5 py-1 text-[11px] font-semibold text-[var(--la-accent)] hover:border-[var(--la-border-gold-strong)]"
                  >
                    <Download className="h-3 w-3" />
                    <span>{isEn ? 'Download' : 'Unduh'}</span>
                  </button>
                )}
              </div>

              <div className="mt-4 flex flex-col items-center">
                {form.avatarDataUrl ? (
                  <div className="aspect-[3/4] w-[176px] overflow-hidden rounded-xl border-2 border-[var(--la-border-gold-strong)] bg-[var(--la-surface-subtle)] shadow-md">
                    <img
                      src={form.avatarDataUrl}
                      alt={form.fullName || (isEn ? '3x4 Portrait' : 'Pas Foto 3x4')}
                      className="h-full w-full object-cover object-top"
                    />
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex aspect-[3/4] w-[176px] flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-[var(--la-border-strong)] bg-[var(--la-surface-subtle)] text-xs text-[var(--la-ink-muted)] transition-colors hover:border-[var(--la-border-gold-strong)] hover:text-[var(--la-accent)]"
                  >
                    <Camera className="h-5 w-5" />
                    <span>{isEn ? 'Upload 3×4 Photo' : 'Upload Foto 3×4'}</span>
                  </button>
                )}
              </div>
            </div>
          )}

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

          {/* Personal Information */}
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

          {/* Social Media Links (Optional) */}
          <div>
            <div className="mb-3 flex items-center justify-between gap-2 border-b border-[var(--la-border)] pb-2">
              <div className="flex items-center gap-2">
                <Share2 className="h-4 w-4 text-[var(--la-accent)]" />
                <h3 className="text-sm font-semibold text-[var(--la-ink)]">
                  {isEn ? 'Social Media Links' : 'Tautan Media Sosial'}
                </h3>
              </div>
              <span className="rounded-md bg-[var(--la-surface-subtle)] px-2 py-0.5 text-[10px] font-medium text-[var(--la-ink-muted)]">
                {isEn ? 'Optional' : 'Opsional'}
              </span>
            </div>

            <div className="grid gap-3.5 sm:grid-cols-2">
              {SOCIAL_PLATFORMS.map((platform) => {
                const value = socialLinks[platform.key]
                const href = buildSocialUrl(platform.key, value)
                return (
                  <div key={platform.key}>
                    <label className="flex items-center gap-1.5 text-xs font-medium text-[var(--la-ink-secondary)]">
                      <SocialBrandIcon platform={platform.key} className="h-3.5 w-3.5 text-[var(--la-accent)]" />
                      <span>{platform.label}</span>
                    </label>
                    <div className="relative mt-1 flex items-center">
                      <input
                        type="text"
                        value={value}
                        onChange={(e) => updateSocialField(platform.key, e.target.value)}
                        placeholder={isEn ? platform.placeholderEn : platform.placeholderId}
                        className="la-input w-full rounded-lg py-2 pr-9 pl-3 text-xs sm:text-sm"
                      />
                      {href && (
                        <a
                          href={href}
                          target="_blank"
                          rel="noreferrer"
                          title={isEn ? `Open ${platform.label}` : `Buka ${platform.label}`}
                          className="absolute right-2 rounded-md p-1 text-[var(--la-accent)] transition-colors hover:bg-[var(--la-accent-soft)]"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Institution Details */}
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
    </>
  )
}

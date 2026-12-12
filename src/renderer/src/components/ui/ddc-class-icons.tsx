import type { SVGProps } from 'react'

export type DdcIconProps = SVGProps<SVGSVGElement>

const INK = '#1c1d24'

/** 000 — Karya Umum & Komputer (Monitor + Code) */
export function DdcIcon000(props: DdcIconProps): React.JSX.Element {
  return (
    <svg viewBox="0 0 48 48" fill="none" aria-hidden="true" {...props}>
      <rect x="6" y="9" width="36" height="24" rx="4" fill="#dbeafe" stroke={INK} strokeWidth="2.2" />
      <rect x="10" y="13" width="28" height="16" rx="2" fill="#60a5fa" />
      <path d="M18 18.5L14.5 21L18 23.5" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M30 18.5L33.5 21L30 23.5" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M25.5 17.5L22.5 24.5" stroke="#fef08a" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M19 33L17 39H31L29 33" fill="#94a3b8" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M14 39H34" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  )
}

/** 100 — Filsafat & Psikologi (Lightbulb Idea) */
export function DdcIcon100(props: DdcIconProps): React.JSX.Element {
  return (
    <svg viewBox="0 0 48 48" fill="none" aria-hidden="true" {...props}>
      <path
        d="M24 10C17.9 10 13 14.9 13 21C13 24.9 15.1 28.3 18.2 30.2C19.1 30.8 19.6 31.8 19.6 32.9V34H28.4V32.9C28.4 31.8 28.9 30.8 29.8 30.2C32.9 28.3 35 24.9 35 21C35 14.9 30.1 10 24 10Z"
        fill="#fde68a"
        stroke={INK}
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <path d="M20.5 21.5C20.5 19.5 22.1 18 24 18C25.9 18 27.5 19.5 27.5 21.5C27.5 23.2 26 24.4 24 25.5V28" stroke="#b45309" strokeWidth="2.2" strokeLinecap="round" />
      <rect x="19" y="34" width="10" height="4" rx="1.5" fill="#c4b5fd" stroke={INK} strokeWidth="2" />
      <path d="M21 40.5H27" stroke={INK} strokeWidth="2.2" strokeLinecap="round" />
      <path d="M24 4.5V6.8M9.5 11.5L11.2 13.2M38.5 11.5L36.8 13.2M6.5 21H9M39 21H41.5" stroke="#a78bfa" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  )
}

/** 200 — Agama (Open Book + Starlight) */
export function DdcIcon200(props: DdcIconProps): React.JSX.Element {
  return (
    <svg viewBox="0 0 48 48" fill="none" aria-hidden="true" {...props}>
      <path
        d="M24 19C20.5 16.5 14.5 16 9 17.5V35.5C14.5 34 20.5 34.5 24 37C27.5 34.5 33.5 34 39 35.5V17.5C33.5 16 27.5 16.5 24 19Z"
        fill="#a7f3d0"
        stroke={INK}
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <path d="M24 19V37" stroke={INK} strokeWidth="2.2" />
      <path d="M13 22.5H19.5M13 26.5H19.5M28.5 22.5H35M28.5 26.5H35" stroke="#047857" strokeWidth="2" strokeLinecap="round" />
      <path
        d="M24 6.5L25.6 10.4L29.5 12L25.6 13.6L24 17.5L22.4 13.6L18.5 12L22.4 10.4L24 6.5Z"
        fill="#fbbf24"
        stroke={INK}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  )
}

/** 300 — Ilmu Sosial & Hukum (Scales of Justice) */
export function DdcIcon300(props: DdcIconProps): React.JSX.Element {
  return (
    <svg viewBox="0 0 48 48" fill="none" aria-hidden="true" {...props}>
      <path d="M24 10V37" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
      <path d="M15 39H33" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
      <path d="M19 37L21 34H27L29 37H19Z" fill="#f59e0b" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
      <path d="M11 15H37" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="24" cy="11" r="2.8" fill="#fde047" stroke={INK} strokeWidth="2" />
      <path d="M13 15L8.5 25.5H17.5L13 15Z" fill="#fef3c7" stroke={INK} strokeWidth="1.9" strokeLinejoin="round" />
      <path d="M8 25.5C8.5 28.5 10.5 30 13 30C15.5 30 17.5 28.5 18 25.5H8Z" fill="#fbbf24" stroke={INK} strokeWidth="1.9" strokeLinejoin="round" />
      <path d="M35 15L30.5 25.5H39.5L35 15Z" fill="#fef3c7" stroke={INK} strokeWidth="1.9" strokeLinejoin="round" />
      <path d="M30 25.5C30.5 28.5 32.5 30 35 30C37.5 30 39.5 28.5 40 25.5H30Z" fill="#fbbf24" stroke={INK} strokeWidth="1.9" strokeLinejoin="round" />
    </svg>
  )
}

/** 400 — Bahasa (Speech Bubbles) */
export function DdcIcon400(props: DdcIconProps): React.JSX.Element {
  return (
    <svg viewBox="0 0 48 48" fill="none" aria-hidden="true" {...props}>
      <path
        d="M8 12C8 9.8 9.8 8 12 8H28C30.2 8 32 9.8 32 12V23C32 25.2 30.2 27 28 27H17L11 31.5V27H12C9.8 27 8 25.2 8 23V12Z"
        fill="#fbcfe8"
        stroke={INK}
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <path d="M15.5 21.5L19 13.5L22.5 21.5M16.7 19H21.3" stroke="#be185d" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
      <path
        d="M21 21C21 18.8 22.8 17 25 17H36C38.2 17 40 18.8 40 21V31C40 33.2 38.2 35 36 35H35V39.5L29.5 35H25C22.8 35 21 33.2 21 31V21Z"
        fill="#f9a8d4"
        stroke={INK}
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <path d="M26.5 24H34.5M26.5 28.5H32" stroke="#831843" strokeWidth="2.1" strokeLinecap="round" />
    </svg>
  )
}

/** 500 — Sains & Matematika (Lab Flask) */
export function DdcIcon500(props: DdcIconProps): React.JSX.Element {
  return (
    <svg viewBox="0 0 48 48" fill="none" aria-hidden="true" {...props}>
      <path
        d="M19 9H29M20.5 9V18.5L11.5 34.2C10.4 36.2 11.8 38.5 14 38.5H34C36.2 38.5 37.6 36.2 36.5 34.2L27.5 18.5V9"
        fill="#e0f2fe"
        stroke={INK}
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M15.2 28H32.8L35.7 33.8C36.4 35.2 35.4 37 33.8 37H14.2C12.6 37 11.6 35.2 12.3 33.8L15.2 28Z"
        fill="#38bdf8"
      />
      <circle cx="21" cy="32.5" r="2" fill="#ffffff" />
      <circle cx="27" cy="30.5" r="1.4" fill="#ffffff" />
      <circle cx="24.5" cy="23.5" r="1.8" fill="#7dd3fc" stroke={INK} strokeWidth="1.4" />
      <path d="M17.5 9H30.5" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  )
}

/** 600 — Teknologi & Ilmu Terapan (Precision Gear) */
export function DdcIcon600(props: DdcIconProps): React.JSX.Element {
  return (
    <svg viewBox="0 0 48 48" fill="none" aria-hidden="true" {...props}>
      <path
        d="M21 8H27L28.2 12.2C29.4 12.6 30.5 13.1 31.5 13.8L35.4 11.8L39.6 16L37.6 19.9C38.3 20.9 38.8 22 39.2 23.2L43.4 24.4V30.4L39.2 31.6C38.8 32.8 38.3 33.9 37.6 34.9L39.6 38.8L35.4 43L31.5 41C30.5 41.7 29.4 42.2 28.2 42.6L27 46.8H21L19.8 42.6C18.6 42.2 17.5 41.7 16.5 41L12.6 43L8.4 38.8L10.4 34.9C9.7 33.9 9.2 32.8 8.8 31.6L4.6 30.4V24.4L8.8 23.2C9.2 22 9.7 20.9 10.4 19.9L8.4 16L12.6 11.8L16.5 13.8C17.5 13.1 18.6 12.6 19.8 12.2L21 8Z"
        transform="translate(0 -3.4) scale(0.95) translate(1.2 1.2)"
        fill="#fed7aa"
        stroke={INK}
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <circle cx="24" cy="24" r="7.2" fill="#fb923c" stroke={INK} strokeWidth="2.2" />
      <circle cx="24" cy="24" r="3" fill="#fff7ed" stroke={INK} strokeWidth="1.8" />
    </svg>
  )
}

/** 700 — Kesenian & Olahraga (Artist Palette) */
export function DdcIcon700(props: DdcIconProps): React.JSX.Element {
  return (
    <svg viewBox="0 0 48 48" fill="none" aria-hidden="true" {...props}>
      <path
        d="M24 9C15.2 9 8 15.8 8 24.2C8 32.6 15.2 39 24 39C26.8 39 28.5 37.2 28.5 35.1C28.5 34.1 28.1 33.2 27.6 32.5C27.1 31.9 26.8 31.2 26.8 30.4C26.8 28.7 28.2 27.4 29.9 27.4H33.2C37.2 27.4 40 24.5 40 20.8C40 14.1 32.8 9 24 9Z"
        fill="#fecaca"
        stroke={INK}
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <circle cx="16.5" cy="21" r="2.6" fill="#ef4444" stroke={INK} strokeWidth="1.5" />
      <circle cx="22.5" cy="15.8" r="2.6" fill="#f59e0b" stroke={INK} strokeWidth="1.5" />
      <circle cx="30.5" cy="16.8" r="2.6" fill="#3b82f6" stroke={INK} strokeWidth="1.5" />
      <circle cx="17.5" cy="29.5" r="2.6" fill="#10b981" stroke={INK} strokeWidth="1.5" />
      <circle cx="33.5" cy="22.5" r="2.1" fill="#ffffff" stroke={INK} strokeWidth="1.5" />
    </svg>
  )
}

/** 800 — Kesusastraan (Quill Pen & Manuscript) */
export function DdcIcon800(props: DdcIconProps): React.JSX.Element {
  return (
    <svg viewBox="0 0 48 48" fill="none" aria-hidden="true" {...props}>
      <rect x="9" y="10" width="23" height="29" rx="3" fill="#f3e8ff" stroke={INK} strokeWidth="2.2" />
      <path d="M14 17H27M14 22.5H27M14 28H23" stroke="#9333ea" strokeWidth="2" strokeLinecap="round" />
      <path
        d="M39.5 9.5C34.5 10 29.5 14 27 20.5L24.5 29.5L33.5 27C37.5 24 40.5 17 39.5 9.5Z"
        fill="#c084fc"
        stroke={INK}
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <path d="M24.5 29.5L22 33.5" stroke={INK} strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  )
}

/** 900 — Sejarah & Geografi (Globe & Map) */
export function DdcIcon900(props: DdcIconProps): React.JSX.Element {
  return (
    <svg viewBox="0 0 48 48" fill="none" aria-hidden="true" {...props}>
      <circle cx="24" cy="21" r="12.5" fill="#99f6e4" stroke={INK} strokeWidth="2.2" />
      <path
        d="M17.5 14C19.5 15 21 17 20 19.5C19 22 15.5 21.5 15 24.5C14.5 27 17 29.5 19.5 31"
        fill="#34d399"
        stroke={INK}
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M27.5 11.5C29 14 32 15 31.5 18.5C31 21.5 27.5 22 28 25.5C28.4 28 31 28.5 32.5 27"
        fill="#34d399"
        stroke={INK}
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path d="M13 31C16 34.5 20 36.2 24 36.2C30.8 36.2 36.5 31 37.5 24" stroke="#d4af37" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M24 36.2V40.5M17.5 40.5H30.5" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  )
}

/** Generic 2D Illustrated Topic Tag for dynamic catalog subjects */
export function SubjectTag2DIcon({
  subject,
  ...props
}: DdcIconProps & { subject: string }): React.JSX.Element {
  const s = subject.toLowerCase()
  if (/(peta|map|gis|kartografi|geografi|wilayah|ocean|laut|bumi|geologi|tanah|ekologi)/.test(s)) {
    return <DdcIcon900 {...props} />
  }
  if (/(komputer|informasi|digital|software|program|data|internet|ti\b)/.test(s)) {
    return <DdcIcon000 {...props} />
  }
  if (/(hukum|regulasi|kebijakan|negara|politik|sosial|ekonomi|pemerintah|statistik)/.test(s)) {
    return <DdcIcon300 {...props} />
  }
  if (/(sains|matematika|fisika|kimia|biologi|ilmu|fotogrametri|bencana)/.test(s)) {
    return <DdcIcon500 {...props} />
  }
  if (/(teknik|teknologi|manajemen|kesehatan|pertanian|industri|penginderaan)/.test(s)) {
    return <DdcIcon600 {...props} />
  }
  if (/(sastra|fiksi|novel|puisi|cerpen|buku)/.test(s)) {
    return <DdcIcon800 {...props} />
  }
  if (/(agama|islam|kristen|ibadah|tafsir|fiqih)/.test(s)) {
    return <DdcIcon200 {...props} />
  }
  if (/(bahasa|kamus|linguistik|english|indonesia)/.test(s)) {
    return <DdcIcon400 {...props} />
  }
  if (/(seni|musik|olahraga|arsitektur|desain|tata ruang)/.test(s)) {
    return <DdcIcon700 {...props} />
  }
  if (/(filsafat|psikologi|logika|etika)/.test(s)) {
    return <DdcIcon100 {...props} />
  }

  return (
    <svg viewBox="0 0 48 48" fill="none" aria-hidden="true" {...props}>
      <path
        d="M12 10H28L38 20L24 38L10 24V12C10 10.9 10.9 10 12 10Z"
        fill="#fde68a"
        stroke={INK}
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <circle cx="18" cy="18" r="3" fill="#ffffff" stroke={INK} strokeWidth="2" />
      <path d="M20 26L26 20M23.5 29.5L29.5 23.5" stroke="#b45309" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}

export function DdcMainClassIcon({
  prefix,
  ...props
}: DdcIconProps & { prefix: string }): React.JSX.Element {
  switch (prefix) {
    case '0':
      return <DdcIcon000 {...props} />
    case '1':
      return <DdcIcon100 {...props} />
    case '2':
      return <DdcIcon200 {...props} />
    case '3':
      return <DdcIcon300 {...props} />
    case '4':
      return <DdcIcon400 {...props} />
    case '5':
      return <DdcIcon500 {...props} />
    case '6':
      return <DdcIcon600 {...props} />
    case '7':
      return <DdcIcon700 {...props} />
    case '8':
      return <DdcIcon800 {...props} />
    case '9':
    default:
      return <DdcIcon900 {...props} />
  }
}

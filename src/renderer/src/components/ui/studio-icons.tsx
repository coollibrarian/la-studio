import type { SVGProps } from 'react'

export type StudioIconProps = SVGProps<SVGSVGElement>

const baseProps: SVGProps<SVGSVGElement> = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.65,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true
}

/** Studio Hub — Archival index cabinet / workbench grid */
export function IconStudioHub(props: StudioIconProps): React.JSX.Element {
  return (
    <svg {...baseProps} {...props}>
      <rect x="3.5" y="3.5" width="7" height="7" rx="1.5" fill="currentColor" fillOpacity="0.14" />
      <rect x="13.5" y="3.5" width="7" height="7" rx="1.5" />
      <rect x="3.5" y="13.5" width="7" height="7" rx="1.5" />
      <rect x="13.5" y="13.5" width="7" height="7" rx="1.5" fill="currentColor" fillOpacity="0.14" />
    </svg>
  )
}

/** Katalog Cepat — Open book with catalog bookmark (echoes the L in LA Studio logo) */
export function IconCatalogBook(props: StudioIconProps): React.JSX.Element {
  return (
    <svg {...baseProps} {...props}>
      <path
        d="M3.5 6.2C3.5 5.2 4.3 4.5 5.3 4.5H9.5C10.9 4.5 12 5.4 12 6.8V19.5C12 18.4 11 17.8 9.6 17.8H4.8C4.1 17.8 3.5 17.2 3.5 16.5V6.2Z"
        fill="currentColor"
        fillOpacity="0.14"
      />
      <path d="M20.5 6.2C20.5 5.2 19.7 4.5 18.7 4.5H14.5C13.1 4.5 12 5.4 12 6.8V19.5C12 18.4 13 17.8 14.4 17.8H19.2C19.9 17.8 20.5 17.2 20.5 16.5V6.2Z" />
      <path d="M6.5 8.5H9.2" />
      <path d="M6.5 11.5H9.2" />
      <path d="M15 4.5V10.5L16.8 9.2L18.5 10.5V4.5" />
    </svg>
  )
}

/** Label & Barcode — Book spine call-number sticker with barcode bars */
export function IconSpineBarcode(props: StudioIconProps): React.JSX.Element {
  return (
    <svg {...baseProps} {...props}>
      <rect x="3" y="5" width="18" height="14" rx="2" fill="currentColor" fillOpacity="0.1" />
      <path d="M9.5 5V19" />
      <path d="M5.5 9.2H7.2" />
      <path d="M5.5 12H7.2" />
      <path d="M5.5 14.8H7.2" />
      <path d="M12.2 8.5V15.5" />
      <path d="M14.4 8.5V15.5" strokeWidth="2.1" />
      <path d="M16.8 8.5V15.5" />
      <path d="M18.6 8.5V15.5" />
    </svg>
  )
}

/** Daftar Arsip & JRA — Archival tab folder with index lines (echoes the A in LA Studio logo) */
export function IconArchiveFolder(props: StudioIconProps): React.JSX.Element {
  return (
    <svg {...baseProps} {...props}>
      <path
        d="M3.5 7.2C3.5 6.1 4.4 5.2 5.5 5.2H9.3L11.2 7.2H18.5C19.6 7.2 20.5 8.1 20.5 9.2V17.5C20.5 18.6 19.6 19.5 18.5 19.5H5.5C4.4 19.5 3.5 18.6 3.5 17.5V7.2Z"
        fill="currentColor"
        fillOpacity="0.14"
      />
      <path d="M7.5 12.2H16.5" />
      <path d="M7.5 15.4H13.2" />
    </svg>
  )
}

/** Label Boks & Map — Archival banker box with front label plate */
export function IconArchiveBox(props: StudioIconProps): React.JSX.Element {
  return (
    <svg {...baseProps} {...props}>
      <rect x="3" y="4.5" width="18" height="4" rx="1.2" fill="currentColor" fillOpacity="0.18" />
      <path d="M4.5 8.5H19.5V18C19.5 19.1 18.6 20 17.5 20H6.5C5.4 20 4.5 19.1 4.5 18V8.5Z" />
      <rect x="8.2" y="11.8" width="7.6" height="4.4" rx="1" fill="currentColor" fillOpacity="0.14" />
      <path d="M10.2 14H13.8" />
    </svg>
  )
}

/** Batch File Renamer — Layered files with structured rename bar */
export function IconBatchRename(props: StudioIconProps): React.JSX.Element {
  return (
    <svg {...baseProps} {...props}>
      <path d="M8.5 4H16.2L19.5 7.3V16.5C19.5 17.4 18.8 18 18 18H16" />
      <path
        d="M4.5 7.5C4.5 6.7 5.2 6 6 6H12.5L15.5 9V18.5C15.5 19.3 14.8 20 14 20H6C5.2 20 4.5 19.3 4.5 18.5V7.5Z"
        fill="currentColor"
        fillOpacity="0.14"
      />
      <path d="M7.5 12.5H12.5" />
      <path d="M7.5 15.8H10.8" />
      <path d="M12.5 14.2V17.4" />
    </svg>
  )
}

/** Studio Lengkap — Dual book & folder emblem */
export function IconDualStudio(props: StudioIconProps): React.JSX.Element {
  return (
    <svg {...baseProps} {...props}>
      <rect x="3.5" y="5" width="7.5" height="14" rx="1.6" fill="currentColor" fillOpacity="0.14" />
      <path d="M13 6.5H16.2L17.6 8H20.5V17.5C20.5 18.3 19.8 19 19 19H13V6.5Z" />
      <path d="M6 9H8.5" />
      <path d="M6 12H8.5" />
      <path d="M15.2 12.5H18.2" />
    </svg>
  )
}

/** Kelola Modul — Precision modular blocks */
export function IconModules(props: StudioIconProps): React.JSX.Element {
  return (
    <svg {...baseProps} {...props}>
      <rect x="3.5" y="3.5" width="7" height="7" rx="1.5" fill="currentColor" fillOpacity="0.14" />
      <rect x="3.5" y="13.5" width="7" height="7" rx="1.5" />
      <rect x="13.5" y="13.5" width="7" height="7" rx="1.5" />
      <path d="M17 4.2V9.8" />
      <path d="M14.2 7H19.8" />
    </svg>
  )
}

/** Profil — Clean architectural user card icon */
export function IconProfile(props: StudioIconProps): React.JSX.Element {
  return (
    <svg {...baseProps} {...props}>
      <circle cx="12" cy="8.2" r="3.4" fill="currentColor" fillOpacity="0.16" />
      <path d="M5 19.2C5.7 15.9 8.4 14 12 14C15.6 14 18.3 15.9 19 19.2" />
    </svg>
  )
}

/** Pengaturan — Minimal precision sliders (cleaner than bulky generic gear) */
export function IconSettings(props: StudioIconProps): React.JSX.Element {
  return (
    <svg {...baseProps} {...props}>
      <path d="M4 7H9" />
      <path d="M14 7H20" />
      <circle cx="11.5" cy="7" r="2.2" fill="currentColor" fillOpacity="0.16" />
      <path d="M4 17H13" />
      <path d="M18 17H20" />
      <circle cx="15.5" cy="17" r="2.2" fill="currentColor" fillOpacity="0.16" />
    </svg>
  )
}

/** Database Lokal — Stacked archival cylinder */
export function IconLocalVault(props: StudioIconProps): React.JSX.Element {
  return (
    <svg {...baseProps} {...props}>
      <ellipse cx="12" cy="6.2" rx="7.2" ry="2.7" fill="currentColor" fillOpacity="0.18" />
      <path d="M4.8 6.2V17.8C4.8 19.3 8 20.5 12 20.5C16 20.5 19.2 19.3 19.2 17.8V6.2" />
      <path d="M4.8 12C4.8 13.5 8 14.7 12 14.7C16 14.7 19.2 13.5 19.2 12" />
    </svg>
  )
}

/** Auto Call-Number Stamp — Replaces generic AI "Sparkles" icon */
export function IconCallNumberStamp(props: StudioIconProps): React.JSX.Element {
  return (
    <svg {...baseProps} {...props}>
      <rect x="4" y="4" width="16" height="16" rx="2.2" fill="currentColor" fillOpacity="0.12" />
      <path d="M8 8.5H16" />
      <path d="M8.8 12H15.2" />
      <path d="M10.5 15.5H13.5" />
    </svg>
  )
}

/** DDC Classification Guide — Tabbed index book */
export function IconDdcIndex(props: StudioIconProps): React.JSX.Element {
  return (
    <svg {...baseProps} {...props}>
      <rect x="4" y="3.5" width="13.5" height="17" rx="1.8" fill="currentColor" fillOpacity="0.14" />
      <path d="M17.5 6.8H20V10H17.5" />
      <path d="M17.5 12H20V15.2H17.5" />
      <path d="M8 8.5H13.5" />
      <path d="M8 12H13.5" />
      <path d="M8 15.5H11.5" />
    </svg>
  )
}

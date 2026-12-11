import type { SVGProps } from 'react'

export type SidebarIconProps = SVGProps<SVGSVGElement>

const GOLD = '#d4af37'
const CREAM = '#f1dfa6'
const BRONZE = '#c98a4b'
const BRONZE_DEEP = '#9a6230'
const STONE = '#9ca3af'
const INK = '#121215'

/** Semua Modul (2x2 Gold & Stone Grid) */
export function SidebarIconHub(props: SidebarIconProps): React.JSX.Element {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <rect x="3" y="3" width="8" height="8" rx="2" fill={CREAM} />
      <rect x="13" y="3" width="8" height="8" rx="2" fill={STONE} opacity="0.7" />
      <rect x="3" y="13" width="8" height="8" rx="2" fill={STONE} opacity="0.7" />
      <rect x="13" y="13" width="8" height="8" rx="2" fill={GOLD} />
    </svg>
  )
}

/** Quick Catalog (Gold Book + Plus Badge) */
export function SidebarIconCatalog(props: SidebarIconProps): React.JSX.Element {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <rect x="4" y="3" width="13" height="17" rx="2.5" fill={GOLD} />
      <rect x="4" y="3" width="3.5" height="17" rx="1.5" fill="#9c7b24" />
      <rect x="9.5" y="6.5" width="5.5" height="2" rx="1" fill={INK} opacity="0.65" />
      <rect x="9.5" y="10.5" width="4" height="1.8" rx="0.9" fill={INK} opacity="0.5" />
      <circle cx="17.5" cy="17.5" r="4.5" fill={CREAM} stroke={INK} strokeWidth="1.4" />
      <path d="M17.5 15.3V19.7M15.3 17.5H19.7" stroke={INK} strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  )
}

/** Labels & Barcodes (Cream & Gold Barcode Sticker) */
export function SidebarIconLabels(props: SidebarIconProps): React.JSX.Element {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <rect x="2.5" y="5" width="19" height="14" rx="2.5" fill={CREAM} />
      <rect x="2.5" y="5" width="19" height="4.5" rx="2" fill={GOLD} />
      <rect x="5" y="12" width="1.8" height="5" fill={INK} />
      <rect x="8" y="12" width="2.5" height="5" fill={INK} />
      <rect x="11.8" y="12" width="1.5" height="5" fill={INK} />
      <rect x="14.5" y="12" width="2.2" height="5" fill={INK} />
      <rect x="17.8" y="12" width="1.4" height="5" fill={INK} />
    </svg>
  )
}

/** Stock Opname (Gold Clipboard with Checkmarks) */
export function SidebarIconStockOpname(props: SidebarIconProps): React.JSX.Element {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <rect x="4.5" y="4" width="15" height="17.5" rx="2.5" fill={GOLD} />
      <rect x="8.5" y="2" width="7" height="4" rx="1.5" fill={CREAM} stroke={INK} strokeWidth="1" />
      <rect x="7" y="7" width="10" height="12" rx="1.5" fill={CREAM} />
      <path d="M8.8 10.5L10 11.7L12 9.4" stroke={INK} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="13" y="10" width="2.8" height="1.4" rx="0.7" fill={INK} opacity="0.65" />
      <path d="M8.8 14.8L10 16L12 13.7" stroke={INK} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="13" y="14.3" width="2.8" height="1.4" rx="0.7" fill={INK} opacity="0.65" />
    </svg>
  )
}

/** Circulation & Members (Gold CR80 ID Card) */
export function SidebarIconCirculation(props: SidebarIconProps): React.JSX.Element {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <rect x="2.5" y="5" width="19" height="14" rx="2.8" fill={GOLD} />
      <rect x="4.5" y="7.5" width="6.5" height="9" rx="1.5" fill={CREAM} />
      <circle cx="7.75" cy="10.4" r="1.5" fill={INK} />
      <path d="M5.5 15.2C5.9 13.7 6.8 13.1 7.75 13.1C8.7 13.1 9.6 13.7 10 15.2Z" fill={INK} />
      <rect x="12.8" y="8.2" width="6.5" height="2" rx="1" fill={INK} opacity="0.75" />
      <rect x="12.8" y="11.6" width="5" height="1.6" rx="0.8" fill={INK} opacity="0.5" />
      <rect x="12.8" y="14.6" width="6.5" height="1.6" rx="0.8" fill={CREAM} />
    </svg>
  )
}

/** Accreditation Stats (Rising Gold Bars + Ribbon Medal) */
export function SidebarIconStats(props: SidebarIconProps): React.JSX.Element {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <rect x="3" y="13" width="3.6" height="8" rx="1" fill="#9c7b24" />
      <rect x="8.2" y="9" width="3.6" height="12" rx="1" fill={GOLD} />
      <rect x="13.4" y="5" width="3.6" height="16" rx="1" fill={CREAM} />
      <circle cx="17.5" cy="15.5" r="4.2" fill={GOLD} stroke={INK} strokeWidth="1.2" />
      <circle cx="17.5" cy="15.5" r="1.8" fill={CREAM} />
    </svg>
  )
}

/** Archives & JRA (Warm Bronze Folder + Clock) */
export function SidebarIconArchives(props: SidebarIconProps): React.JSX.Element {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <path d="M3 6.5C3 5.4 3.9 4.5 5 4.5H9.5L11.5 6.8H19C20.1 6.8 21 7.7 21 8.8V17.5C21 18.6 20.1 19.5 19 19.5H5C3.9 19.5 3 18.6 3 17.5V6.5Z" fill={BRONZE} />
      <circle cx="17.2" cy="16.5" r="4.8" fill={CREAM} stroke={INK} strokeWidth="1.3" />
      <path d="M17.2 14V16.6L19 17.6" stroke={INK} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/** Box & Folder Labels (Bronze Archive Box + QR Label) */
export function SidebarIconArchiveBox(props: SidebarIconProps): React.JSX.Element {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <rect x="3" y="4.5" width="18" height="4" rx="1.3" fill={CREAM} />
      <path d="M4.2 8.5H19.8V18C19.8 19.1 18.9 20 17.8 20H6.2C5.1 20 4.2 19.1 4.2 18V8.5Z" fill={BRONZE} />
      <rect x="8.5" y="11" width="7" height="2" rx="1" fill={INK} opacity="0.7" />
      <rect x="13.5" y="14.2" width="4.5" height="4.5" rx="0.8" fill={CREAM} />
      <rect x="14.5" y="15.2" width="1.2" height="1.2" fill={INK} />
      <rect x="16.2" y="16.8" width="1.2" height="1.2" fill={INK} />
    </svg>
  )
}

/** Archive Out-Cards (Bronze File with Out Arrow) */
export function SidebarIconArchiveLoans(props: SidebarIconProps): React.JSX.Element {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <path d="M7 4H15.5L19.5 8V19C19.5 20 18.7 20.5 17.8 20.5H7C6.1 20.5 5.5 19.8 5.5 19V5.5C5.5 4.6 6.1 4 7 4Z" fill={BRONZE} />
      <rect x="9" y="8.5" width="7" height="1.8" rx="0.9" fill={CREAM} />
      <path d="M12.5 14H6.5V11.8L2.8 15.2L6.5 18.6V16.4H12.5V14Z" fill={CREAM} stroke={INK} strokeWidth="1.2" strokeLinejoin="round" />
    </svg>
  )
}

/** Depot Rack Map (3-Tier Shelving Rack) */
export function SidebarIconDepot(props: SidebarIconProps): React.JSX.Element {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <rect x="3.5" y="3.5" width="1.8" height="17.5" rx="0.8" fill={BRONZE} />
      <rect x="18.7" y="3.5" width="1.8" height="17.5" rx="0.8" fill={BRONZE} />
      <rect x="3.5" y="9.5" width="17" height="1.6" fill={BRONZE_DEEP} />
      <rect x="3.5" y="15.2" width="17" height="1.6" fill={BRONZE_DEEP} />
      <rect x="6.5" y="5" width="5" height="4.2" rx="0.9" fill={CREAM} />
      <rect x="12.5" y="5" width="5" height="4.2" rx="0.9" fill={GOLD} />
      <rect x="6.5" y="11" width="5" height="4" rx="0.9" fill={GOLD} />
      <rect x="12.5" y="11" width="5" height="4" rx="0.9" fill={CREAM} />
      <rect x="6.5" y="16.8" width="6" height="3.8" rx="0.9" fill={CREAM} />
    </svg>
  )
}

/** Batch File Renamer (Layered Files with Rename Tag) */
export function SidebarIconRenamer(props: SidebarIconProps): React.JSX.Element {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <path d="M8.5 3.5H15.5L19 7V16.5C19 17.3 18.3 18 17.5 18H15.5" fill={STONE} opacity="0.55" />
      <path d="M5 6.5C5 5.7 5.7 5 6.5 5H13L16.5 8.5V19C16.5 19.8 15.8 20.5 15 20.5H6.5C5.7 20.5 5 19.8 5 19V6.5Z" fill={CREAM} />
      <rect x="7.5" y="11.5" width="6.5" height="2" rx="1" fill={INK} opacity="0.75" />
      <rect x="7.5" y="15" width="4.5" height="1.8" rx="0.9" fill={GOLD} />
    </svg>
  )
}

/** Offline PDF Toolkit & OCR */
export function SidebarIconPdf(props: SidebarIconProps): React.JSX.Element {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <path d="M4.5 7V4.5H7M17 4.5H19.5V7M4.5 17V19.5H7M17 19.5H19.5V17" stroke={GOLD} strokeWidth="1.8" strokeLinecap="round" />
      <rect x="6.5" y="6.5" width="11" height="11" rx="2" fill={CREAM} />
      <rect x="8.8" y="9.5" width="6.4" height="1.8" rx="0.9" fill={INK} />
      <rect x="8.8" y="12.8" width="4.4" height="1.6" rx="0.8" fill={BRONZE} />
    </svg>
  )
}

/** Team Sync & Audit Log */
export function SidebarIconSync(props: SidebarIconProps): React.JSX.Element {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <rect x="3.5" y="4.5" width="15" height="5.5" rx="1.6" fill={STONE} opacity="0.8" />
      <rect x="3.5" y="12" width="15" height="5.5" rx="1.6" fill={CREAM} />
      <circle cx="6.5" cy="7.2" r="1" fill={INK} />
      <circle cx="6.5" cy="14.7" r="1" fill={INK} />
      <circle cx="17.5" cy="17.2" r="4.3" fill={GOLD} stroke={INK} strokeWidth="1.2" />
      <path d="M16 17.2A1.6 1.6 0 0 1 18.8 16.2M19 17.2A1.6 1.6 0 0 1 16.2 18.2" stroke={INK} strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  )
}

/** Manage Modules (Footer) */
export function SidebarIconModules(props: SidebarIconProps): React.JSX.Element {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <rect x="3.5" y="3.5" width="7.5" height="7.5" rx="1.8" fill={GOLD} />
      <rect x="3.5" y="13" width="7.5" height="7.5" rx="1.8" fill={STONE} opacity="0.7" />
      <rect x="13" y="13" width="7.5" height="7.5" rx="1.8" fill={STONE} opacity="0.7" />
      <circle cx="16.8" cy="7.2" r="4.2" fill={CREAM} />
      <path d="M16.8 5.2V9.2M14.8 7.2H18.8" stroke={INK} strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  )
}

/** Settings (Footer) */
export function SidebarIconSettings(props: SidebarIconProps): React.JSX.Element {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <path d="M3.5 7.5H20.5" stroke={STONE} strokeWidth="2" strokeLinecap="round" />
      <path d="M3.5 16.5H20.5" stroke={STONE} strokeWidth="2" strokeLinecap="round" />
      <circle cx="9.5" cy="7.5" r="3" fill={GOLD} stroke={INK} strokeWidth="1.2" />
      <circle cx="15.5" cy="16.5" r="3" fill={CREAM} stroke={INK} strokeWidth="1.2" />
    </svg>
  )
}

/** Guide (Footer) */
export function SidebarIconGuide(props: SidebarIconProps): React.JSX.Element {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <rect x="3.5" y="4.5" width="8.2" height="15" rx="1.8" fill={GOLD} />
      <rect x="12.3" y="4.5" width="8.2" height="15" rx="1.8" fill={CREAM} />
      <rect x="5.5" y="8" width="4.2" height="1.6" rx="0.8" fill={INK} opacity="0.65" />
      <rect x="5.5" y="11.2" width="4.2" height="1.6" rx="0.8" fill={INK} opacity="0.65" />
      <path d="M15 4.5V10.5L16.5 9.2L18 10.5V4.5Z" fill={BRONZE_DEEP} />
    </svg>
  )
}

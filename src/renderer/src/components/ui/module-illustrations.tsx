import type { RouteId } from '../../../../shared/types'

interface ModuleIllustrationProps {
  route: RouteId
  className?: string
}

/**
 * Bespoke flat 2D metallic-gold vector illustrations for the 12 LA Studio v2.1.0 Hub cards.
 * Uses CSS variables & warm gold/champagne tones so they stay crisp in both Dark & Light mode.
 */
export function ModuleIllustration({
  route,
  className = 'h-[74px] w-[156px]'
}: ModuleIllustrationProps): React.JSX.Element {
  const gold = 'var(--la-accent)'
  const goldDeep = '#9c7b24'
  const cream = '#f1dfa6'
  const inkCut = '#141417'

  switch (route) {
    /* 1. Quick Catalog & SLiMS Export: Book -> Disk S9 */
    case 'library-catalog':
      return (
        <svg viewBox="0 0 180 88" fill="none" className={className} aria-hidden="true">
          {/* Book */}
          <rect x="26" y="14" width="44" height="58" rx="4" fill={gold} />
          <rect x="26" y="14" width="9" height="58" rx="2" fill={goldDeep} />
          <path d="M35 66H68V70H35Z" fill={cream} />
          <rect x="41" y="25" width="22" height="3.5" rx="1.5" fill={inkCut} opacity="0.55" />
          <rect x="41" y="32" width="16" height="3" rx="1.5" fill={inkCut} opacity="0.4" />
          {/* Arrow */}
          <path d="M62 42H84V35L97 46L84 57V50H62V42Z" fill={cream} stroke={inkCut} strokeWidth="2.2" strokeLinejoin="round" />
          {/* Floppy / SLiMS 9 Disk */}
          <path d="M104 14H152L162 24V72C162 74.2 160.2 76 158 76H104C101.8 76 100 74.2 100 72V18C100 15.8 101.8 14 104 14Z" fill={gold} />
          <rect x="114" y="14" width="32" height="22" rx="2" fill={cream} />
          <rect x="135" y="18" width="6" height="14" rx="1" fill={inkCut} />
          <rect x="112" y="44" width="38" height="26" rx="3" fill={cream} />
          <text x="131" y="63" textAnchor="middle" fill={inkCut} fontSize="17" fontWeight="800" fontFamily="monospace">
            S9
          </text>
        </svg>
      )

    /* 2. Call Number Generator & Labels: Book Spine 800 -> Barcode + QR Sticker */
    case 'library-labels':
      return (
        <svg viewBox="0 0 180 88" fill="none" className={className} aria-hidden="true">
          {/* Book Spine */}
          <rect x="24" y="12" width="28" height="64" rx="4" fill={gold} />
          <rect x="24" y="21" width="28" height="4" fill={cream} opacity="0.7" />
          <rect x="24" y="62" width="28" height="4" fill={cream} opacity="0.7" />
          <rect x="27" y="34" width="22" height="16" rx="2" fill={cream} />
          <text x="38" y="46" textAnchor="middle" fill={inkCut} fontSize="10" fontWeight="800" fontFamily="monospace">
            800
          </text>
          {/* Arrow */}
          <path d="M56 42H68V37L77 45L68 53V48H56V42Z" fill={cream} />
          {/* Label Sheet */}
          <rect x="82" y="14" width="76" height="60" rx="5" fill={cream} stroke={gold} strokeWidth="2.5" />
          {/* Barcode bars */}
          <g fill={inkCut}>
            <rect x="92" y="22" width="3" height="22" />
            <rect x="98" y="22" width="5" height="22" />
            <rect x="106" y="22" width="2" height="22" />
            <rect x="111" y="22" width="4" height="22" />
            <rect x="118" y="22" width="2" height="22" />
            <rect x="123" y="22" width="5" height="22" />
            <rect x="131" y="22" width="2" height="22" />
            <rect x="136" y="22" width="4" height="22" />
            <rect x="143" y="22" width="3" height="22" />
          </g>
          {/* Mini QR + Call number lines */}
          <rect x="92" y="51" width="24" height="4" rx="1.5" fill={goldDeep} />
          <rect x="92" y="59" width="18" height="3.5" rx="1.5" fill={goldDeep} opacity="0.65" />
          <rect x="128" y="49" width="19" height="19" rx="2" fill={inkCut} />
          <rect x="131" y="52" width="5" height="5" fill={cream} />
          <rect x="139" y="52" width="5" height="5" fill={cream} />
          <rect x="131" y="60" width="5" height="5" fill={cream} />
          <rect x="140" y="61" width="4" height="4" fill={cream} />
        </svg>
      )

    /* 3. Stock Opname (Inventory): Barcode Scanner Gun + Clipboard Checklist */
    case 'library-stock-opname':
      return (
        <svg viewBox="0 0 180 88" fill="none" className={className} aria-hidden="true">
          {/* Scanner Gun */}
          <path d="M36 28L72 24C75 24 77 26 77 29V39C77 42 75 44 72 44H57L62 67C62.5 70 60.5 72 58 72H49C46.5 72 45 70 44.5 67L39 43L33 41C31 40 30 38 30 36V33C30 30 33 28.5 36 28Z" fill={gold} />
          <rect x="75" y="28" width="5" height="12" rx="1.5" fill={cream} />
          <path d="M84 31L94 28M84 34H95M84 37L94 40" stroke={cream} strokeWidth="2" strokeLinecap="round" />
          {/* Clipboard */}
          <rect x="102" y="16" width="52" height="60" rx="5" fill={gold} />
          <rect x="116" y="10" width="24" height="10" rx="3" fill={cream} stroke={inkCut} strokeWidth="1.5" />
          <rect x="108" y="24" width="40" height="46" rx="2.5" fill={cream} />
          {[31, 44, 57].map((y) => (
            <g key={y}>
              <rect x="113" y={y} width="8" height="8" rx="1.5" fill={inkCut} />
              <path d={`M${115} ${y + 4}L${116.8} ${y + 6}L${119.5} ${y + 2}`} stroke={cream} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
              <rect x="125" y={y + 2} width="18" height="3.5" rx="1.5" fill={inkCut} opacity="0.6" />
            </g>
          ))}
        </svg>
      )

    /* 4. Light Circulation & Member Cards: Overlapping CR80 Member ID Cards */
    case 'library-circulation':
      return (
        <svg viewBox="0 0 180 88" fill="none" className={className} aria-hidden="true">
          {/* Back Card */}
          <rect x="66" y="24" width="90" height="52" rx="6" fill={goldDeep} stroke={gold} strokeWidth="1.8" />
          <rect x="74" y="34" width="74" height="6" rx="2" fill={cream} opacity="0.45" />
          <rect x="74" y="46" width="52" height="4" rx="1.5" fill={cream} opacity="0.3" />
          {/* Front CR80 Card */}
          <rect x="26" y="18" width="94" height="56" rx="6" fill={cream} stroke={gold} strokeWidth="2.5" />
          <rect x="64" y="11" width="18" height="10" rx="3" fill={gold} />
          <circle cx="73" cy="16" r="2" fill={inkCut} />
          {/* Photo Box */}
          <rect x="34" y="28" width="28" height="34" rx="4" fill={gold} />
          <circle cx="48" cy="39" r="6" fill={inkCut} />
          <path d="M38 58C39.5 51.5 43 49 48 49C53 49 56.5 51.5 58 58Z" fill={inkCut} />
          {/* Text lines & Barcode */}
          <rect x="69" y="30" width="42" height="5" rx="2" fill={inkCut} opacity="0.8" />
          <rect x="69" y="39" width="32" height="3.5" rx="1.5" fill={goldDeep} />
          <g fill={inkCut}>
            <rect x="69" y="49" width="2.5" height="13" />
            <rect x="74" y="49" width="4" height="13" />
            <rect x="81" y="49" width="2" height="13" />
            <rect x="86" y="49" width="3.5" height="13" />
            <rect x="92" y="49" width="2" height="13" />
            <rect x="97" y="49" width="4" height="13" />
            <rect x="104" y="49" width="2.5" height="13" />
          </g>
        </svg>
      )

    /* 5. Collection Stats & DDC Accreditation: Rising Bar Chart + Ribbon Star */
    case 'library-stats':
      return (
        <svg viewBox="0 0 180 88" fill="none" className={className} aria-hidden="true">
          {/* Rising DDC Bars */}
          {[
            { x: 24, h: 18 },
            { x: 36, h: 26 },
            { x: 48, h: 38 },
            { x: 60, h: 30 },
            { x: 72, h: 46 },
            { x: 84, h: 36 },
            { x: 96, h: 52 },
            { x: 108, h: 58 }
          ].map((b, i) => (
            <rect
              key={b.x}
              x={b.x}
              y={74 - b.h}
              width="8.5"
              height={b.h}
              rx="2"
              fill={i % 2 === 0 ? gold : cream}
              opacity={i % 2 === 0 ? 0.95 : 0.85}
            />
          ))}
          <rect x="20" y="74" width="102" height="2.5" rx="1" fill={goldDeep} />
          {/* Accreditation Medal Ribbon */}
          <path d="M126 52L118 76L128 71L134 78L138 56Z" fill={goldDeep} />
          <path d="M144 52L152 76L142 71L136 78L132 56Z" fill={gold} />
          <circle cx="135" cy="40" r="19" fill={cream} stroke={gold} strokeWidth="3" />
          <circle cx="135" cy="40" r="13.5" fill={inkCut} />
          <path d="M135 30L137.8 36.2L144.5 36.9L139.5 41.4L141 48L135 44.5L129 48L130.5 41.4L125.5 36.9L132.2 36.2Z" fill={cream} />
        </svg>
      )

    /* 6. Archive Register & JRA Calculator: JRA Folder + Retention Clock */
    case 'archives-list':
      return (
        <svg viewBox="0 0 180 88" fill="none" className={className} aria-hidden="true">
          {/* Folder */}
          <path d="M46 18C46 15.8 47.8 14 50 14H80L88 22H128C130.2 22 132 23.8 132 26V70C132 72.2 130.2 74 128 74H50C47.8 74 46 72.2 46 70V18Z" fill={gold} />
          <rect x="54" y="26" width="70" height="40" rx="3" fill={cream} opacity="0.92" />
          <text x="84" y="51" textAnchor="middle" fill={inkCut} fontSize="18" fontWeight="800" fontFamily="monospace">
            JRA
          </text>
          {/* Clock Badge */}
          <circle cx="128" cy="58" r="18" fill={cream} stroke={inkCut} strokeWidth="3" />
          <circle cx="128" cy="58" r="14" stroke={goldDeep} strokeWidth="2" />
          <path d="M128 49V58L134.5 62" stroke={inkCut} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )

    /* 7. Box & Folder Label Printer: Archive Box -> Box with QR Label */
    case 'archives-labels':
      return (
        <svg viewBox="0 0 180 88" fill="none" className={className} aria-hidden="true">
          {/* Left Box */}
          <path d="M24 30L34 18H74L84 30V72H24V30Z" fill={gold} />
          <path d="M24 30H84" stroke={inkCut} strokeWidth="2" />
          <rect x="48" y="18" width="12" height="12" fill={cream} />
          <rect x="33" y="42" width="42" height="18" rx="2.5" fill={cream} />
          <rect x="38" y="47" width="22" height="3" rx="1" fill={inkCut} opacity="0.65" />
          <rect x="38" y="53" width="14" height="2.5" rx="1" fill={goldDeep} />
          {/* Arrow */}
          <path d="M90 44H101V39L110 47L101 55V50H90V44Z" fill={cream} />
          {/* Right Box with QR */}
          <rect x="116" y="24" width="44" height="48" rx="4" fill={gold} />
          <rect x="114" y="18" width="48" height="11" rx="2.5" fill={cream} stroke={goldDeep} strokeWidth="1.5" />
          <rect x="131" y="35" width="14" height="4" rx="2" fill={inkCut} />
          <rect x="139" y="50" width="16" height="16" rx="2" fill={cream} />
          <rect x="142" y="53" width="4" height="4" fill={inkCut} />
          <rect x="148" y="53" width="4" height="4" fill={inkCut} />
          <rect x="142" y="59" width="4" height="4" fill={inkCut} />
          <rect x="149" y="60" width="3" height="3" fill={inkCut} />
        </svg>
      )

    /* 8. Physical Archive Loans (Out-Card): Folder with Arrow + OUT Card */
    case 'archives-loans':
      return (
        <svg viewBox="0 0 180 88" fill="none" className={className} aria-hidden="true">
          {/* Open Folder */}
          <path d="M58 22H92L100 30H148C150.2 30 152 31.8 152 34V70C152 72.2 150.2 74 148 74H58C55.8 74 54 72.2 54 70V26C54 23.8 55.8 22 58 22Z" fill={gold} />
          <rect x="64" y="34" width="78" height="34" rx="3" fill={cream} opacity="0.22" />
          {/* OUT Tag */}
          <rect x="108" y="44" width="48" height="24" rx="4" fill={cream} stroke={inkCut} strokeWidth="2.2" />
          <text x="132" y="61" textAnchor="middle" fill={inkCut} fontSize="14" fontWeight="800" fontFamily="monospace">
            OUT
          </text>
          {/* Curved Arrow */}
          <path d="M28 66C28 45 45 36 68 36V28L86 41L68 54V46C51 46 39 52 34 66H28Z" fill={cream} stroke={inkCut} strokeWidth="2" strokeLinejoin="round" />
        </svg>
      )

    /* 9. Depot Rack & Box Capacity Map: 3-Tier Shelf + Check Status */
    case 'archives-depot':
      return (
        <svg viewBox="0 0 180 88" fill="none" className={className} aria-hidden="true">
          {/* Shelving Frame */}
          <rect x="26" y="14" width="4" height="62" rx="1.5" fill={gold} />
          <rect x="104" y="14" width="4" height="62" rx="1.5" fill={gold} />
          {[32, 52, 72].map((y) => (
            <rect key={y} x="26" y={y} width="82" height="3.5" rx="1" fill={gold} />
          ))}
          {/* Boxes on shelves */}
          {[
            { x: 34, y: 17 },
            { x: 54, y: 17 },
            { x: 74, y: 17 },
            { x: 34, y: 37 },
            { x: 54, y: 37 },
            { x: 82, y: 37 },
            { x: 34, y: 57 },
            { x: 64, y: 57 }
          ].map((b, idx) => (
            <g key={idx}>
              <rect x={b.x} y={b.y} width="16" height="14" rx="2" fill={idx % 2 === 0 ? cream : gold} />
              <rect x={b.x + 4} y={b.y + 4} width="8" height="2.5" rx="1" fill={inkCut} opacity="0.6" />
            </g>
          ))}
          {/* Status Checkmarks */}
          {[24, 44, 64].map((y) => (
            <g key={y}>
              <path d={`M114 ${y}H132`} stroke={goldDeep} strokeWidth="2" strokeDasharray="3 3" />
              <circle cx="144" cy={y} r="7.5" fill={gold} />
              <path d={`M140.5 ${y}L143 ${y + 2.5}L147.8 ${y - 2.5}`} stroke={inkCut} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </g>
          ))}
        </svg>
      )

    /* 10. Batch File Renamer: Folder + Doc A -> Doc B */
    case 'renamer':
      return (
        <svg viewBox="0 0 180 88" fill="none" className={className} aria-hidden="true">
          {/* Folder */}
          <path d="M24 24C24 21.8 25.8 20 28 20H48L54 26H76C78.2 26 80 27.8 80 30V64C80 66.2 78.2 68 76 68H28C25.8 68 24 66.2 24 64V24Z" fill={gold} />
          {/* Doc A */}
          <path d="M62 16H86L96 26V58H62V16Z" fill={cream} stroke={inkCut} strokeWidth="2" strokeLinejoin="round" />
          <text x="79" y="45" textAnchor="middle" fill={inkCut} fontSize="16" fontWeight="800" fontFamily="monospace">
            A
          </text>
          {/* Arrow */}
          <path d="M100 38H113V33L122 41L113 49V44H100V38Z" fill={gold} />
          {/* Doc B */}
          <path d="M126 18H150L160 28V60H126V18Z" fill={gold} stroke={cream} strokeWidth="2" strokeLinejoin="round" />
          <text x="143" y="47" textAnchor="middle" fill={inkCut} fontSize="16" fontWeight="800" fontFamily="monospace">
            B
          </text>
        </svg>
      )

    /* 11. Offline PDF Toolkit & OCR: OCR Scan Frame + Vertical Tool Strip */
    case 'pdf-toolkit':
      return (
        <svg viewBox="0 0 180 88" fill="none" className={className} aria-hidden="true">
          {/* Scan Brackets */}
          <path d="M48 24V16H56M116 16H124V24M48 64V72H56M116 72H124V64" stroke={gold} strokeWidth="2.5" strokeLinecap="round" />
          {/* OCR Document */}
          <rect x="56" y="20" width="60" height="48" rx="4" fill={cream} />
          <text x="86" y="50" textAnchor="middle" fill={inkCut} fontSize="18" fontWeight="800" fontFamily="monospace">
            OCR
          </text>
          <rect x="64" y="57" width="44" height="3" rx="1.5" fill={goldDeep} />
          {/* Right Mini PDF Tool Icons */}
          {[18, 34, 50, 66].map((y, idx) => (
            <g key={y}>
              <rect x="134" y={y} width="14" height="12" rx="2.5" fill={idx % 2 === 0 ? gold : cream} />
              <rect x="138" y={y + 4.5} width="6" height="3" rx="1" fill={inkCut} />
            </g>
          ))}
        </svg>
      )

    /* 12. Team Sync & Audit Log: Multi-Device Sync -> Timeline List */
    case 'team-sync':
    default:
      return (
        <svg viewBox="0 0 180 88" fill="none" className={className} aria-hidden="true">
          {/* Sync Hub Cloud/Server */}
          <path d="M46 38C40 38 36 34 36 29C36 24.5 39.5 21 44 20.5C46 15.5 51 12 57 12C64 12 70 17 71 23.5C75.5 24.2 79 28 79 32.5C79 35.8 76.2 38 72.5 38H46Z" fill={cream} />
          <rect x="48" y="23" width="18" height="10" rx="2" fill={goldDeep} />
          {/* Connector lines to 3 devices */}
          <path d="M57 38V50M34 50H80M34 50V57M57 50V57M80 50V57" stroke={gold} strokeWidth="2" />
          <rect x="24" y="57" width="20" height="13" rx="2" fill={gold} />
          <rect x="47" y="57" width="20" height="13" rx="2" fill={cream} />
          <rect x="70" y="57" width="20" height="13" rx="2" fill={gold} />
          {/* Arrow to Audit Timeline */}
          <path d="M90 36H103V31L111 39L103 47V42H90V36Z" fill={gold} />
          {/* Audit Log Timeline */}
          <path d="M120 20V68" stroke={goldDeep} strokeWidth="2" />
          {[22, 36, 50, 64].map((y, idx) => (
            <g key={y}>
              <circle cx="120" cy={y} r="3.5" fill={idx % 2 === 0 ? cream : gold} />
              <rect x="129" y={y - 2.5} width={idx % 2 === 0 ? 30 : 22} height="5" rx="2" fill={idx % 2 === 0 ? gold : cream} opacity="0.85" />
            </g>
          ))}
        </svg>
      )
  }
}

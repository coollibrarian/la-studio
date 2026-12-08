import { buildCode39SvgString, sanitizeCode39Value } from '../../utils/barcode-svg'
import { parseCallNumberLines } from '../../utils/ddc-helper'

export type LabelLayoutMode = 'combined' | 'spine' | 'barcode'

export type LabelPaperPreset =
  | 'a4-grid'
  | 'tj-103'
  | 'tj-121'
  | 'thermal-50x30'
  | 'thermal-80x40'

export interface PrintableBookLabel {
  id: string
  title: string
  callNumber: string
  barcode: string
  copies: number
}

export interface DdcColorMeta {
  bg: string
  text: string
  classLabel: string
}

const DDC_COLOR_MAP: Record<string, DdcColorMeta> = {
  '0': { bg: '#334155', text: '#ffffff', classLabel: '000 Umum' },
  '1': { bg: '#7c3aed', text: '#ffffff', classLabel: '100 Filsafat' },
  '2': { bg: '#059669', text: '#ffffff', classLabel: '200 Agama' },
  '3': { bg: '#2563eb', text: '#ffffff', classLabel: '300 Sosial' },
  '4': { bg: '#0891b2', text: '#ffffff', classLabel: '400 Bahasa' },
  '5': { bg: '#16a34a', text: '#ffffff', classLabel: '500 Sains' },
  '6': { bg: '#ea580c', text: '#ffffff', classLabel: '600 Teknologi' },
  '7': { bg: '#db2777', text: '#ffffff', classLabel: '700 Seni' },
  '8': { bg: '#ca8a04', text: '#ffffff', classLabel: '800 Sastra' },
  '9': { bg: '#991b1b', text: '#ffffff', classLabel: '900 Sejarah' }
}

export function getDdcColorMeta(callNumber: string): DdcColorMeta {
  const match = callNumber.match(/\b([0-9])\d{1,2}/)
  if (match && DDC_COLOR_MAP[match[1]]) {
    return DDC_COLOR_MAP[match[1]]
  }
  const upper = callNumber.trim().toUpperCase()
  if (upper.startsWith('F ') || upper === 'F') return DDC_COLOR_MAP['8']
  if (upper.startsWith('R ') || upper === 'R') return DDC_COLOR_MAP['0']
  return { bg: '#0f172a', text: '#ffffff', classLabel: 'Standar' }
}

export const LABEL_PAPER_PRESETS: Array<{
  id: LabelPaperPreset
  label: string
  detail: string
  isThermal: boolean
}> = [
  { id: 'a4-grid', label: 'A4 Grid Standar', detail: 'Kertas HVS / Stiker A4 biasa', isThermal: false },
  { id: 'tj-103', label: 'Tom & Jerry 103', detail: '32 × 64 mm (3 kolom A4)', isThermal: false },
  { id: 'tj-121', label: 'Tom & Jerry 121', detail: '38 × 75 mm (2 kolom A4)', isThermal: false },
  { id: 'thermal-50x30', label: 'Thermal 50 × 30 mm', detail: '1 label per halaman roll', isThermal: true },
  { id: 'thermal-80x40', label: 'Thermal 80 × 40 mm', detail: '1 label per halaman roll', isThermal: true }
]

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

export function buildBookLabelsPrintHtml(
  items: PrintableBookLabel[],
  options: {
    mode: LabelLayoutMode
    paperPreset?: LabelPaperPreset
    useDdcColorCode?: boolean
    institutionName: string
    showInstitutionHeader: boolean
  }
): string {
  const paperPreset: LabelPaperPreset = options.paperPreset ?? 'a4-grid'
  const useDdcColor = Boolean(options.useDdcColorCode)
  const isThermal = paperPreset === 'thermal-50x30' || paperPreset === 'thermal-80x40'

  const expanded: PrintableBookLabel[] = []
  for (const item of items) {
    const count = Math.max(1, Math.min(50, Math.floor(item.copies || 1)))
    for (let i = 0; i < count; i += 1) {
      expanded.push(item)
    }
  }

  const headerText = options.institutionName.trim() || 'PERPUSTAKAAN'

  const cardsHtml = expanded
    .map((item) => {
      const lines = parseCallNumberLines(item.callNumber)
      const safeBarcode = sanitizeCode39Value(item.barcode || 'B00001')
      const barcodeHeight = paperPreset === 'thermal-50x30' ? 24 : 34
      const barcodeSvg = buildCode39SvgString(safeBarcode, {
        height: barcodeHeight,
        narrowWidth: paperPreset === 'thermal-50x30' ? 1.1 : 1.35
      })
      const shortTitle = item.title.length > 34 ? `${item.title.slice(0, 34)}…` : item.title
      const ddcColor = getDdcColorMeta(item.callNumber)
      const headerBgStyle = useDdcColor
        ? `background:${ddcColor.bg};color:${ddcColor.text};`
        : 'background:#0f172a;color:#ffffff;'
      const colorStripHtml = useDdcColor
        ? `<div class="ddc-strip" style="background:${ddcColor.bg};"></div>`
        : ''

      if (options.mode === 'spine') {
        return `
          <div class="label-card spine-only">
            ${
              options.showInstitutionHeader
                ? `<div class="header" style="${headerBgStyle}">${escapeHtml(headerText)}</div>`
                : colorStripHtml
            }
            <div class="call-lines">
              ${lines.map((line) => `<div class="call-line">${escapeHtml(line)}</div>`).join('')}
            </div>
          </div>
        `
      }

      if (options.mode === 'barcode') {
        return `
          <div class="label-card barcode-only">
            ${
              options.showInstitutionHeader
                ? `<div class="header" style="${headerBgStyle}">${escapeHtml(headerText)}</div>`
                : colorStripHtml
            }
            <div class="book-title">${escapeHtml(shortTitle)}</div>
            <div class="barcode-wrap">${barcodeSvg}</div>
            <div class="barcode-text">${escapeHtml(safeBarcode)}</div>
          </div>
        `
      }

      return `
        <div class="label-card combined">
          <div class="combined-left">
            ${
              options.showInstitutionHeader
                ? `<div class="mini-header" style="${useDdcColor ? headerBgStyle : ''}">${escapeHtml(headerText)}</div>`
                : colorStripHtml
            }
            <div class="call-lines">
              ${lines.map((line) => `<div class="call-line">${escapeHtml(line)}</div>`).join('')}
            </div>
          </div>
          <div class="combined-right">
            <div class="book-title">${escapeHtml(shortTitle)}</div>
            <div class="barcode-wrap">${barcodeSvg}</div>
            <div class="barcode-text">${escapeHtml(safeBarcode)}</div>
          </div>
        </div>
      `
    })
    .join('')

  const gridColumns =
    paperPreset === 'tj-103'
      ? 3
      : paperPreset === 'tj-121'
        ? 2
        : options.mode === 'spine'
          ? 4
          : options.mode === 'barcode'
            ? 3
            : 2

  const pageCss =
    paperPreset === 'thermal-50x30'
      ? `@page { size: 50mm 30mm; margin: 1.5mm; }`
      : paperPreset === 'thermal-80x40'
        ? `@page { size: 80mm 40mm; margin: 2mm; }`
        : `@page { size: A4 portrait; margin: 8mm; }`

  const cardSizeCss =
    paperPreset === 'tj-103'
      ? `width: 64mm; height: 32mm;`
      : paperPreset === 'tj-121'
        ? `width: 75mm; height: 38mm;`
        : paperPreset === 'thermal-50x30'
          ? `width: 47mm; height: 27mm; border: none; page-break-after: always;`
          : paperPreset === 'thermal-80x40'
            ? `width: 76mm; height: 36mm; border: none; page-break-after: always;`
            : ''

  return `<!doctype html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <title>Label Buku — LA Studio</title>
  <style>
    ${pageCss}
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: ${isThermal ? '0' : '8px'};
      font-family: 'Segoe UI', Arial, sans-serif;
      color: #0f172a;
      background: #ffffff;
    }
    .grid {
      ${
        isThermal
          ? 'display: block;'
          : `display: grid; grid-template-columns: repeat(${gridColumns}, ${
              paperPreset === 'tj-103' ? '64mm' : paperPreset === 'tj-121' ? '75mm' : '1fr'
            }); gap: ${paperPreset.startsWith('tj-') ? '4mm' : '10px'}; justify-content: center;`
      }
    }
    .label-card {
      border: 1px dashed #64748b;
      border-radius: 4px;
      background: #ffffff;
      break-inside: avoid;
      page-break-inside: avoid;
      overflow: hidden;
      ${cardSizeCss}
    }
    .label-card:last-child {
      page-break-after: auto;
    }
    .ddc-strip {
      height: 6px;
      width: 100%;
      flex-shrink: 0;
    }
    .header {
      background: #0f172a;
      color: #ffffff;
      font-size: ${paperPreset === 'thermal-50x30' ? '7px' : '8.5px'};
      font-weight: 700;
      letter-spacing: 0.4px;
      text-transform: uppercase;
      text-align: center;
      padding: 3px 5px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .mini-header {
      border-bottom: 1px solid #cbd5e1;
      font-size: ${paperPreset === 'thermal-50x30' ? '6.5px' : '7.5px'};
      font-weight: 700;
      text-transform: uppercase;
      text-align: center;
      padding: 3px 4px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      width: 100%;
    }
    .spine-only {
      min-height: ${isThermal ? 'auto' : '108px'};
      display: flex;
      flex-direction: column;
    }
    .spine-only .call-lines {
      flex: 1;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 6px;
      gap: 2px;
    }
    .call-line {
      font-size: ${paperPreset === 'thermal-50x30' ? '10px' : '13px'};
      font-weight: 700;
      line-height: 1.2;
      font-family: 'Consolas', 'Courier New', monospace;
    }
    .barcode-only {
      padding-bottom: 4px;
      text-align: center;
      display: flex;
      flex-direction: column;
      justify-content: center;
    }
    .book-title {
      font-size: ${paperPreset === 'thermal-50x30' ? '7px' : '8.5px'};
      font-weight: 600;
      color: #334155;
      padding: 3px 6px 1px;
      text-align: center;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .barcode-wrap {
      padding: 2px 6px 0;
    }
    .barcode-text {
      font-size: ${paperPreset === 'thermal-50x30' ? '8px' : '9.5px'};
      font-weight: 700;
      letter-spacing: 1.2px;
      font-family: 'Consolas', 'Courier New', monospace;
      text-align: center;
      margin-top: 1px;
    }
    .combined {
      display: flex;
      min-height: ${isThermal ? 'auto' : '100px'};
    }
    .combined-left {
      width: 35%;
      border-right: 1px solid #cbd5e1;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
    }
    .combined-left .call-lines {
      flex: 1;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 4px;
      gap: 1px;
    }
    .combined-right {
      width: 65%;
      display: flex;
      flex-direction: column;
      justify-content: center;
      padding: 3px 5px 4px;
    }
  </style>
</head>
<body>
  <div class="grid">
    ${cardsHtml}
  </div>
</body>
</html>`
}

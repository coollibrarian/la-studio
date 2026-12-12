import type { AppLanguage } from '../../../../shared/types'
import { buildCode39SvgString, sanitizeCode39Value } from '../../utils/barcode-svg'
import { parseCallNumberLines } from '../../utils/ddc-helper'
import { pickLang } from '../../utils/i18n'
import { buildQrCodeSvgString } from '../../utils/qr-svg'

export type LabelLayoutMode = 'combined' | 'spine' | 'barcode' | 'map-qr'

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
  sheetNumber?: string
  scale?: string
  region?: string
  storageLocation?: string
}

export interface DdcColorMeta {
  bg: string
  text: string
  classLabel: string
}

const DDC_COLOR_MAP: Record<string, { bg: string; text: string; idLabel: string; enLabel: string }> = {
  '0': { bg: '#334155', text: '#ffffff', idLabel: '000 Umum', enLabel: '000 General' },
  '1': { bg: '#7c3aed', text: '#ffffff', idLabel: '100 Filsafat', enLabel: '100 Philosophy' },
  '2': { bg: '#059669', text: '#ffffff', idLabel: '200 Agama', enLabel: '200 Religion' },
  '3': { bg: '#2563eb', text: '#ffffff', idLabel: '300 Sosial', enLabel: '300 Social Sciences' },
  '4': { bg: '#0891b2', text: '#ffffff', idLabel: '400 Bahasa', enLabel: '400 Language' },
  '5': { bg: '#16a34a', text: '#ffffff', idLabel: '500 Sains', enLabel: '500 Science' },
  '6': { bg: '#ea580c', text: '#ffffff', idLabel: '600 Teknologi', enLabel: '600 Technology' },
  '7': { bg: '#db2777', text: '#ffffff', idLabel: '700 Seni', enLabel: '700 Arts' },
  '8': { bg: '#ca8a04', text: '#ffffff', idLabel: '800 Sastra', enLabel: '800 Literature' },
  '9': { bg: '#991b1b', text: '#ffffff', idLabel: '900 Sejarah', enLabel: '900 History' }
}

export function getDdcColorMeta(callNumber: string, language: AppLanguage = 'id'): DdcColorMeta {
  const resolve = (entry: { bg: string; text: string; idLabel: string; enLabel: string }): DdcColorMeta => ({
    bg: entry.bg,
    text: entry.text,
    classLabel: pickLang(language, entry.idLabel, entry.enLabel)
  })
  const match = callNumber.match(/\b([0-9])\d{1,2}/)
  if (match && DDC_COLOR_MAP[match[1]]) {
    return resolve(DDC_COLOR_MAP[match[1]])
  }
  const upper = callNumber.trim().toUpperCase()
  if (upper.startsWith('F ') || upper === 'F') return resolve(DDC_COLOR_MAP['8'])
  if (upper.startsWith('R ') || upper === 'R') return resolve(DDC_COLOR_MAP['0'])
  return { bg: '#0f172a', text: '#ffffff', classLabel: pickLang(language, 'Standar', 'Standard') }
}

export const LABEL_PAPER_PRESETS: Array<{
  id: LabelPaperPreset
  label: string
  labelEn: string
  detail: string
  detailEn: string
  isThermal: boolean
}> = [
  {
    id: 'a4-grid',
    label: 'A4 Grid Standar',
    labelEn: 'Standard A4 Grid',
    detail: 'Kertas HVS / Stiker A4 biasa',
    detailEn: 'Plain A4 paper / sticker sheet',
    isThermal: false
  },
  {
    id: 'tj-103',
    label: 'Tom & Jerry 103',
    labelEn: 'Tom & Jerry 103',
    detail: '32 × 64 mm (3 kolom A4)',
    detailEn: '32 × 64 mm (3 columns A4)',
    isThermal: false
  },
  {
    id: 'tj-121',
    label: 'Tom & Jerry 121',
    labelEn: 'Tom & Jerry 121',
    detail: '38 × 75 mm (2 kolom A4)',
    detailEn: '38 × 75 mm (2 columns A4)',
    isThermal: false
  },
  {
    id: 'thermal-50x30',
    label: 'Thermal 50 × 30 mm',
    labelEn: 'Thermal 50 × 30 mm',
    detail: '1 label per halaman roll',
    detailEn: '1 label per thermal roll page',
    isThermal: true
  },
  {
    id: 'thermal-80x40',
    label: 'Thermal 80 × 40 mm',
    labelEn: 'Thermal 80 × 40 mm',
    detail: '1 label per halaman roll',
    detailEn: '1 label per thermal roll page',
    isThermal: true
  }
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
    language?: AppLanguage
  }
): string {
  const language: AppLanguage = options.language ?? 'id'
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

  const headerText = options.institutionName.trim() || pickLang(language, 'PERPUSTAKAAN', 'LIBRARY')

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
      const ddcColor = getDdcColorMeta(item.callNumber, language)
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

      if (options.mode === 'map-qr') {
        const qrPayload = [
          'LA-MAP',
          item.sheetNumber ? `NLP:${item.sheetNumber}` : '',
          item.scale ? `S:${item.scale}` : '',
          item.callNumber,
          safeBarcode,
          shortTitle
        ]
          .filter(Boolean)
          .join('|')
        const qrSvg = buildQrCodeSvgString(qrPayload, isThermal ? 48 : 66)
        const metaRow = [
          item.sheetNumber ? `NLP ${item.sheetNumber}` : '',
          item.scale ? `Skala ${item.scale}` : '',
          item.region || ''
        ]
          .filter(Boolean)
          .join(' • ')

        return `
          <div class="label-card map-qr">
            <div class="map-qr-left">
              ${
                options.showInstitutionHeader
                  ? `<div class="mini-header" style="${useDdcColor ? headerBgStyle : ''}">${escapeHtml(headerText)}</div>`
                  : colorStripHtml
              }
              <div class="map-title">${escapeHtml(shortTitle)}</div>
              <div class="map-call">${escapeHtml(item.callNumber || '—')}</div>
              ${metaRow ? `<div class="map-meta">${escapeHtml(metaRow)}</div>` : ''}
              ${
                item.storageLocation
                  ? `<div class="map-loc">${escapeHtml(item.storageLocation)}</div>`
                  : ''
              }
            </div>
            <div class="map-qr-right">
              ${qrSvg}
              <div class="barcode-text">${escapeHtml(safeBarcode)}</div>
            </div>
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
<html lang="${language}">
<head>
  <meta charset="UTF-8" />
  <title>${pickLang(language, 'Label Buku — LA Studio', 'Book Labels — LA Studio')}</title>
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
    .map-qr {
      display: flex;
      flex-direction: row;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 6px 8px;
      min-height: ${isThermal ? 'auto' : '100px'};
      text-align: left;
    }
    .map-qr-left {
      flex: 1;
      min-width: 0;
    }
    .map-qr-right {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    .map-title {
      font-size: 10px;
      font-weight: 700;
      color: #0f172a;
      margin-top: 3px;
      line-height: 1.2;
    }
    .map-call {
      font-family: 'Consolas', 'Courier New', monospace;
      font-size: 11px;
      font-weight: 800;
      color: #0f172a;
      margin-top: 2px;
    }
    .map-meta {
      font-size: 8.5px;
      color: #334155;
      margin-top: 2px;
    }
    .map-loc {
      font-size: 8px;
      font-weight: 600;
      color: #475569;
      margin-top: 1px;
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

import { buildCode39SvgString, sanitizeCode39Value } from '../../utils/barcode-svg'
import { parseCallNumberLines } from '../../utils/ddc-helper'

export type LabelLayoutMode = 'combined' | 'spine' | 'barcode'

export interface PrintableBookLabel {
  id: string
  title: string
  callNumber: string
  barcode: string
  copies: number
}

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
    institutionName: string
    showInstitutionHeader: boolean
  }
): string {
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
      const barcodeSvg = buildCode39SvgString(safeBarcode, { height: 36, narrowWidth: 1.4 })
      const shortTitle = item.title.length > 36 ? `${item.title.slice(0, 36)}…` : item.title

      if (options.mode === 'spine') {
        return `
          <div class="label-card spine-only">
            ${options.showInstitutionHeader ? `<div class="header">${escapeHtml(headerText)}</div>` : ''}
            <div class="call-lines">
              ${lines.map((line) => `<div class="call-line">${escapeHtml(line)}</div>`).join('')}
            </div>
          </div>
        `
      }

      if (options.mode === 'barcode') {
        return `
          <div class="label-card barcode-only">
            ${options.showInstitutionHeader ? `<div class="header">${escapeHtml(headerText)}</div>` : ''}
            <div class="book-title">${escapeHtml(shortTitle)}</div>
            <div class="barcode-wrap">${barcodeSvg}</div>
            <div class="barcode-text">${escapeHtml(safeBarcode)}</div>
          </div>
        `
      }

      // Combined: Spine Call Number (left) + Barcode (right)
      return `
        <div class="label-card combined">
          <div class="combined-left">
            ${options.showInstitutionHeader ? `<div class="mini-header">${escapeHtml(headerText)}</div>` : ''}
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

  const gridColumns = options.mode === 'spine' ? 4 : options.mode === 'barcode' ? 3 : 2

  return `<!doctype html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <title>Label Buku — LA Studio</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 12px;
      font-family: 'Segoe UI', Arial, sans-serif;
      color: #0f172a;
      background: #ffffff;
    }
    .grid {
      display: grid;
      grid-template-columns: repeat(${gridColumns}, 1fr);
      gap: 10px;
    }
    .label-card {
      border: 1px dashed #64748b;
      border-radius: 4px;
      background: #ffffff;
      break-inside: avoid;
      page-break-inside: avoid;
      overflow: hidden;
    }
    .header {
      background: #0f172a;
      color: #ffffff;
      font-size: 8.5px;
      font-weight: 700;
      letter-spacing: 0.4px;
      text-transform: uppercase;
      text-align: center;
      padding: 4px 6px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .mini-header {
      border-bottom: 1px solid #cbd5e1;
      font-size: 7.5px;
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
      min-height: 112px;
      display: flex;
      flex-direction: column;
    }
    .spine-only .call-lines {
      flex: 1;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 8px 6px;
      gap: 2px;
    }
    .call-line {
      font-size: 14px;
      font-weight: 700;
      line-height: 1.25;
      font-family: 'Consolas', 'Courier New', monospace;
    }
    .barcode-only {
      padding-bottom: 6px;
      text-align: center;
    }
    .book-title {
      font-size: 9px;
      font-weight: 600;
      color: #334155;
      padding: 5px 8px 2px;
      text-align: center;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .barcode-wrap {
      padding: 4px 8px 0;
    }
    .barcode-text {
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 1.5px;
      font-family: 'Consolas', 'Courier New', monospace;
      text-align: center;
      margin-top: 2px;
    }
    .combined {
      display: flex;
      min-height: 104px;
    }
    .combined-left {
      width: 34%;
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
      padding: 6px 4px;
      gap: 1px;
    }
    .combined-right {
      width: 66%;
      display: flex;
      flex-direction: column;
      justify-content: center;
      padding: 4px 6px 6px;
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

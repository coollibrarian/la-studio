import type { AppLanguage } from '../../../../shared/types'
import { pickLang } from '../../utils/i18n'
import { buildQrCodeSvgString } from '../../utils/qr-svg'
import { formatFinalAction } from './archive-report-template'

export interface PrintableBoxLabel {
  id: string
  boxNumber: string
  rackLocation: string
  unitName: string
  yearRange: string
  classificationCodes: string
  archiveRange: string
  itemCount: number
  summaryNote: string
}

export interface PrintableFolderLabel {
  id: string
  archiveCode: string
  classificationCode: string
  description: string
  year: number
  location: string
  finalAction: string
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

export function buildBoxQrPayload(box: PrintableBoxLabel, language: AppLanguage = 'id'): string {
  const t = (id: string, en: string): string => pickLang(language, id, en)
  return [
    `${t('BOKS', 'BOX')}:${box.boxNumber || '-'}`,
    `${t('RAK', 'RACK')}:${box.rackLocation || '-'}`,
    `${t('KODE', 'CODE')}:${box.classificationCodes || '-'}`,
    `${t('THN', 'YR')}:${box.yearRange || '-'}`,
    `${t('ISI', 'QTY')}:${box.itemCount} ${t('berkas', box.itemCount === 1 ? 'file' : 'files')}`
  ].join(' | ')
}

export function buildFolderQrPayload(
  folder: PrintableFolderLabel,
  language: AppLanguage = 'id'
): string {
  const t = (id: string, en: string): string => pickLang(language, id, en)
  return [
    `${t('BERKAS', 'FILE')}:${folder.archiveCode || '-'}`,
    `${t('KODE', 'CODE')}:${folder.classificationCode || '-'}`,
    `${t('THN', 'YR')}:${folder.year}`,
    `${t('LOK', 'LOC')}:${folder.location || '-'}`,
    `JRA:${formatFinalAction(folder.finalAction, language)}`
  ].join(' | ')
}

export function buildBoxLabelsPdfHtml(
  boxes: PrintableBoxLabel[],
  institutionName: string,
  includeQrCode = false,
  language: AppLanguage = 'id'
): string {
  const t = (id: string, en: string): string => pickLang(language, id, en)
  const headerOrg = institutionName.trim() || t('UNIT KEARSIPAN', 'RECORDS UNIT')

  const cardsHtml = boxes
    .map((box) => {
      const qrSvg = includeQrCode
        ? buildQrCodeSvgString(buildBoxQrPayload(box, language), 78)
        : ''
      return `
      <div class="box-card">
        <div class="box-header">
          <div class="org">${escapeHtml(headerOrg)}</div>
          <div class="unit">${escapeHtml(box.unitName || t('ARSIP INAKTIF / AKTIF', 'ACTIVE / INACTIVE RECORDS'))}</div>
        </div>
        <div class="box-body">
          <div class="box-number-col">
            <div class="label-small">${t('NOMOR BOKS', 'BOX NUMBER')}</div>
            <div class="box-number">${escapeHtml(box.boxNumber || '—')}</div>
            <div class="rack-tag">${t('RAK', 'RACK')}: ${escapeHtml(box.rackLocation || '—')}</div>
          </div>
          <div class="box-meta-col">
            <div class="meta-row">
              <span class="meta-key">${t('Kurun Waktu', 'Time Span')}</span>
              <span class="meta-val">${escapeHtml(box.yearRange || '—')}</span>
            </div>
            <div class="meta-row">
              <span class="meta-key">${t('Kode Klasifikasi', 'Classification Code')}</span>
              <span class="meta-val mono">${escapeHtml(box.classificationCodes || '—')}</span>
            </div>
            <div class="meta-row">
              <span class="meta-key">${t('Nomor Berkas', 'File Number')}</span>
              <span class="meta-val mono">${escapeHtml(box.archiveRange || '—')}</span>
            </div>
            <div class="meta-row">
              <span class="meta-key">${t('Jumlah Isi', 'Total Contents')}</span>
              <span class="meta-val">${box.itemCount} ${t('berkas', box.itemCount === 1 ? 'file' : 'files')}</span>
            </div>
            ${
              box.summaryNote
                ? `<div class="summary-note">${escapeHtml(box.summaryNote)}</div>`
                : ''
            }
          </div>
          ${
            includeQrCode
              ? `<div class="box-qr-col">${qrSvg}<div class="qr-caption">SCAN QR</div></div>`
              : ''
          }
        </div>
      </div>
    `
    })
    .join('')

  return `<!doctype html>
<html lang="${language}">
<head>
  <meta charset="UTF-8" />
  <title>${t('Label Boks Arsip', 'Archive Box Labels')} — LA Studio</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 16px;
      font-family: 'Segoe UI', Arial, sans-serif;
      color: #0f172a;
      background: #ffffff;
    }
    .stack {
      display: flex;
      flex-direction: column;
      gap: 20px;
    }
    .box-card {
      border: 2px solid #0f172a;
      border-radius: 6px;
      overflow: hidden;
      break-inside: avoid;
      page-break-inside: avoid;
    }
    .box-header {
      background: #0f172a;
      color: #ffffff;
      padding: 10px 14px;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .org {
      font-size: 13px;
      font-weight: 800;
      letter-spacing: 0.5px;
      text-transform: uppercase;
    }
    .unit {
      font-size: 10px;
      font-weight: 600;
      opacity: 0.9;
      text-transform: uppercase;
    }
    .box-body {
      display: flex;
      min-height: 150px;
    }
    .box-number-col {
      width: 34%;
      border-right: 2px solid #0f172a;
      padding: 14px 10px;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      background: #f8fafc;
      text-align: center;
    }
    .label-small {
      font-size: 9px;
      font-weight: 700;
      letter-spacing: 1px;
      color: #475569;
    }
    .box-number {
      font-size: 36px;
      font-weight: 900;
      font-family: 'Consolas', 'Courier New', monospace;
      line-height: 1.15;
      margin: 6px 0;
    }
    .rack-tag {
      font-size: 10px;
      font-weight: 700;
      border: 1px solid #334155;
      border-radius: 4px;
      padding: 2px 8px;
      background: #ffffff;
    }
    .box-meta-col {
      flex: 1;
      padding: 12px 16px;
      display: flex;
      flex-direction: column;
      justify-content: center;
      gap: 6px;
    }
    .box-qr-col {
      width: 108px;
      flex-shrink: 0;
      border-left: 1px dashed #cbd5e1;
      padding: 10px 8px;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      background: #ffffff;
    }
    .qr-caption {
      margin-top: 4px;
      font-size: 8px;
      font-weight: 700;
      letter-spacing: 0.8px;
      color: #475569;
    }
    .meta-row {
      display: flex;
      border-bottom: 1px dashed #cbd5e1;
      padding-bottom: 4px;
      font-size: 11px;
    }
    .meta-key {
      width: 120px;
      font-weight: 600;
      color: #475569;
      flex-shrink: 0;
    }
    .meta-val {
      font-weight: 700;
      color: #0f172a;
    }
    .mono {
      font-family: 'Consolas', 'Courier New', monospace;
    }
    .summary-note {
      margin-top: 4px;
      font-size: 10px;
      color: #334155;
      background: #f1f5f9;
      padding: 6px 8px;
      border-radius: 4px;
    }
  </style>
</head>
<body>
  <div class="stack">
    ${cardsHtml}
  </div>
</body>
</html>`
}

export function buildFolderLabelsPdfHtml(
  folders: PrintableFolderLabel[],
  institutionName: string,
  includeQrCode = false,
  language: AppLanguage = 'id'
): string {
  const t = (id: string, en: string): string => pickLang(language, id, en)
  const headerOrg = institutionName.trim() || t('UNIT KEARSIPAN', 'RECORDS UNIT')

  const cardsHtml = folders
    .map((folder) => {
      const qrSvg = includeQrCode
        ? buildQrCodeSvgString(buildFolderQrPayload(folder, language), 56)
        : ''
      return `
      <div class="folder-card">
        <div class="folder-main">
          <div class="folder-top">
            <span class="code-pill">${escapeHtml(folder.classificationCode || t('UMUM', 'GENERAL'))}</span>
            <span class="archive-no">${escapeHtml(folder.archiveCode || '—')}</span>
            <span class="year-pill">${folder.year}</span>
          </div>
          <div class="folder-desc">${escapeHtml(folder.description)}</div>
          <div class="folder-foot">
            <span>${escapeHtml(headerOrg)}</span>
            <span>${escapeHtml(folder.location || '—')} • ${escapeHtml(formatFinalAction(folder.finalAction, language))}</span>
          </div>
        </div>
        ${includeQrCode ? `<div class="folder-qr">${qrSvg}</div>` : ''}
      </div>
    `
    })
    .join('')

  return `<!doctype html>
<html lang="${language}">
<head>
  <meta charset="UTF-8" />
  <title>${t('Label Map Arsip', 'Archive Folder Labels')} — LA Studio</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 14px;
      font-family: 'Segoe UI', Arial, sans-serif;
      color: #0f172a;
      background: #ffffff;
    }
    .grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 12px;
    }
    .folder-card {
      border: 1.5px dashed #475569;
      border-radius: 5px;
      padding: 10px 12px;
      break-inside: avoid;
      page-break-inside: avoid;
      display: flex;
      align-items: center;
      gap: 10px;
      min-height: 92px;
    }
    .folder-main {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      height: 100%;
    }
    .folder-qr {
      flex-shrink: 0;
      padding-left: 8px;
      border-left: 1px dashed #cbd5e1;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .folder-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      border-bottom: 1px solid #e2e8f0;
      padding-bottom: 5px;
    }
    .code-pill {
      background: #0f172a;
      color: #ffffff;
      font-family: 'Consolas', 'Courier New', monospace;
      font-size: 10px;
      font-weight: 700;
      padding: 2px 7px;
      border-radius: 3px;
    }
    .archive-no {
      font-family: 'Consolas', 'Courier New', monospace;
      font-size: 10px;
      font-weight: 700;
      color: #334155;
      flex: 1;
    }
    .year-pill {
      font-size: 10px;
      font-weight: 700;
      color: #0f172a;
    }
    .folder-desc {
      font-size: 11px;
      font-weight: 700;
      margin: 7px 0;
      line-height: 1.3;
    }
    .folder-foot {
      display: flex;
      justify-content: space-between;
      font-size: 8.5px;
      color: #475569;
      border-top: 1px dotted #cbd5e1;
      padding-top: 4px;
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

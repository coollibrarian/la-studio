import type { AppLanguage, StockOpnameItem, StockOpnameSession } from '../../../../shared/types'
import { pickLang } from '../../utils/i18n'

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function getStatusBadge(
  status: StockOpnameItem['status'],
  language: AppLanguage = 'id'
): { label: string; style: string } {
  if (status === 'found') {
    return {
      label: pickLang(language, 'Ada di Rak', 'Found'),
      style: 'background:#dcfce7;color:#166534;'
    }
  }
  if (status === 'damaged') {
    return {
      label: pickLang(language, 'Rusak', 'Damaged'),
      style: 'background:#fef3c7;color:#92400e;'
    }
  }
  if (status === 'unregistered') {
    return {
      label: pickLang(language, 'Tidak Terdaftar', 'Unregistered'),
      style: 'background:#e0e7ff;color:#3730a3;'
    }
  }
  return {
    label: pickLang(language, 'Belum Discan / Hilang', 'Missing / Unscanned'),
    style: 'background:#ffe4e6;color:#9f1239;'
  }
}

export function buildStockOpnameReportPdfHtml(
  session: StockOpnameSession,
  items: StockOpnameItem[],
  options: {
    institutionName: string
    officerName?: string
    officerRole?: string
    officerId?: string
    city?: string
    language?: AppLanguage
  }
): string {
  const lang: AppLanguage = options.language ?? 'id'
  const t = (id: string, en: string): string => pickLang(lang, id, en)

  const institution = options.institutionName.trim() || t('PERPUSTAKAAN', 'LIBRARY')
  const todayStr = new Date().toLocaleDateString(lang === 'en' ? 'en-US' : 'id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  })
  const dateWithCity = options.city?.trim() ? `${options.city.trim()}, ${todayStr}` : todayStr
  const officerRole =
    options.officerRole?.trim() || t('Pustakawan / Penanggung Jawab', 'Librarian / Person in Charge')
  const officerName = options.officerName?.trim() || '( ........................................ )'
  const officerIdLine = options.officerId?.trim()
    ? `<div style="font-size:8.5px;color:#475569;margin-top:2px;">${t('NIP/ID:', 'Employee ID:')} ${escapeHtml(options.officerId.trim())}</div>`
    : ''

  const rowsHtml = items
    .map((item, idx) => {
      const badge = getStatusBadge(item.status, lang)
      return `
        <tr>
          <td class="center">${idx + 1}</td>
          <td class="mono">${escapeHtml(item.barcode)}</td>
          <td class="mono">${escapeHtml(item.callNumberSnapshot || '—')}</td>
          <td><strong>${escapeHtml(item.titleSnapshot || '—')}</strong></td>
          <td class="center"><span class="badge" style="${badge.style}">${badge.label}</span></td>
          <td class="center mono">${escapeHtml(item.scannedAt ? item.scannedAt.slice(0, 16) : '—')}</td>
        </tr>
      `
    })
    .join('')

  return `<!doctype html>
<html lang="${lang}">
<head>
  <meta charset="UTF-8" />
  <title>${t('Laporan Stock Opname — LA Studio', 'Inventory Audit Report — LA Studio')}</title>
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; padding: 18px; font-family: 'Segoe UI', Arial, sans-serif; color: #0f172a; font-size: 10px; }
    .header { text-align: center; border-bottom: 2px solid #0f172a; padding-bottom: 8px; margin-bottom: 14px; }
    .header h1 { margin: 0; font-size: 15px; text-transform: uppercase; letter-spacing: 0.4px; }
    .header h2 { margin: 3px 0 0; font-size: 12px; font-weight: 600; color: #334155; }
    .meta { display: flex; justify-content: space-between; margin-bottom: 12px; font-size: 9.5px; color: #475569; }
    .summary { display: grid; grid-template-columns: repeat(5, 1fr); gap: 8px; margin-bottom: 14px; }
    .sum-box { border: 1px solid #cbd5e1; border-radius: 6px; padding: 8px; text-align: center; background: #f8fafc; }
    .sum-label { font-size: 8.5px; color: #64748b; text-transform: uppercase; font-weight: 600; }
    .sum-val { font-size: 16px; font-weight: 800; margin-top: 2px; font-family: 'Consolas', monospace; }
    table { width: 100%; border-collapse: collapse; }
    th, td { border: 1px solid #cbd5e1; padding: 5px 6px; vertical-align: top; }
    th { background: #f1f5f9; font-size: 9px; text-transform: uppercase; text-align: center; color: #1e293b; }
    .center { text-align: center; }
    .mono { font-family: 'Consolas', 'Courier New', monospace; }
    .badge { display: inline-block; padding: 2px 6px; border-radius: 4px; font-size: 8.5px; font-weight: 700; white-space: nowrap; }
    .signatures { margin-top: 28px; display: flex; justify-content: space-between; padding: 0 36px; break-inside: avoid; }
    .sig-box { text-align: center; width: 210px; }
    .sig-space { height: 54px; }
    .sig-line { border-top: 1px solid #334155; padding-top: 4px; font-weight: 600; }
  </style>
</head>
<body>
  <div class="header">
    <h1>${t('BERITA ACARA & LAPORAN STOCK OPNAME KOLEKSI', 'COLLECTION INVENTORY AUDIT REPORT & MINUTES')}</h1>
    <h2>${escapeHtml(institution)}</h2>
  </div>
  <div class="meta">
    <div>${t('Sesi:', 'Session:')} <strong>${escapeHtml(session.name)}</strong></div>
    <div>${t('Tanggal Cetak:', 'Print Date:')} ${escapeHtml(todayStr)} • LA Studio</div>
  </div>
  <div class="summary">
    <div class="sum-box"><div class="sum-label">${t('Total Katalog', 'Total Catalog')}</div><div class="sum-val">${session.totalBooks}</div></div>
    <div class="sum-box"><div class="sum-label">${t('Ada di Rak', 'Found')}</div><div class="sum-val" style="color:#166534;">${session.foundCount}</div></div>
    <div class="sum-box"><div class="sum-label">${t('Hilang / Belum', 'Missing')}</div><div class="sum-val" style="color:#9f1239;">${session.missingCount}</div></div>
    <div class="sum-box"><div class="sum-label">${t('Rusak', 'Damaged')}</div><div class="sum-val" style="color:#92400e;">${session.damagedCount}</div></div>
    <div class="sum-box"><div class="sum-label">${t('Tdk Terdaftar', 'Unregistered')}</div><div class="sum-val" style="color:#3730a3;">${session.unregisteredCount}</div></div>
  </div>
  <table>
    <thead>
      <tr>
        <th style="width:28px;">No</th>
        <th style="width:90px;">Barcode</th>
        <th style="width:105px;">${t('Nomor Panggil', 'Call Number')}</th>
        <th>${t('Judul Koleksi', 'Collection Title')}</th>
        <th style="width:115px;">Status</th>
        <th style="width:110px;">${t('Waktu Scan', 'Scanned At')}</th>
      </tr>
    </thead>
    <tbody>
      ${rowsHtml}
    </tbody>
  </table>
  <div class="signatures">
    <div class="sig-box">
      <div>${t('Mengetahui,', 'Acknowledged by,')}</div>
      <div>${t('Kepala Perpustakaan / Pimpinan', 'Head Librarian / Director')}</div>
      <div class="sig-space"></div>
      <div class="sig-line">( ........................................ )</div>
    </div>
    <div class="sig-box">
      <div>${escapeHtml(dateWithCity)}</div>
      <div>${escapeHtml(officerRole)}</div>
      <div class="sig-space"></div>
      <div class="sig-line">${escapeHtml(officerName)}</div>
      ${officerIdLine}
    </div>
  </div>
</body>
</html>`
}

import type { ArchiveRecord } from '../../../../shared/types'
import { calculateJra } from '../../utils/jra-calculator'

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

export function buildArchiveReportPdfHtml(
  archives: ArchiveRecord[],
  options: {
    institutionName: string
    filterLabel: string
    officerName?: string
    officerRole?: string
    officerId?: string
    city?: string
  }
): string {
  const institution = options.institutionName.trim() || 'UNIT KEARSIPAN'
  const todayStr = new Date().toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  })
  const dateWithCity = options.city?.trim() ? `${options.city.trim()}, ${todayStr}` : todayStr
  const officerRoleLabel = options.officerRole?.trim() || 'Petugas Arsip / Arsiparis'
  const officerNameLabel = options.officerName?.trim()
    ? options.officerName.trim()
    : '( ........................................ )'
  const officerIdLine = options.officerId?.trim()
    ? `<div style="font-size:8.5px;color:#475569;margin-top:2px;">NIP/ID: ${escapeHtml(options.officerId.trim())}</div>`
    : ''

  const rowsHtml = archives
    .map((item, idx) => {
      const jra = calculateJra(
        item.year,
        item.retentionActive,
        item.retentionInactive,
        item.finalAction
      )
      const locationParts = [
        item.rackLocation ? `Rak ${item.rackLocation}` : '',
        item.boxNumber ? `Boks ${item.boxNumber}` : '',
        item.folderNumber ? `Map ${item.folderNumber}` : ''
      ].filter(Boolean)

      const badgeColor =
        jra.status === 'aktif'
          ? 'background:#dcfce7;color:#166534;'
          : jra.status === 'inaktif'
            ? 'background:#fef3c7;color:#92400e;'
            : item.finalAction === 'Permanen'
              ? 'background:#dbeafe;color:#1e40af;'
              : 'background:#ffe4e6;color:#9f1239;'

      return `
        <tr>
          <td class="center">${idx + 1}</td>
          <td class="mono">${escapeHtml(item.archiveCode || '—')}</td>
          <td class="mono center">${escapeHtml(item.classificationCode || '—')}</td>
          <td>
            <strong>${escapeHtml(item.description)}</strong>
            ${item.notes ? `<div class="note">${escapeHtml(item.notes)}</div>` : ''}
          </td>
          <td class="center">${item.year}</td>
          <td class="center">${item.itemCount}</td>
          <td class="center">${escapeHtml(item.developmentLevel)}</td>
          <td>${escapeHtml(locationParts.join(' / ') || '—')}</td>
          <td class="center">${item.retentionActive} th / ${item.retentionInactive} th</td>
          <td class="center">
            <span class="badge" style="${badgeColor}">${escapeHtml(jra.badgeLabel)}</span>
          </td>
        </tr>
      `
    })
    .join('')

  return `<!doctype html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <title>Daftar Arsip — LA Studio</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 16px;
      font-family: 'Segoe UI', Arial, sans-serif;
      color: #0f172a;
      font-size: 10px;
    }
    .header {
      text-align: center;
      border-bottom: 2px solid #0f172a;
      padding-bottom: 8px;
      margin-bottom: 14px;
    }
    .header h1 {
      margin: 0;
      font-size: 15px;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    .header h2 {
      margin: 3px 0 0;
      font-size: 12px;
      font-weight: 600;
      color: #334155;
    }
    .meta {
      display: flex;
      justify-content: space-between;
      margin-bottom: 10px;
      font-size: 9.5px;
      color: #475569;
    }
    table {
      width: 100%;
      border-collapse: collapse;
    }
    th, td {
      border: 1px solid #cbd5e1;
      padding: 5px 6px;
      vertical-align: top;
    }
    th {
      background: #f1f5f9;
      font-size: 9px;
      text-transform: uppercase;
      letter-spacing: 0.3px;
      text-align: center;
      color: #1e293b;
    }
    .center { text-align: center; }
    .mono { font-family: 'Consolas', 'Courier New', monospace; }
    .note {
      margin-top: 2px;
      font-size: 8.5px;
      color: #64748b;
    }
    .badge {
      display: inline-block;
      padding: 2px 6px;
      border-radius: 4px;
      font-size: 8.5px;
      font-weight: 700;
      white-space: nowrap;
    }
    .signatures {
      margin-top: 26px;
      display: flex;
      justify-content: space-between;
      padding: 0 32px;
      break-inside: avoid;
    }
    .sig-box {
      text-align: center;
      width: 200px;
    }
    .sig-space {
      height: 54px;
    }
    .sig-line {
      border-top: 1px solid #334155;
      padding-top: 4px;
      font-weight: 600;
    }
  </style>
</head>
<body>
  <div class="header">
    <h1>DAFTAR ARSIP (${escapeHtml(options.filterLabel)})</h1>
    <h2>${escapeHtml(institution)}</h2>
  </div>
  <div class="meta">
    <div>Total Berkas: <strong>${archives.length}</strong></div>
    <div>Dicetak tanggal: ${escapeHtml(todayStr)} • LA Studio</div>
  </div>
  <table>
    <thead>
      <tr>
        <th style="width:28px;">No</th>
        <th style="width:70px;">No. Berkas</th>
        <th style="width:62px;">Kode</th>
        <th>Uraian Informasi Arsip</th>
        <th style="width:44px;">Tahun</th>
        <th style="width:42px;">Jml</th>
        <th style="width:64px;">Tk. Perk.</th>
        <th style="width:115px;">Lokasi Simpan</th>
        <th style="width:78px;">Retensi A/I</th>
        <th style="width:105px;">Status JRA</th>
      </tr>
    </thead>
    <tbody>
      ${rowsHtml}
    </tbody>
  </table>

  <div class="signatures">
    <div class="sig-box">
      <div>Mengetahui,</div>
      <div>Pimpinan / Kepala Unit</div>
      <div class="sig-space"></div>
      <div class="sig-line">( ........................................ )</div>
    </div>
    <div class="sig-box">
      <div>${escapeHtml(dateWithCity)}</div>
      <div>${escapeHtml(officerRoleLabel)}</div>
      <div class="sig-space"></div>
      <div class="sig-line">${escapeHtml(officerNameLabel)}</div>
      ${officerIdLine}
    </div>
  </div>
</body>
</html>`
}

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

export type AnriDisposalKind = 'usul-musnah' | 'usul-serah'

export function buildAnriDisposalPdfHtml(
  archives: ArchiveRecord[],
  kind: AnriDisposalKind,
  options: {
    institutionName: string
    unitName?: string
    officerName?: string
    officerRole?: string
    officerId?: string
    city?: string
  }
): string {
  const isMusnah = kind === 'usul-musnah'
  const institution = options.institutionName.trim() || 'UNIT KEARSIPAN INSTANSI'
  const unitName = options.unitName?.trim() || 'Unit Kearsipan'
  const today = new Date()
  const todayStr = today.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  })
  const dayName = today.toLocaleDateString('id-ID', { weekday: 'long' })
  const city = options.city?.trim() || '....................'
  const dateWithCity = `${city}, ${todayStr}`
  const officerName = options.officerName?.trim() || '( ........................................ )'
  const officerRole = options.officerRole?.trim() || 'Arsiparis / Pengelola Arsip'
  const officerIdLine = options.officerId?.trim()
    ? `<div style="font-size:8.5px;color:#475569;margin-top:2px;">NIP/ID: ${escapeHtml(options.officerId.trim())}</div>`
    : ''

  const docTitle = isMusnah ? 'DAFTAR ARSIP USUL MUSNAH' : 'DAFTAR ARSIP USUL SERAH (ARSIP STATIS)'
  const baTitle = isMusnah ? 'BERITA ACARA PEMUSNAHAN ARSIP' : 'BERITA ACARA PENYERAHAN ARSIP STATIS'

  const years = archives.map((a) => a.year).sort((a, b) => a - b)
  const yearRange =
    years.length === 0
      ? String(today.getFullYear())
      : years[0] === years[years.length - 1]
        ? String(years[0])
        : `${years[0]} – ${years[years.length - 1]}`

  const totalItems = archives.reduce((sum, a) => sum + a.itemCount, 0)

  const rowsHtml = archives
    .map((item, idx) => {
      const location = [
        item.rackLocation ? `Rak ${item.rackLocation}` : '',
        item.boxNumber ? `Boks ${item.boxNumber}` : '',
        item.folderNumber ? `Map ${item.folderNumber}` : ''
      ]
        .filter(Boolean)
        .join(' / ')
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
          <td class="center">${item.itemCount} berkas</td>
          <td class="center">${escapeHtml(item.developmentLevel)}</td>
          <td>${escapeHtml(location || '—')}</td>
          <td class="center">${escapeHtml(item.finalAction)}</td>
        </tr>
      `
    })
    .join('')

  return `<!doctype html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <title>${docTitle} — LA Studio</title>
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; padding: 18px; font-family: 'Segoe UI', Arial, sans-serif; color: #0f172a; font-size: 10px; line-height: 1.45; }
    .kop { text-align: center; border-bottom: 3px double #0f172a; padding-bottom: 8px; margin-bottom: 14px; }
    .kop h1 { margin: 0; font-size: 15px; text-transform: uppercase; letter-spacing: 0.5px; }
    .kop h2 { margin: 2px 0 0; font-size: 12px; font-weight: 700; color: #1e293b; text-transform: uppercase; }
    .kop p { margin: 2px 0 0; font-size: 9.5px; color: #475569; }
    .meta { display: flex; justify-content: space-between; margin-bottom: 10px; font-size: 9.5px; color: #334155; }
    table { width: 100%; border-collapse: collapse; }
    th, td { border: 1px solid #94a3b8; padding: 5px 6px; vertical-align: top; }
    th { background: #f1f5f9; font-size: 9px; text-transform: uppercase; text-align: center; color: #0f172a; }
    .center { text-align: center; }
    .mono { font-family: 'Consolas', 'Courier New', monospace; }
    .note { margin-top: 2px; font-size: 8.5px; color: #64748b; }
    .ba-page { page-break-before: always; padding-top: 8px; }
    .ba-title { text-align: center; margin-bottom: 14px; }
    .ba-title h3 { margin: 0; font-size: 14px; text-transform: uppercase; text-decoration: underline; }
    .ba-title .nomor { font-size: 10px; color: #334155; margin-top: 3px; }
    .ba-body { font-size: 11px; line-height: 1.7; text-align: justify; margin: 14px 0; }
    .ba-summary { border: 1px solid #cbd5e1; border-radius: 6px; background: #f8fafc; padding: 10px 14px; margin: 12px 0; font-size: 10.5px; }
    .ba-summary div { margin: 3px 0; }
    .sig-grid { margin-top: 28px; display: grid; grid-template-columns: repeat(2, 1fr); gap: 28px; padding: 0 24px; break-inside: avoid; }
    .sig-box { text-align: center; }
    .sig-space { height: 56px; }
    .sig-line { border-top: 1px solid #0f172a; padding-top: 4px; font-weight: 700; display: inline-block; min-width: 190px; }
  </style>
</head>
<body>
  <div class="kop">
    <h1>${escapeHtml(institution)}</h1>
    <h2>${docTitle}</h2>
    <p>${escapeHtml(unitName)} • Standar Pengelolaan Arsip Dinamis (ANRI)</p>
  </div>
  <div class="meta">
    <div>Total: <strong>${archives.length} nomor berkas (${totalItems} item)</strong> • Kurun Waktu: <strong>${escapeHtml(yearRange)}</strong></div>
    <div>Dicetak: ${escapeHtml(todayStr)} • LA Studio</div>
  </div>
  <table>
    <thead>
      <tr>
        <th style="width:28px;">No</th>
        <th style="width:76px;">No. Berkas</th>
        <th style="width:66px;">Kode Klas.</th>
        <th>Uraian Informasi Arsip</th>
        <th style="width:46px;">Tahun</th>
        <th style="width:58px;">Jumlah</th>
        <th style="width:72px;">Tk. Perk.</th>
        <th style="width:110px;">Lokasi Simpan</th>
        <th style="width:74px;">Keterangan</th>
      </tr>
    </thead>
    <tbody>
      ${rowsHtml}
    </tbody>
  </table>

  <div class="ba-page">
    <div class="kop">
      <h1>${escapeHtml(institution)}</h1>
      <p>${escapeHtml(unitName)}</p>
    </div>
    <div class="ba-title">
      <h3>${baTitle}</h3>
      <div class="nomor">Nomor: ......... / BA-${isMusnah ? 'MUSNAH' : 'SERAH'} / ${today.getFullYear()}</div>
    </div>
    <div class="ba-body">
      <p>
        Pada hari ini, <strong>${escapeHtml(dayName)}</strong> tanggal <strong>${escapeHtml(todayStr)}</strong>,
        bertempat di <strong>${escapeHtml(institution)}</strong>, telah dilaksanakan penilaian dan penyusutan arsip
        berdasarkan Jadwal Retensi Arsip (JRA) yang berlaku terhadap arsip yang telah melewati masa retensinya
        sebagaimana tercantum dalam ${docTitle} terlampir.
      </p>
      <div class="ba-summary">
        <div><strong>Jenis Penyusutan:</strong> ${isMusnah ? 'Pemusnahan Arsip (Nasib Akhir: Musnah)' : 'Penyerahan Arsip Statis (Nasib Akhir: Permanen)'}</div>
        <div><strong>Jumlah Arsip:</strong> ${archives.length} nomor berkas (${totalItems} item/berkas)</div>
        <div><strong>Kurun Waktu Arsip:</strong> ${escapeHtml(yearRange)}</div>
        <div><strong>Unit Pengolah / Kearsipan:</strong> ${escapeHtml(unitName)}</div>
      </div>
      <p>
        ${
          isMusnah
            ? 'Pelaksanaan pemusnahan arsip dilakukan secara total sehingga fisik dan informasi arsip tidak dapat dikenali lagi, dengan disaksikan oleh pejabat/saksi yang menandatangani Berita Acara ini.'
            : 'Penyerahan arsip statis ini dilakukan dari Unit Kearsipan kepada Lembaga Kearsipan sesuai ketentuan peraturan perundang-undangan kearsipan yang berlaku.'
        }
      </p>
      <p>
        Demikian Berita Acara ini dibuat dengan sebenar-benarnya untuk dapat dipergunakan sebagaimana mestinya.
      </p>
    </div>

    <div class="sig-grid">
      <div class="sig-box">
        <div>Mengetahui / Menyetujui,</div>
        <div>Pimpinan / Kepala ${escapeHtml(unitName)}</div>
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
      <div class="sig-box">
        <div>Saksi I (Unit Hukum / Pengawas)</div>
        <div class="sig-space"></div>
        <div class="sig-line">( ........................................ )</div>
      </div>
      <div class="sig-box">
        <div>Saksi II (Unit Kearsipan)</div>
        <div class="sig-space"></div>
        <div class="sig-line">( ........................................ )</div>
      </div>
    </div>
  </div>
</body>
</html>`
}

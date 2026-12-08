import type {
  AppLanguage,
  ArchiveDevelopmentLevel,
  ArchiveFinalAction,
  ArchiveRecord
} from '../../../../shared/types'
import { pickLang } from '../../utils/i18n'
import { calculateJra, type JraCalculation } from '../../utils/jra-calculator'

export function formatDevelopmentLevel(
  level: ArchiveDevelopmentLevel,
  language: AppLanguage
): string {
  if (language !== 'en') return level
  switch (level) {
    case 'Asli':
      return 'Original'
    case 'Copy':
      return 'Copy'
    case 'Salinan':
      return 'Certified Copy'
    case 'Tembusan':
      return 'Carbon Copy'
    case 'Asli & Copy':
      return 'Original & Copy'
  }
}

export function formatFinalAction(
  action: ArchiveFinalAction | string,
  language: AppLanguage
): string {
  if (language !== 'en') return action
  if (action === 'Musnah') return 'Destroy / Disposal'
  if (action === 'Permanen') return 'Permanent'
  if (action === 'Dinilai Kembali') return 'Reappraise'
  return action
}

export function formatJraBadge(
  jra: JraCalculation,
  finalAction: ArchiveFinalAction,
  language: AppLanguage
): string {
  if (language !== 'en') return jra.badgeLabel
  if (jra.status === 'aktif') return 'Active'
  if (jra.status === 'inaktif') return 'Inactive'
  if (finalAction === 'Permanen') return 'Permanent (Transfer List)'
  if (finalAction === 'Dinilai Kembali') return 'Needs Reappraisal'
  return 'Ready for Disposal'
}

export function formatJraDetail(
  jra: JraCalculation,
  finalAction: ArchiveFinalAction,
  language: AppLanguage
): string {
  if (language !== 'en') return jra.detailText
  if (jra.status === 'aktif') {
    return `Active until ${jra.activeUntilYear}, inactive until ${jra.inactiveUntilYear}`
  }
  if (jra.status === 'inaktif') {
    return `Inactive until ${jra.inactiveUntilYear} (${formatFinalAction(finalAction, 'en')})`
  }
  return `Past retention period (${jra.inactiveUntilYear})`
}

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
    language?: AppLanguage
  }
): string {
  const lang: AppLanguage = options.language ?? 'id'
  const t = (id: string, en: string): string => pickLang(lang, id, en)
  const locale = lang === 'en' ? 'en-US' : 'id-ID'

  const institution = options.institutionName.trim() || t('UNIT KEARSIPAN', 'RECORDS UNIT')
  const todayStr = new Date().toLocaleDateString(locale, {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  })
  const dateWithCity = options.city?.trim() ? `${options.city.trim()}, ${todayStr}` : todayStr
  const officerRoleLabel =
    options.officerRole?.trim() || t('Petugas Arsip / Arsiparis', 'Records Officer / Archivist')
  const officerNameLabel = options.officerName?.trim()
    ? options.officerName.trim()
    : '( ........................................ )'
  const officerIdLine = options.officerId?.trim()
    ? `<div style="font-size:8.5px;color:#475569;margin-top:2px;">${t('NIP/ID', 'Employee ID')}: ${escapeHtml(options.officerId.trim())}</div>`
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
        item.rackLocation ? `${t('Rak', 'Rack')} ${item.rackLocation}` : '',
        item.boxNumber ? `${t('Boks', 'Box')} ${item.boxNumber}` : '',
        item.folderNumber ? `${t('Map', 'Folder')} ${item.folderNumber}` : ''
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
          <td class="center">${escapeHtml(formatDevelopmentLevel(item.developmentLevel, lang))}</td>
          <td>${escapeHtml(locationParts.join(' / ') || '—')}</td>
          <td class="center">${item.retentionActive} ${t('th', 'yr')} / ${item.retentionInactive} ${t('th', 'yr')}</td>
          <td class="center">
            <span class="badge" style="${badgeColor}">${escapeHtml(formatJraBadge(jra, item.finalAction, lang))}</span>
          </td>
        </tr>
      `
    })
    .join('')

  return `<!doctype html>
<html lang="${lang}">
<head>
  <meta charset="UTF-8" />
  <title>${t('Daftar Arsip', 'Archive Register')} — LA Studio</title>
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
    <h1>${t('DAFTAR ARSIP', 'ARCHIVE REGISTER')} (${escapeHtml(options.filterLabel)})</h1>
    <h2>${escapeHtml(institution)}</h2>
  </div>
  <div class="meta">
    <div>${t('Total Berkas', 'Total Records')}: <strong>${archives.length}</strong></div>
    <div>${t('Dicetak tanggal', 'Printed on')}: ${escapeHtml(todayStr)} • LA Studio</div>
  </div>
  <table>
    <thead>
      <tr>
        <th style="width:28px;">${t('No', 'No.')}</th>
        <th style="width:70px;">${t('No. Berkas', 'File No.')}</th>
        <th style="width:62px;">${t('Kode', 'Code')}</th>
        <th>${t('Uraian Informasi Arsip', 'Record Description')}</th>
        <th style="width:44px;">${t('Tahun', 'Year')}</th>
        <th style="width:42px;">${t('Jml', 'Qty')}</th>
        <th style="width:64px;">${t('Tk. Perk.', 'Form')}</th>
        <th style="width:115px;">${t('Lokasi Simpan', 'Storage Location')}</th>
        <th style="width:78px;">${t('Retensi A/I', 'Retention A/I')}</th>
        <th style="width:105px;">${t('Status JRA', 'Retention Status')}</th>
      </tr>
    </thead>
    <tbody>
      ${rowsHtml}
    </tbody>
  </table>

  <div class="signatures">
    <div class="sig-box">
      <div>${t('Mengetahui,', 'Acknowledged by,')}</div>
      <div>${t('Pimpinan / Kepala Unit', 'Head of Unit / Director')}</div>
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
    language?: AppLanguage
  }
): string {
  const lang: AppLanguage = options.language ?? 'id'
  const t = (id: string, en: string): string => pickLang(lang, id, en)
  const locale = lang === 'en' ? 'en-US' : 'id-ID'

  const isMusnah = kind === 'usul-musnah'
  const institution =
    options.institutionName.trim() || t('UNIT KEARSIPAN INSTANSI', 'INSTITUTIONAL RECORDS UNIT')
  const unitName = options.unitName?.trim() || t('Unit Kearsipan', 'Records Unit')
  const today = new Date()
  const todayStr = today.toLocaleDateString(locale, {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  })
  const dayName = today.toLocaleDateString(locale, { weekday: 'long' })
  const city = options.city?.trim() || '....................'
  const dateWithCity = `${city}, ${todayStr}`
  const officerName = options.officerName?.trim() || '( ........................................ )'
  const officerRole =
    options.officerRole?.trim() || t('Arsiparis / Pengelola Arsip', 'Archivist / Records Manager')
  const officerIdLine = options.officerId?.trim()
    ? `<div style="font-size:8.5px;color:#475569;margin-top:2px;">${t('NIP/ID', 'Employee ID')}: ${escapeHtml(options.officerId.trim())}</div>`
    : ''

  const docTitle = isMusnah
    ? t('DAFTAR ARSIP USUL MUSNAH', 'RECORDS DISPOSAL LIST')
    : t('DAFTAR ARSIP USUL SERAH (ARSIP STATIS)', 'PERMANENT RECORDS TRANSFER LIST')
  const baTitle = isMusnah
    ? t('BERITA ACARA PEMUSNAHAN ARSIP', 'CERTIFICATE OF RECORDS DISPOSAL')
    : t('BERITA ACARA PENYERAHAN ARSIP STATIS', 'CERTIFICATE OF ARCHIVAL TRANSFER')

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
        item.rackLocation ? `${t('Rak', 'Rack')} ${item.rackLocation}` : '',
        item.boxNumber ? `${t('Boks', 'Box')} ${item.boxNumber}` : '',
        item.folderNumber ? `${t('Map', 'Folder')} ${item.folderNumber}` : ''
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
          <td class="center">${item.itemCount} ${t('berkas', item.itemCount === 1 ? 'file' : 'files')}</td>
          <td class="center">${escapeHtml(formatDevelopmentLevel(item.developmentLevel, lang))}</td>
          <td>${escapeHtml(location || '—')}</td>
          <td class="center">${escapeHtml(formatFinalAction(item.finalAction, lang))}</td>
        </tr>
      `
    })
    .join('')

  return `<!doctype html>
<html lang="${lang}">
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
    <p>${escapeHtml(unitName)} • ${t('Standar Pengelolaan Arsip Dinamis (ANRI)', 'Records Management Standard (ANRI)')}</p>
  </div>
  <div class="meta">
    <div>${t('Total', 'Total')}: <strong>${archives.length} ${t('nomor berkas', 'file numbers')} (${totalItems} ${t('item', 'items')})</strong> • ${t('Kurun Waktu', 'Time Span')}: <strong>${escapeHtml(yearRange)}</strong></div>
    <div>${t('Dicetak', 'Printed')}: ${escapeHtml(todayStr)} • LA Studio</div>
  </div>
  <table>
    <thead>
      <tr>
        <th style="width:28px;">${t('No', 'No.')}</th>
        <th style="width:76px;">${t('No. Berkas', 'File No.')}</th>
        <th style="width:66px;">${t('Kode Klas.', 'Class. Code')}</th>
        <th>${t('Uraian Informasi Arsip', 'Record Description')}</th>
        <th style="width:46px;">${t('Tahun', 'Year')}</th>
        <th style="width:58px;">${t('Jumlah', 'Quantity')}</th>
        <th style="width:72px;">${t('Tk. Perk.', 'Form')}</th>
        <th style="width:110px;">${t('Lokasi Simpan', 'Storage Location')}</th>
        <th style="width:74px;">${t('Keterangan', 'Final Action')}</th>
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
      <div class="nomor">${t(
        `Nomor: ......... / BA-${isMusnah ? 'MUSNAH' : 'SERAH'} / ${today.getFullYear()}`,
        `Number: ......... / CERT-${isMusnah ? 'DISPOSAL' : 'TRANSFER'} / ${today.getFullYear()}`
      )}</div>
    </div>
    <div class="ba-body">
      <p>
        ${t(
          `Pada hari ini, <strong>${escapeHtml(dayName)}</strong> tanggal <strong>${escapeHtml(todayStr)}</strong>, bertempat di <strong>${escapeHtml(institution)}</strong>, telah dilaksanakan penilaian dan penyusutan arsip berdasarkan Jadwal Retensi Arsip (JRA) yang berlaku terhadap arsip yang telah melewati masa retensinya sebagaimana tercantum dalam ${docTitle} terlampir.`,
          `On this day, <strong>${escapeHtml(dayName)}</strong>, <strong>${escapeHtml(todayStr)}</strong>, at <strong>${escapeHtml(institution)}</strong>, an appraisal and disposition of records that have exceeded their retention periods under the applicable Records Retention Schedule (JRA) has been carried out as detailed in the attached ${docTitle}.`
        )}
      </p>
      <div class="ba-summary">
        <div><strong>${t('Jenis Penyusutan:', 'Disposition Type:')}</strong> ${
          isMusnah
            ? t(
                'Pemusnahan Arsip (Nasib Akhir: Musnah)',
                'Records Disposal (Final Action: Destroy / Disposal)'
              )
            : t(
                'Penyerahan Arsip Statis (Nasib Akhir: Permanen)',
                'Archival Transfer (Final Action: Permanent)'
              )
        }</div>
        <div><strong>${t('Jumlah Arsip:', 'Total Records:')}</strong> ${archives.length} ${t('nomor berkas', 'file numbers')} (${totalItems} ${t('item/berkas', 'items/files')})</div>
        <div><strong>${t('Kurun Waktu Arsip:', 'Record Time Span:')}</strong> ${escapeHtml(yearRange)}</div>
        <div><strong>${t('Unit Pengolah / Kearsipan:', 'Creating / Records Unit:')}</strong> ${escapeHtml(unitName)}</div>
      </div>
      <p>
        ${
          isMusnah
            ? t(
                'Pelaksanaan pemusnahan arsip dilakukan secara total sehingga fisik dan informasi arsip tidak dapat dikenali lagi, dengan disaksikan oleh pejabat/saksi yang menandatangani Berita Acara ini.',
                'The disposal of records has been carried out completely so that both physical media and recorded information are no longer recognizable, witnessed by the officials/witnesses signing this Certificate.'
              )
            : t(
                'Penyerahan arsip statis ini dilakukan dari Unit Kearsipan kepada Lembaga Kearsipan sesuai ketentuan peraturan perundang-undangan kearsipan yang berlaku.',
                'This transfer of permanent archival records is conducted from the Records Unit to the Archival Institution in accordance with applicable archival regulations.'
              )
        }
      </p>
      <p>
        ${t(
          'Demikian Berita Acara ini dibuat dengan sebenar-benarnya untuk dapat dipergunakan sebagaimana mestinya.',
          'This Certificate is hereby executed truthfully for official use as required.'
        )}
      </p>
    </div>

    <div class="sig-grid">
      <div class="sig-box">
        <div>${t('Mengetahui / Menyetujui,', 'Acknowledged / Approved by,')}</div>
        <div>${t('Pimpinan / Kepala', 'Head of')} ${escapeHtml(unitName)}</div>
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
        <div>${t('Saksi I (Unit Hukum / Pengawas)', 'Witness I (Legal / Audit Unit)')}</div>
        <div class="sig-space"></div>
        <div class="sig-line">( ........................................ )</div>
      </div>
      <div class="sig-box">
        <div>${t('Saksi II (Unit Kearsipan)', 'Witness II (Records Unit)')}</div>
        <div class="sig-space"></div>
        <div class="sig-line">( ........................................ )</div>
      </div>
    </div>
  </div>
</body>
</html>`
}

import type { AppLanguage, ArchiveLoanRecord } from '../../../../shared/types'
import { pickLang } from '../../utils/i18n'

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function formatDateDisplay(isoDate: string, lang: AppLanguage): string {
  if (!isoDate.trim()) return '—'
  const parsed = new Date(isoDate.length === 10 ? `${isoDate}T00:00:00` : isoDate)
  if (Number.isNaN(parsed.getTime())) return isoDate
  return parsed.toLocaleDateString(lang === 'en' ? 'en-US' : 'id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  })
}

export function buildArchiveOutCardPdfHtml(params: {
  loan: ArchiveLoanRecord
  institutionName: string
  unitName: string
  officerName: string
  city: string
  language?: AppLanguage
}): string {
  const { loan } = params
  const lang: AppLanguage = params.language ?? 'id'
  const t = (id: string, en: string): string => pickLang(lang, id, en)
  const locale = lang === 'en' ? 'en-US' : 'id-ID'

  const institution =
    params.institutionName.trim() || t('UNIT KEARSIPAN INSTANSI', 'INSTITUTIONAL RECORDS UNIT')
  const unitName = params.unitName.trim() || t('Unit Kearsipan', 'Records Unit')
  const officerName =
    params.officerName.trim() || '( ........................................ )'

  const today = new Date()
  const todayStr = today.toLocaleDateString(locale, {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  })
  const dateWithCity = params.city.trim() ? `${params.city.trim()}, ${todayStr}` : todayStr

  const slipNo = `BP-${String(loan.id).padStart(4, '0')}`
  const isReturned = loan.status === 'returned'
  const todayIso = today.toISOString().slice(0, 10)
  const isOverdue = !isReturned && Boolean(loan.dueDate) && loan.dueDate < todayIso

  const statusLabel = isReturned
    ? t('SUDAH DIKEMBALIKAN', 'RETURNED')
    : isOverdue
      ? t('TERLAMBAT', 'OVERDUE')
      : t('SEDANG DIPINJAM', 'CHECKED OUT')

  const statusStyle = isReturned
    ? 'background:#dcfce7;color:#166534;border:1px solid #86efac;'
    : isOverdue
      ? 'background:#ffe4e6;color:#9f1239;border:1px solid #fda4af;'
      : 'background:#fef3c7;color:#92400e;border:1px solid #fcd34d;'

  return `<!doctype html>
<html lang="${lang}">
<head>
  <meta charset="UTF-8" />
  <title>${t('Bon Pinjam Arsip Fisik', 'Physical Archive Out-Card')} — ${escapeHtml(slipNo)}</title>
  <style>
    @page {
      size: auto;
      margin: 12mm;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 0;
      font-family: 'Segoe UI', Arial, sans-serif;
      color: #0f172a;
      font-size: 10.5px;
      line-height: 1.45;
      background: #ffffff;
    }
    .card {
      max-width: 560px;
      margin: 0 auto;
      border: 2px solid #0f172a;
      border-radius: 6px;
      overflow: hidden;
    }
    .top-strip {
      background: #0f172a;
      color: #ffffff;
      padding: 8px 16px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 9.5px;
      letter-spacing: 0.6px;
      text-transform: uppercase;
      font-weight: 700;
    }
    .header {
      text-align: center;
      padding: 14px 18px 12px;
      border-bottom: 2px double #334155;
    }
    .header h1 {
      margin: 0;
      font-size: 14px;
      text-transform: uppercase;
      letter-spacing: 0.4px;
      color: #0f172a;
    }
    .header .unit {
      margin: 2px 0 0;
      font-size: 10.5px;
      color: #475569;
      font-weight: 600;
    }
    .doc-title-row {
      margin-top: 10px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
      padding-top: 8px;
      border-top: 1px dashed #cbd5e1;
      text-align: left;
    }
    .doc-title {
      font-size: 12px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.4px;
    }
    .doc-ref {
      font-family: 'Consolas', 'Courier New', monospace;
      font-size: 10px;
      color: #475569;
      margin-top: 2px;
    }
    .status-badge {
      display: inline-block;
      padding: 3px 9px;
      border-radius: 999px;
      font-size: 9px;
      font-weight: 700;
      letter-spacing: 0.4px;
      white-space: nowrap;
    }
    .section {
      padding: 12px 18px;
      border-bottom: 1px solid #e2e8f0;
    }
    .section-title {
      margin: 0 0 8px;
      font-size: 9.5px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      color: #047857;
    }
    table.info {
      width: 100%;
      border-collapse: collapse;
    }
    table.info td {
      padding: 4px 0;
      vertical-align: top;
    }
    table.info td.label {
      width: 36%;
      color: #475569;
      font-weight: 600;
      padding-right: 10px;
    }
    table.info td.val {
      color: #0f172a;
      font-weight: 500;
    }
    .mono {
      font-family: 'Consolas', 'Courier New', monospace;
      font-weight: 700;
    }
    .location-pill {
      display: inline-block;
      background: #f1f5f9;
      border: 1px solid #cbd5e1;
      border-radius: 4px;
      padding: 2px 7px;
      font-family: 'Consolas', 'Courier New', monospace;
      font-size: 10px;
      font-weight: 700;
      color: #1e293b;
    }
    .dates-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 10px;
      margin-top: 8px;
    }
    .date-box {
      border: 1px solid #cbd5e1;
      border-radius: 5px;
      padding: 7px 10px;
      background: #f8fafc;
    }
    .date-box .dt-label {
      font-size: 8.5px;
      text-transform: uppercase;
      letter-spacing: 0.4px;
      color: #64748b;
      font-weight: 700;
    }
    .date-box .dt-val {
      margin-top: 2px;
      font-size: 11px;
      font-weight: 700;
      color: #0f172a;
    }
    .notice-box {
      margin: 10px 18px 0;
      padding: 7px 10px;
      border: 1px dashed #94a3b8;
      border-radius: 5px;
      background: #f8fafc;
      font-size: 9px;
      color: #334155;
      text-align: center;
    }
    .signatures {
      padding: 16px 22px 18px;
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 24px;
      break-inside: avoid;
    }
    .sig-col {
      text-align: center;
      font-size: 10px;
    }
    .sig-role {
      font-weight: 600;
      color: #334155;
      margin-top: 2px;
    }
    .sig-space {
      height: 52px;
    }
    .sig-name {
      border-top: 1px solid #0f172a;
      padding-top: 4px;
      font-weight: 700;
      color: #0f172a;
    }
    .sig-sub {
      font-size: 8.5px;
      color: #64748b;
      margin-top: 2px;
    }
    .footer-meta {
      background: #f8fafc;
      border-top: 1px solid #e2e8f0;
      padding: 6px 16px;
      display: flex;
      justify-content: space-between;
      font-size: 8.5px;
      color: #64748b;
    }
  </style>
</head>
<body>
  <div class="card">
    <div class="top-strip">
      <span>${t('OUT-CARD • KARTU KENDALI PINJAM ARSIP', 'OUT-CARD • PHYSICAL ARCHIVE LOAN SLIP')}</span>
      <span>${escapeHtml(slipNo)}</span>
    </div>

    <div class="header">
      <h1>${escapeHtml(institution)}</h1>
      <div class="unit">${escapeHtml(unitName)}</div>
      <div class="doc-title-row">
        <div>
          <div class="doc-title">${t('BON PINJAM ARSIP FISIK', 'PHYSICAL ARCHIVE OUT-CARD')}</div>
          <div class="doc-ref">${t('Nomor Bukti', 'Slip Ref.')}: ${escapeHtml(slipNo)}</div>
        </div>
        <span class="status-badge" style="${statusStyle}">${escapeHtml(statusLabel)}</span>
      </div>
    </div>

    <div class="section">
      <div class="section-title">${t('1. Informasi Berkas Arsip', '1. Archive Record Details')}</div>
      <table class="info">
        <tr>
          <td class="label">${t('Nomor / Kode Arsip', 'Archive Code')}</td>
          <td class="val"><span class="mono">${escapeHtml(loan.archiveCodeSnapshot || '—')}</span></td>
        </tr>
        <tr>
          <td class="label">${t('Uraian Informasi Arsip', 'Record Description')}</td>
          <td class="val"><strong>${escapeHtml(loan.archiveDescSnapshot || '—')}</strong></td>
        </tr>
        <tr>
          <td class="label">${t('Lokasi Rak / Boks', 'Rack / Box Location')}</td>
          <td class="val">
            <span class="location-pill">${escapeHtml(loan.boxLocationSnapshot || t('Belum Ditentukan', 'Unassigned'))}</span>
          </td>
        </tr>
      </table>
    </div>

    <div class="section">
      <div class="section-title">${t('2. Informasi Peminjam & Jadwal', '2. Borrower & Loan Schedule')}</div>
      <table class="info">
        <tr>
          <td class="label">${t('Nama Peminjam', 'Borrower Name')}</td>
          <td class="val"><strong>${escapeHtml(loan.borrowerName || '—')}</strong></td>
        </tr>
        <tr>
          <td class="label">${t('Unit / Bagian', 'Unit / Department')}</td>
          <td class="val">${escapeHtml(loan.borrowerUnit || '—')}</td>
        </tr>
        <tr>
          <td class="label">${t('Kontak (HP / Email)', 'Contact (Phone / Email)')}</td>
          <td class="val">${escapeHtml(loan.borrowerContact || '—')}</td>
        </tr>
        <tr>
          <td class="label">${t('Keperluan Peminjaman', 'Purpose of Loan')}</td>
          <td class="val">${escapeHtml(loan.purpose || '—')}</td>
        </tr>
        ${
          loan.notes
            ? `<tr>
          <td class="label">${t('Catatan', 'Notes')}</td>
          <td class="val">${escapeHtml(loan.notes)}</td>
        </tr>`
            : ''
        }
      </table>

      <div class="dates-grid">
        <div class="date-box">
          <div class="dt-label">${t('Tanggal Pinjam', 'Loan Date')}</div>
          <div class="dt-val">${escapeHtml(formatDateDisplay(loan.loanDate, lang))}</div>
        </div>
        <div class="date-box">
          <div class="dt-label">${t('Jatuh Tempo Kembali', 'Due Date')}</div>
          <div class="dt-val">${escapeHtml(formatDateDisplay(loan.dueDate, lang))}</div>
        </div>
      </div>
      ${
        isReturned && loan.returnedAt
          ? `<div style="margin-top:8px;font-size:9.5px;color:#166534;font-weight:600;">
        ✓ ${t('Dikembalikan pada', 'Returned on')}: ${escapeHtml(formatDateDisplay(loan.returnedAt, lang))}
      </div>`
          : ''
      }
    </div>

    <div class="notice-box">
      ${t(
        'PETUNJUK OUT-CARD: Selipkan kartu ini di posisi boks/map arsip asal selama berkas fisik berada di tangan peminjam.',
        'OUT-CARD INSTRUCTION: Place this slip inside the original box/folder position while the physical record is checked out.'
      )}
    </div>

    <div class="signatures">
      <div class="sig-col">
        <div>&nbsp;</div>
        <div class="sig-role">${t('Peminjam,', 'Borrower,')}</div>
        <div class="sig-space"></div>
        <div class="sig-name">${escapeHtml(loan.borrowerName || '( ........................................ )')}</div>
        ${loan.borrowerUnit ? `<div class="sig-sub">${escapeHtml(loan.borrowerUnit)}</div>` : ''}
      </div>
      <div class="sig-col">
        <div>${escapeHtml(dateWithCity)}</div>
        <div class="sig-role">${t('Petugas Arsip / Arsiparis,', 'Archivist / Records Officer,')}</div>
        <div class="sig-space"></div>
        <div class="sig-name">${escapeHtml(officerName)}</div>
        <div class="sig-sub">${escapeHtml(unitName)}</div>
      </div>
    </div>

    <div class="footer-meta">
      <span>${t('Dicetak', 'Printed')}: ${escapeHtml(todayStr)}</span>
      <span>LA Studio • ${t('Bon Pinjam Arsip', 'Archive Out-Card')}</span>
    </div>
  </div>
</body>
</html>`
}

import type { AppLanguage, LibraryMemberRecord } from '../../../../shared/types'
import { buildCode39SvgString, sanitizeCode39Value } from '../../utils/barcode-svg'
import { pickLang } from '../../utils/i18n'

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function getMemberTypeLabel(memberType: string, language: AppLanguage): string {
  const normalized = memberType.trim().toLowerCase()
  if (normalized === 'siswa') return pickLang(language, 'Siswa', 'Student (School)')
  if (normalized === 'mahasiswa') return pickLang(language, 'Mahasiswa', 'University Student')
  if (normalized === 'guru') return pickLang(language, 'Guru', 'Teacher')
  if (normalized === 'dosen') return pickLang(language, 'Dosen', 'Lecturer')
  if (normalized === 'umum') return pickLang(language, 'Umum', 'General Public')
  return memberType.trim() || pickLang(language, 'Anggota', 'Member')
}

export function buildMemberCardsPdfHtml(params: {
  members: LibraryMemberRecord[]
  institutionName: string
  institutionLogoDataUrl?: string
  city?: string
  language?: AppLanguage
}): string {
  const language: AppLanguage = params.language ?? 'id'
  const t = (id: string, en: string): string => pickLang(language, id, en)
  const institution =
    params.institutionName.trim() || t('PERPUSTAKAAN', 'LIBRARY')
  const city = params.city?.trim() || ''
  const issueDate = new Date().toLocaleDateString(language === 'en' ? 'en-US' : 'id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  })
  const footerDate = city ? `${city}, ${issueDate}` : issueDate
  const logoHtml = params.institutionLogoDataUrl?.trim()
    ? `<img src="${escapeHtml(params.institutionLogoDataUrl.trim())}" alt="Logo" class="inst-logo" />`
    : `<div class="inst-monogram">${escapeHtml(institution.slice(0, 2).toUpperCase())}</div>`

  const cardsHtml = params.members
    .map((member) => {
      const safeCode = sanitizeCode39Value(member.memberCode || `MBR${member.id}`)
      const barcodeSvg = buildCode39SvgString(safeCode, {
        height: 26,
        narrowWidth: 1.15
      })
      const typeLabel = getMemberTypeLabel(member.memberType, language)
      const dept = member.departmentOrClass.trim() || '—'
      const initials = member.fullName
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() ?? '')
        .join('') || 'M'

      return `
        <div class="card">
          <div class="card-header">
            <div class="header-left">
              ${logoHtml}
              <div class="header-text">
                <div class="card-kicker">${t('KARTU ANGGOTA PERPUSTAKAAN', 'LIBRARY MEMBER CARD')}</div>
                <div class="inst-name">${escapeHtml(institution)}</div>
              </div>
            </div>
            <div class="type-pill">${escapeHtml(typeLabel)}</div>
          </div>

          <div class="card-body">
            <div class="avatar-box">${escapeHtml(initials)}</div>
            <div class="member-info">
              <div class="member-name">${escapeHtml(member.fullName)}</div>
              <div class="info-row">
                <span class="info-label">${t('ID Anggota', 'Member ID')}</span>
                <span class="info-value mono">${escapeHtml(member.memberCode)}</span>
              </div>
              <div class="info-row">
                <span class="info-label">${t('Kelas / Unit', 'Class / Dept')}</span>
                <span class="info-value">${escapeHtml(dept)}</span>
              </div>
            </div>
          </div>

          <div class="card-barcode">
            <div class="barcode-svg">${barcodeSvg}</div>
            <div class="barcode-footer">
              <span class="barcode-code mono">${escapeHtml(safeCode)}</span>
              <span class="issue-date">${escapeHtml(footerDate)}</span>
            </div>
          </div>
        </div>
      `
    })
    .join('')

  return `<!doctype html>
<html lang="${language}">
<head>
  <meta charset="UTF-8" />
  <title>${t('Kartu Anggota Perpustakaan — LA Studio', 'Library Member Cards — LA Studio')}</title>
  <style>
    @page {
      size: A4 portrait;
      margin: 10mm;
    }
    * {
      box-sizing: border-box;
    }
    body {
      margin: 0;
      padding: 0;
      font-family: 'Segoe UI', Arial, sans-serif;
      color: #0f172a;
      background: #ffffff;
    }
    .sheet-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 6mm;
      padding-bottom: 2.5mm;
      border-bottom: 1px solid #e2d9c5;
      font-size: 9px;
      color: #64748b;
    }
    .sheet-title {
      font-weight: 700;
      color: #171614;
      font-size: 10px;
      text-transform: uppercase;
      letter-spacing: 0.4px;
    }
    .grid {
      display: grid;
      grid-template-columns: repeat(2, 85.6mm);
      gap: 6mm 8mm;
      justify-content: center;
    }
    .card {
      width: 85.6mm;
      height: 54mm;
      border: 0.6pt dashed #94a3b8;
      border-radius: 3mm;
      background: #ffffff;
      overflow: hidden;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      break-inside: avoid;
      page-break-inside: avoid;
    }
    .card-header {
      background: linear-gradient(135deg, #1f1b14 0%, #3a2f1d 100%);
      color: #faf8f3;
      padding: 2.8mm 3.5mm;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 2mm;
      border-bottom: 1.5pt solid #c89d47;
    }
    .header-left {
      display: flex;
      align-items: center;
      gap: 2.2mm;
      min-width: 0;
      flex: 1;
    }
    .inst-logo {
      width: 7.5mm;
      height: 7.5mm;
      object-fit: contain;
      border-radius: 1.4mm;
      background: #ffffff;
      padding: 0.5mm;
      flex-shrink: 0;
    }
    .inst-monogram {
      width: 7.5mm;
      height: 7.5mm;
      border-radius: 1.4mm;
      background: #9a742b;
      color: #ffffff;
      font-weight: 800;
      font-size: 8.5px;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    .header-text {
      min-width: 0;
    }
    .card-kicker {
      font-size: 6.2px;
      font-weight: 700;
      letter-spacing: 0.6px;
      color: #e5c886;
      text-transform: uppercase;
    }
    .inst-name {
      font-size: 8.2px;
      font-weight: 700;
      color: #ffffff;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      max-width: 46mm;
    }
    .type-pill {
      font-size: 6.5px;
      font-weight: 700;
      padding: 0.9mm 2mm;
      border-radius: 999px;
      background: rgba(214, 180, 108, 0.22);
      border: 0.5pt solid rgba(229, 200, 134, 0.55);
      color: #f6eed9;
      white-space: nowrap;
      flex-shrink: 0;
    }
    .card-body {
      padding: 2.8mm 3.5mm 1.5mm;
      display: flex;
      align-items: center;
      gap: 3mm;
      flex: 1;
    }
    .avatar-box {
      width: 11.5mm;
      height: 13.5mm;
      border-radius: 1.8mm;
      background: #f6eed9;
      border: 0.7pt solid #d6b46c;
      color: #7f5e1f;
      font-size: 11px;
      font-weight: 800;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    .member-info {
      flex: 1;
      min-width: 0;
    }
    .member-name {
      font-size: 10.5px;
      font-weight: 800;
      color: #171614;
      margin-bottom: 1.2mm;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .info-row {
      display: flex;
      align-items: baseline;
      gap: 1.5mm;
      font-size: 7.5px;
      line-height: 1.35;
    }
    .info-label {
      color: #6e6656;
      width: 15.5mm;
      flex-shrink: 0;
    }
    .info-value {
      color: #171614;
      font-weight: 600;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .mono {
      font-family: 'Consolas', 'Courier New', monospace;
    }
    .card-barcode {
      padding: 1mm 3.5mm 2.2mm;
      border-top: 0.5pt solid #e2d9c5;
      background: #faf8f3;
    }
    .barcode-svg {
      height: 7.2mm;
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
    }
    .barcode-svg svg {
      max-height: 7.2mm;
      width: 100%;
    }
    .barcode-footer {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-top: 0.7mm;
      font-size: 6.5px;
      color: #64748b;
    }
    .barcode-code {
      font-weight: 700;
      color: #171614;
      letter-spacing: 0.8px;
    }
    .issue-date {
      font-size: 6px;
    }
  </style>
</head>
<body>
  <div class="sheet-header">
    <span class="sheet-title">${t('Lembar Cetak Kartu Anggota (CR80 — 85.6 × 54 mm)', 'Member Card Print Sheet (CR80 — 85.6 × 54 mm)')}</span>
    <span>${escapeHtml(institution)} • ${params.members.length} ${t('kartu', 'cards')}</span>
  </div>
  <div class="grid">
    ${cardsHtml}
  </div>
</body>
</html>`
}

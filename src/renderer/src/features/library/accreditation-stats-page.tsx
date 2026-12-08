import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  AlertCircle,
  BarChart3,
  BookMarked,
  Calendar,
  CheckCircle2,
  FileText,
  Layers,
  Percent,
  RefreshCw,
  X
} from 'lucide-react'
import type { AppLanguage, BookRecord } from '../../../../shared/types'
import { useAppStore } from '../../stores/use-app-store'
import { cn } from '../../utils/cn'
import { pickLang, useLang } from '../../utils/i18n'

interface DdcClassDefinition {
  digit: string
  code: string
  idLabel: string
  enLabel: string
  color: string
}

const DDC_MAIN_CLASSES: DdcClassDefinition[] = [
  {
    digit: '0',
    code: '000',
    idLabel: 'Karya Umum & Ilmu Komputer',
    enLabel: 'Computer Science, Information & General Works',
    color: '#334155'
  },
  {
    digit: '1',
    code: '100',
    idLabel: 'Filsafat & Psikologi',
    enLabel: 'Philosophy & Psychology',
    color: '#7c3aed'
  },
  {
    digit: '2',
    code: '200',
    idLabel: 'Agama',
    enLabel: 'Religion',
    color: '#059669'
  },
  {
    digit: '3',
    code: '300',
    idLabel: 'Ilmu Sosial',
    enLabel: 'Social Sciences',
    color: '#2563eb'
  },
  {
    digit: '4',
    code: '400',
    idLabel: 'Bahasa',
    enLabel: 'Language',
    color: '#0891b2'
  },
  {
    digit: '5',
    code: '500',
    idLabel: 'Sains & Matematika',
    enLabel: 'Science & Mathematics',
    color: '#16a34a'
  },
  {
    digit: '6',
    code: '600',
    idLabel: 'Teknologi & Ilmu Terapan',
    enLabel: 'Technology & Applied Sciences',
    color: '#ea580c'
  },
  {
    digit: '7',
    code: '700',
    idLabel: 'Seni & Rekreasi',
    enLabel: 'Arts & Recreation',
    color: '#db2777'
  },
  {
    digit: '8',
    code: '800',
    idLabel: 'Kesusastraan',
    enLabel: 'Literature',
    color: '#ca8a04'
  },
  {
    digit: '9',
    code: '900',
    idLabel: 'Sejarah & Geografi',
    enLabel: 'History & Geography',
    color: '#991b1b'
  }
]

interface DdcBucketStat {
  code: string
  label: string
  color: string
  titles: number
  copies: number
  titleSharePct: number
  copySharePct: number
}

interface DecadeBucketStat {
  key: string
  label: string
  titles: number
  copies: number
  titleSharePct: number
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function extractDdcMainDigit(book: BookRecord): string | null {
  const candidates = [book.ddcClass, book.callNumber]
  for (const raw of candidates) {
    const trimmed = (raw || '').trim()
    if (!trimmed) continue
    const match = trimmed.match(/\b([0-9])\d{1,2}/)
    if (match) return match[1]
    const upper = trimmed.toUpperCase()
    if (upper === 'F' || upper.startsWith('F ')) return '8'
    if (upper === 'R' || upper.startsWith('R ')) return '0'
  }
  return null
}

function extractPublishYear(raw: string): number | null {
  const match = (raw || '').match(/\b(1[89]\d{2}|20\d{2})\b/)
  if (!match) return null
  const num = Number(match[1])
  return Number.isFinite(num) ? num : null
}

function buildAccreditationReportPdfHtml(params: {
  language: AppLanguage
  institutionName: string
  institutionLogoDataUrl?: string
  officerName?: string
  officerRole?: string
  officerId?: string
  city?: string
  totalTitles: number
  totalCopies: number
  copiesPerTitleRatio: number
  isbnCompleteCount: number
  isbnCompletePct: number
  ddcCompleteCount: number
  ddcCompletePct: number
  ddcStats: DdcBucketStat[]
  unclassifiedStat: DdcBucketStat | null
  decadeStats: DecadeBucketStat[]
}): string {
  const lang = params.language
  const t = (id: string, en: string): string => pickLang(lang, id, en)
  const institution = params.institutionName.trim() || t('PERPUSTAKAAN', 'LIBRARY')
  const todayStr = new Date().toLocaleDateString(lang === 'en' ? 'en-US' : 'id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  })
  const dateWithCity = params.city?.trim() ? `${params.city.trim()}, ${todayStr}` : todayStr
  const officerRole =
    params.officerRole?.trim() || t('Pustakawan / Penanggung Jawab', 'Librarian / Person in Charge')
  const officerName = params.officerName?.trim() || '( ........................................ )'
  const officerIdLine = params.officerId?.trim()
    ? `<div style="font-size:8.5px;color:#475569;margin-top:2px;">${t('NIP/ID:', 'Employee ID:')} ${escapeHtml(params.officerId.trim())}</div>`
    : ''

  const logoHtml = params.institutionLogoDataUrl?.trim()
    ? `<img src="${escapeHtml(params.institutionLogoDataUrl.trim())}" alt="Logo" style="width:42px;height:42px;object-fit:contain;margin-right:10px;" />`
    : ''

  const allDdcRows = params.unclassifiedStat
    ? [...params.ddcStats, params.unclassifiedStat]
    : params.ddcStats

  const ddcRowsHtml = allDdcRows
    .map(
      (row) => `
      <tr>
        <td class="center mono"><strong>${escapeHtml(row.code)}</strong></td>
        <td>
          <span class="dot" style="background:${row.color};"></span>
          ${escapeHtml(row.label)}
        </td>
        <td class="right mono">${row.titles.toLocaleString(lang === 'en' ? 'en-US' : 'id-ID')}</td>
        <td class="right mono">${row.copies.toLocaleString(lang === 'en' ? 'en-US' : 'id-ID')}</td>
        <td class="right mono">${row.titleSharePct.toFixed(1)}%</td>
        <td class="right mono">${row.copySharePct.toFixed(1)}%</td>
      </tr>
    `
    )
    .join('')

  const decadeRowsHtml = params.decadeStats
    .map(
      (d) => `
      <tr>
        <td><strong>${escapeHtml(d.label)}</strong></td>
        <td class="right mono">${d.titles.toLocaleString(lang === 'en' ? 'en-US' : 'id-ID')}</td>
        <td class="right mono">${d.copies.toLocaleString(lang === 'en' ? 'en-US' : 'id-ID')}</td>
        <td class="right mono">${d.titleSharePct.toFixed(1)}%</td>
      </tr>
    `
    )
    .join('')

  return `<!doctype html>
<html lang="${lang}">
<head>
  <meta charset="UTF-8" />
  <title>${t('Laporan Statistik Akreditasi Koleksi — LA Studio', 'Collection Accreditation Statistics Report — LA Studio')}</title>
  <style>
    @page { size: A4 portrait; margin: 14mm; }
    * { box-sizing: border-box; }
    body { margin: 0; padding: 0; font-family: 'Segoe UI', Arial, sans-serif; color: #0f172a; font-size: 10px; }
    .header { display: flex; align-items: center; justify-content: center; border-bottom: 2px solid #0f172a; padding-bottom: 10px; margin-bottom: 14px; text-align: center; }
    .header h1 { margin: 0; font-size: 14.5px; text-transform: uppercase; letter-spacing: 0.4px; }
    .header h2 { margin: 3px 0 0; font-size: 11.5px; font-weight: 600; color: #334155; }
    .meta { display: flex; justify-content: space-between; margin-bottom: 12px; font-size: 9px; color: #475569; }
    .kpi-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-bottom: 16px; }
    .kpi-card { border: 1px solid #cbd5e1; border-radius: 6px; padding: 9px; background: #f8fafc; }
    .kpi-label { font-size: 8px; text-transform: uppercase; color: #64748b; font-weight: 700; }
    .kpi-val { font-size: 16px; font-weight: 800; margin-top: 3px; font-family: 'Consolas', monospace; color: #0f172a; }
    .kpi-sub { font-size: 8px; color: #64748b; margin-top: 2px; }
    .section-title { font-size: 11px; font-weight: 700; margin: 14px 0 6px; color: #0f172a; border-left: 3px solid #9a742b; padding-left: 7px; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 10px; }
    th, td { border: 1px solid #cbd5e1; padding: 5px 7px; }
    th { background: #f1f5f9; font-size: 8.5px; text-transform: uppercase; color: #1e293b; }
    tfoot td { background: #f8fafc; font-weight: 700; }
    .center { text-align: center; }
    .right { text-align: right; }
    .mono { font-family: 'Consolas', 'Courier New', monospace; }
    .dot { display: inline-block; width: 8px; height: 8px; border-radius: 2px; margin-right: 6px; vertical-align: middle; }
    .signatures { margin-top: 26px; display: flex; justify-content: space-between; padding: 0 32px; break-inside: avoid; }
    .sig-box { text-align: center; width: 210px; font-size: 9.5px; }
    .sig-space { height: 52px; }
    .sig-line { border-top: 1px solid #334155; padding-top: 4px; font-weight: 700; }
  </style>
</head>
<body>
  <div class="header">
    ${logoHtml}
    <div>
      <h1>${t('LAPORAN STATISTIK AKREDITASI KOLEKSI PERPUSTAKAAN', 'LIBRARY COLLECTION ACCREDITATION STATISTICS REPORT')}</h1>
      <h2>${escapeHtml(institution)}</h2>
    </div>
  </div>

  <div class="meta">
    <div>${t('Standar Klasifikasi:', 'Classification Standard:')} <strong>DDC (000–900)</strong></div>
    <div>${t('Tanggal Cetak:', 'Print Date:')} ${escapeHtml(todayStr)} • LA Studio</div>
  </div>

  <div class="kpi-grid">
    <div class="kpi-card">
      <div class="kpi-label">${t('Total Judul', 'Total Titles')}</div>
      <div class="kpi-val">${params.totalTitles.toLocaleString(lang === 'en' ? 'en-US' : 'id-ID')}</div>
      <div class="kpi-sub">${t('Entri bibliografi unik', 'Unique catalog entries')}</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">${t('Total Eksemplar', 'Total Copies')}</div>
      <div class="kpi-val">${params.totalCopies.toLocaleString(lang === 'en' ? 'en-US' : 'id-ID')}</div>
      <div class="kpi-sub">${t('Akumulasi eksemplar fisik', 'Total physical copies')}</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">${t('Rasio Eks / Judul', 'Copies / Title Ratio')}</div>
      <div class="kpi-val">${params.copiesPerTitleRatio.toFixed(2)}</div>
      <div class="kpi-sub">${t('Rata-rata eksemplar per judul', 'Average copies per title')}</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">${t('Kelengkapan ISBN & DDC', 'ISBN & DDC Completeness')}</div>
      <div class="kpi-val">${params.ddcCompletePct.toFixed(0)}% / ${params.isbnCompletePct.toFixed(0)}%</div>
      <div class="kpi-sub">DDC: ${params.ddcCompleteCount} • ISBN: ${params.isbnCompleteCount}</div>
    </div>
  </div>

  <div class="section-title">${t('1. Distribusi Koleksi Berdasarkan 10 Kelas Utama DDC (000–900)', '1. Collection Distribution Across 10 Main DDC Classes (000–900)')}</div>
  <table>
    <thead>
      <tr>
        <th style="width:65px;">${t('Kelas', 'Class')}</th>
        <th>${t('Bidang Subjek DDC', 'DDC Subject Area')}</th>
        <th style="width:72px;" class="right">${t('Judul', 'Titles')}</th>
        <th style="width:82px;" class="right">${t('Eksemplar', 'Copies')}</th>
        <th style="width:72px;" class="right">${t('% Judul', '% Titles')}</th>
        <th style="width:78px;" class="right">${t('% Eks', '% Copies')}</th>
      </tr>
    </thead>
    <tbody>
      ${ddcRowsHtml}
    </tbody>
    <tfoot>
      <tr>
        <td colspan="2">${t('TOTAL KOLEKSI', 'TOTAL COLLECTION')}</td>
        <td class="right mono">${params.totalTitles.toLocaleString(lang === 'en' ? 'en-US' : 'id-ID')}</td>
        <td class="right mono">${params.totalCopies.toLocaleString(lang === 'en' ? 'en-US' : 'id-ID')}</td>
        <td class="right mono">100.0%</td>
        <td class="right mono">100.0%</td>
      </tr>
    </tfoot>
  </table>

  <div class="section-title">${t('2. Distribusi Tahun / Dekade Terbit Koleksi', '2. Collection Distribution by Publication Period')}</div>
  <table>
    <thead>
      <tr>
        <th>${t('Periode Tahun Terbit', 'Publication Period')}</th>
        <th style="width:90px;" class="right">${t('Judul', 'Titles')}</th>
        <th style="width:95px;" class="right">${t('Eksemplar', 'Copies')}</th>
        <th style="width:85px;" class="right">${t('Persentase', 'Share %')}</th>
      </tr>
    </thead>
    <tbody>
      ${decadeRowsHtml}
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

export function AccreditationStatsPage(): React.JSX.Element {
  const { lang, tr } = useLang()
  const { settings } = useAppStore()

  const [books, setBooks] = useState<BookRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [metricMode, setMetricMode] = useState<'titles' | 'copies'>('titles')
  const [exportingPdf, setExportingPdf] = useState(false)
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const showNotice = useCallback((type: 'success' | 'error', text: string) => {
    setNotice({ type, text })
    window.setTimeout(() => setNotice(null), 4500)
  }, [])

  const loadBooks = useCallback(async () => {
    setLoading(true)
    const res = await window.laStudio.library.listBooks()
    if (res.success && res.data) {
      setBooks(res.data)
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    void loadBooks()
  }, [loadBooks])

  const stats = useMemo(() => {
    const totalTitles = books.length
    let totalCopies = 0
    let isbnCompleteCount = 0
    let ddcCompleteCount = 0

    const ddcCounts: Record<string, { titles: number; copies: number }> = {}
    for (const def of DDC_MAIN_CLASSES) {
      ddcCounts[def.digit] = { titles: 0, copies: 0 }
    }
    let unclassifiedTitles = 0
    let unclassifiedCopies = 0

    const decadeCounts: Record<string, { titles: number; copies: number }> = {
      pre1990: { titles: 0, copies: 0 },
      d1990s: { titles: 0, copies: 0 },
      d2000s: { titles: 0, copies: 0 },
      d2010s: { titles: 0, copies: 0 },
      d2020s: { titles: 0, copies: 0 },
      unknown: { titles: 0, copies: 0 }
    }

    for (const book of books) {
      const copies = Math.max(1, Number(book.copies) || 1)
      totalCopies += copies

      if (book.isbn && book.isbn.trim().length > 0) {
        isbnCompleteCount += 1
      }

      const ddcDigit = extractDdcMainDigit(book)
      if (ddcDigit && ddcCounts[ddcDigit]) {
        ddcCompleteCount += 1
        ddcCounts[ddcDigit].titles += 1
        ddcCounts[ddcDigit].copies += copies
      } else {
        unclassifiedTitles += 1
        unclassifiedCopies += copies
      }

      const year = extractPublishYear(book.publishYear)
      if (year === null) {
        decadeCounts.unknown.titles += 1
        decadeCounts.unknown.copies += copies
      } else if (year < 1990) {
        decadeCounts.pre1990.titles += 1
        decadeCounts.pre1990.copies += copies
      } else if (year < 2000) {
        decadeCounts.d1990s.titles += 1
        decadeCounts.d1990s.copies += copies
      } else if (year < 2010) {
        decadeCounts.d2000s.titles += 1
        decadeCounts.d2000s.copies += copies
      } else if (year < 2020) {
        decadeCounts.d2010s.titles += 1
        decadeCounts.d2010s.copies += copies
      } else {
        decadeCounts.d2020s.titles += 1
        decadeCounts.d2020s.copies += copies
      }
    }

    const copiesPerTitleRatio = totalTitles > 0 ? totalCopies / totalTitles : 0
    const isbnCompletePct = totalTitles > 0 ? (isbnCompleteCount / totalTitles) * 100 : 0
    const ddcCompletePct = totalTitles > 0 ? (ddcCompleteCount / totalTitles) * 100 : 0

    const ddcStats: DdcBucketStat[] = DDC_MAIN_CLASSES.map((def) => {
      const entry = ddcCounts[def.digit]
      return {
        code: def.code,
        label: pickLang(lang, def.idLabel, def.enLabel),
        color: def.color,
        titles: entry.titles,
        copies: entry.copies,
        titleSharePct: totalTitles > 0 ? (entry.titles / totalTitles) * 100 : 0,
        copySharePct: totalCopies > 0 ? (entry.copies / totalCopies) * 100 : 0
      }
    })

    const unclassifiedStat: DdcBucketStat | null =
      unclassifiedTitles > 0
        ? {
            code: '—',
            label: pickLang(lang, 'Belum Terklasifikasi DDC', 'Unclassified DDC'),
            color: '#64748b',
            titles: unclassifiedTitles,
            copies: unclassifiedCopies,
            titleSharePct: totalTitles > 0 ? (unclassifiedTitles / totalTitles) * 100 : 0,
            copySharePct: totalCopies > 0 ? (unclassifiedCopies / totalCopies) * 100 : 0
          }
        : null

    const decadeDefs: Array<{ key: string; idLabel: string; enLabel: string }> = [
      { key: 'd2020s', idLabel: '2020 – Sekarang (Mutakhir)', enLabel: '2020 – Present (Recent)' },
      { key: 'd2010s', idLabel: '2010 – 2019', enLabel: '2010 – 2019' },
      { key: 'd2000s', idLabel: '2000 – 2009', enLabel: '2000 – 2009' },
      { key: 'd1990s', idLabel: '1990 – 1999', enLabel: '1990 – 1999' },
      { key: 'pre1990', idLabel: 'Sebelum 1990', enLabel: 'Before 1990' },
      { key: 'unknown', idLabel: 'Tahun Tidak Tercatat', enLabel: 'Year Not Recorded' }
    ]

    const decadeStats: DecadeBucketStat[] = decadeDefs.map((d) => {
      const entry = decadeCounts[d.key]
      return {
        key: d.key,
        label: pickLang(lang, d.idLabel, d.enLabel),
        titles: entry.titles,
        copies: entry.copies,
        titleSharePct: totalTitles > 0 ? (entry.titles / totalTitles) * 100 : 0
      }
    })

    const maxDdcTitles = Math.max(1, ...ddcStats.map((r) => r.titles), unclassifiedTitles)
    const maxDdcCopies = Math.max(1, ...ddcStats.map((r) => r.copies), unclassifiedCopies)
    const maxDecadeTitles = Math.max(1, ...decadeStats.map((r) => r.titles))

    return {
      totalTitles,
      totalCopies,
      copiesPerTitleRatio,
      isbnCompleteCount,
      isbnCompletePct,
      ddcCompleteCount,
      ddcCompletePct,
      ddcStats,
      unclassifiedStat,
      decadeStats,
      maxDdcTitles,
      maxDdcCopies,
      maxDecadeTitles
    }
  }, [books, lang])

  const handleExportPdf = async (): Promise<void> => {
    setExportingPdf(true)
    const institutionName =
      settings.profile.institutionName.trim() ||
      settings.institutionName.trim() ||
      tr('Perpustakaan', 'Library')

    const html = buildAccreditationReportPdfHtml({
      language: lang,
      institutionName,
      institutionLogoDataUrl: settings.profile.institutionLogoDataUrl || undefined,
      officerName: settings.profile.fullName || undefined,
      officerRole: settings.profile.roleTitle || undefined,
      officerId: settings.profile.employeeId || undefined,
      city: settings.profile.city || undefined,
      totalTitles: stats.totalTitles,
      totalCopies: stats.totalCopies,
      copiesPerTitleRatio: stats.copiesPerTitleRatio,
      isbnCompleteCount: stats.isbnCompleteCount,
      isbnCompletePct: stats.isbnCompletePct,
      ddcCompleteCount: stats.ddcCompleteCount,
      ddcCompletePct: stats.ddcCompletePct,
      ddcStats: stats.ddcStats,
      unclassifiedStat: stats.unclassifiedStat,
      decadeStats: stats.decadeStats
    })

    const today = new Date().toISOString().slice(0, 10)
    const res = await window.laStudio.system.exportPdf({
      html,
      defaultFileName: `statistik-akreditasi-ddc-${today}.pdf`,
      landscape: false,
      preferCssPageSize: true
    })
    setExportingPdf(false)

    if (res.success && res.data) {
      showNotice(
        'success',
        tr(
          `Laporan Statistik Akreditasi PDF disimpan di ${res.data.filePath}`,
          `Accreditation Statistics PDF report saved to ${res.data.filePath}`
        )
      )
    } else if (res.message) {
      showNotice('error', res.message)
    }
  }

  const allDdcDisplayRows = stats.unclassifiedStat
    ? [...stats.ddcStats, stats.unclassifiedStat]
    : stats.ddcStats

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      {/* Notice Toast */}
      {notice && (
        <div
          className={cn(
            'flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm font-medium',
            notice.type === 'success'
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
              : 'border-[var(--la-danger)]/40 bg-[var(--la-danger-soft)] text-[var(--la-danger)]'
          )}
        >
          <div className="flex items-center gap-2">
            {notice.type === 'success' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0" />
            )}
            <span>{notice.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="rounded p-1 opacity-70 hover:opacity-100"
            aria-label={tr('Tutup notifikasi', 'Dismiss notification')}
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Action Header Bar */}
      <div className="la-panel flex flex-wrap items-center justify-between gap-3 rounded-xl p-4">
        <div>
          <h2 className="text-sm font-bold text-[var(--la-ink)]">
            {tr(
              'Ringkasan Statistik Akreditasi Koleksi (DDC 000–900)',
              'Collection Accreditation Statistics Summary (DDC 000–900)'
            )}
          </h2>
          <p className="text-xs text-[var(--la-ink-muted)]">
            {tr(
              'Dihitung otomatis secara lokal dari seluruh entri Katalog Buku aktif untuk pelaporan akreditasi.',
              'Computed automatically offline from your active Book Catalog for accreditation reporting.'
            )}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void loadBooks()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--la-border)] bg-[var(--la-surface-subtle)] px-3 py-2 text-xs font-semibold text-[var(--la-ink-secondary)] hover:border-[var(--la-border-strong)] disabled:opacity-50"
          >
            <RefreshCw className={cn('h-3.5 w-3.5', loading && 'animate-spin')} />
            <span>{tr('Muat Ulang', 'Refresh')}</span>
          </button>

          <button
            type="button"
            onClick={() => void handleExportPdf()}
            disabled={exportingPdf || loading}
            className="la-btn-3d inline-flex items-center gap-2 rounded-lg bg-[var(--la-accent)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--la-accent-hover)] disabled:opacity-50"
          >
            <FileText className="h-4 w-4" />
            <span>
              {exportingPdf
                ? tr('Membuat Laporan PDF...', 'Generating PDF Report...')
                : tr(
                    'Cetak Laporan Statistik Akreditasi (PDF)',
                    'Print Accreditation Statistics Report (PDF)'
                  )}
            </span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="la-panel rounded-xl p-4">
          <div className="flex items-center justify-between text-xs font-medium text-[var(--la-ink-muted)]">
            <span>{tr('Total Judul', 'Total Titles')}</span>
            <BookMarked className="h-4 w-4 text-[var(--la-library)]" />
          </div>
          <div className="mt-2 text-2xl font-bold tabular-nums text-[var(--la-ink)]">
            {stats.totalTitles.toLocaleString(lang === 'en' ? 'en-US' : 'id-ID')}
          </div>
          <div className="mt-1 text-[11px] text-[var(--la-ink-muted)]">
            {tr('Judul buku unik di katalog', 'Unique titles in catalog')}
          </div>
        </div>

        <div className="la-panel rounded-xl p-4">
          <div className="flex items-center justify-between text-xs font-medium text-[var(--la-ink-muted)]">
            <span>{tr('Total Eksemplar', 'Total Copies')}</span>
            <Layers className="h-4 w-4 text-[var(--la-accent)]" />
          </div>
          <div className="mt-2 text-2xl font-bold tabular-nums text-[var(--la-ink)]">
            {stats.totalCopies.toLocaleString(lang === 'en' ? 'en-US' : 'id-ID')}
          </div>
          <div className="mt-1 text-[11px] text-[var(--la-ink-muted)]">
            {tr('Total eksemplar fisik tercatat', 'Total physical copies recorded')}
          </div>
        </div>

        <div className="la-panel rounded-xl p-4">
          <div className="flex items-center justify-between text-xs font-medium text-[var(--la-ink-muted)]">
            <span>{tr('Rasio Eks / Judul', 'Copies / Title Ratio')}</span>
            <BarChart3 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="mt-2 text-2xl font-bold tabular-nums text-[var(--la-ink)]">
            {stats.copiesPerTitleRatio.toFixed(2)}
          </div>
          <div className="mt-1 text-[11px] text-[var(--la-ink-muted)]">
            {tr('Rata-rata eksemplar per judul', 'Average copies per title')}
          </div>
        </div>

        <div className="la-panel rounded-xl p-4">
          <div className="flex items-center justify-between text-xs font-medium text-[var(--la-ink-muted)]">
            <span>{tr('Kelengkapan ISBN & DDC', 'ISBN & DDC Completeness')}</span>
            <Percent className="h-4 w-4 text-blue-600 dark:text-blue-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold tabular-nums text-[var(--la-ink)]">
              {stats.ddcCompletePct.toFixed(0)}%
            </span>
            <span className="text-xs font-semibold text-[var(--la-ink-muted)]">DDC</span>
            <span className="text-[var(--la-border-strong)]">•</span>
            <span className="text-lg font-bold tabular-nums text-[var(--la-accent)]">
              {stats.isbnCompletePct.toFixed(0)}%
            </span>
            <span className="text-xs font-semibold text-[var(--la-ink-muted)]">ISBN</span>
          </div>
          <div className="mt-1 text-[11px] text-[var(--la-ink-muted)]">
            {tr(
              `${stats.ddcCompleteCount} ber-DDC • ${stats.isbnCompleteCount} ber-ISBN`,
              `${stats.ddcCompleteCount} with DDC • ${stats.isbnCompleteCount} with ISBN`
            )}
          </div>
        </div>
      </div>

      {/* Main Content Grid: DDC Chart + Publication Decade Distribution */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* 10 Main DDC Classes Pure-CSS Horizontal Bar Chart */}
        <div className="la-panel rounded-xl p-5 lg:col-span-8">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-[var(--la-ink)]">
                {tr(
                  'Distribusi 10 Kelas Utama DDC (000–900)',
                  '10 Main DDC Classes Distribution (000–900)'
                )}
              </h3>
              <p className="text-xs text-[var(--la-ink-muted)]">
                {tr(
                  'Proporsi koleksi per bidang subjek berdasarkan kelas DDC atau Nomor Panggil.',
                  'Collection balance per subject area derived from DDC class or Call Number.'
                )}
              </p>
            </div>

            <div className="inline-flex rounded-lg border border-[var(--la-border)] bg-[var(--la-surface-subtle)] p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setMetricMode('titles')}
                className={cn(
                  'rounded-md px-2.5 py-1 font-semibold transition-colors',
                  metricMode === 'titles'
                    ? 'bg-[var(--la-surface)] text-[var(--la-ink)] shadow-sm'
                    : 'text-[var(--la-ink-muted)]'
                )}
              >
                {tr('Judul', 'Titles')}
              </button>
              <button
                type="button"
                onClick={() => setMetricMode('copies')}
                className={cn(
                  'rounded-md px-2.5 py-1 font-semibold transition-colors',
                  metricMode === 'copies'
                    ? 'bg-[var(--la-surface)] text-[var(--la-ink)] shadow-sm'
                    : 'text-[var(--la-ink-muted)]'
                )}
              >
                {tr('Eksemplar', 'Copies')}
              </button>
            </div>
          </div>

          {loading ? (
            <div className="py-12 text-center text-sm text-[var(--la-ink-muted)]">
              {tr('Menghitung statistik koleksi...', 'Computing collection statistics...')}
            </div>
          ) : stats.totalTitles === 0 ? (
            <div className="rounded-xl border border-dashed border-[var(--la-border)] py-12 text-center text-sm text-[var(--la-ink-muted)]">
              {tr(
                'Katalog buku masih kosong. Tambahkan buku di Katalog Cepat untuk melihat grafik statistik DDC.',
                'Book catalog is empty. Add books in Quick Catalog to view DDC statistics.'
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {allDdcDisplayRows.map((row) => {
                const barPct =
                  metricMode === 'titles'
                    ? (row.titles / stats.maxDdcTitles) * 100
                    : (row.copies / stats.maxDdcCopies) * 100
                const sharePct =
                  metricMode === 'titles' ? row.titleSharePct : row.copySharePct

                return (
                  <div key={row.code} className="space-y-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="inline-flex w-10 shrink-0 items-center justify-center rounded px-1.5 py-0.5 font-mono text-[11px] font-bold text-white"
                          style={{ backgroundColor: row.color }}
                        >
                          {row.code}
                        </span>
                        <span className="truncate font-semibold text-[var(--la-ink)]">
                          {row.label}
                        </span>
                      </div>
                      <div className="shrink-0 tabular-nums text-[var(--la-ink-secondary)]">
                        <span className="font-bold text-[var(--la-ink)]">
                          {row.titles.toLocaleString(lang === 'en' ? 'en-US' : 'id-ID')}
                        </span>{' '}
                        {tr('judul', 'titles')} •{' '}
                        <span className="font-semibold">
                          {row.copies.toLocaleString(lang === 'en' ? 'en-US' : 'id-ID')}
                        </span>{' '}
                        {tr('eks', 'copies')}{' '}
                        <span className="ml-1 inline-block w-12 text-right font-mono font-bold text-[var(--la-accent)]">
                          {sharePct.toFixed(1)}%
                        </span>
                      </div>
                    </div>

                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--la-surface-subtle)]">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${row.titles > 0 ? Math.max(barPct, 2) : 0}%`,
                          backgroundColor: row.color
                        }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Publication Decade Distribution */}
        <div className="la-panel flex flex-col rounded-xl p-5 lg:col-span-4">
          <div className="mb-4 flex items-start justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-[var(--la-ink)]">
                {tr('Distribusi Tahun Terbit', 'Publication Period Summary')}
              </h3>
              <p className="text-xs text-[var(--la-ink-muted)]">
                {tr(
                  'Keterbaruan koleksi berdasarkan dekade penerbitan.',
                  'Collection recency grouped by publication decade.'
                )}
              </p>
            </div>
            <Calendar className="h-4 w-4 shrink-0 text-[var(--la-accent)]" />
          </div>

          <div className="space-y-3.5 flex-1">
            {stats.decadeStats.map((bucket) => {
              const widthPct =
                stats.totalTitles > 0 ? (bucket.titles / stats.maxDecadeTitles) * 100 : 0
              const isRecent = bucket.key === 'd2020s'
              return (
                <div key={bucket.key} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span
                      className={cn(
                        'font-semibold',
                        isRecent ? 'text-emerald-700 dark:text-emerald-400' : 'text-[var(--la-ink)]'
                      )}
                    >
                      {bucket.label}
                    </span>
                    <span className="tabular-nums text-[var(--la-ink-secondary)]">
                      <strong className="text-[var(--la-ink)]">{bucket.titles}</strong>{' '}
                      {tr('judul', 'titles')} ({bucket.titleSharePct.toFixed(0)}%)
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--la-surface-subtle)]">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${bucket.titles > 0 ? Math.max(widthPct, 3) : 0}%`,
                        backgroundColor: isRecent ? '#059669' : 'var(--la-accent)'
                      }}
                    />
                  </div>
                  <div className="text-[11px] tabular-nums text-[var(--la-ink-muted)]">
                    {bucket.copies.toLocaleString(lang === 'en' ? 'en-US' : 'id-ID')}{' '}
                    {tr('eksemplar', 'copies')}
                  </div>
                </div>
              )
            })}
          </div>

          <div className="mt-5 rounded-lg border border-[var(--la-border)] bg-[var(--la-surface-subtle)] p-3 text-xs text-[var(--la-ink-secondary)]">
            <div className="font-semibold text-[var(--la-ink)]">
              {tr('Tips Akreditasi Perpustakaan', 'Accreditation Readiness Tip')}
            </div>
            <p className="mt-1 leading-relaxed text-[var(--la-ink-muted)]">
              {tr(
                'Pastikan kelengkapan kelas DDC dan tahun terbit di Katalog Cepat agar laporan akreditasi mencerminkan komposisi koleksi secara akurat.',
                'Ensure DDC classes and publication years are filled in Quick Catalog so accreditation reports accurately reflect collection balance.'
              )}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

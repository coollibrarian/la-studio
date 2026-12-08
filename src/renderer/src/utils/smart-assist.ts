import type {
  ArchiveFinalAction,
  DdcDictionaryEntry,
  JraDictionaryEntry
} from '../../../shared/types'
import { DDC_CATALOG } from './ddc-helper'
import { OFFICE_JRA_PRESETS } from './jra-calculator'

export interface DdcSuggestion {
  code: string
  label: string
  score: number
  source: 'custom' | 'builtin'
  matchedTerms: string[]
}

export interface JraSuggestion {
  classificationCode: string
  seriesName: string
  retentionActive: number
  retentionInactive: number
  finalAction: ArchiveFinalAction
  score: number
  source: 'custom' | 'builtin'
  matchedTerms: string[]
}

const STOPWORDS = new Set([
  'dan',
  'yang',
  'dari',
  'untuk',
  'pada',
  'dengan',
  'dalam',
  'atau',
  'tentang',
  'atas',
  'oleh',
  'di',
  'ke',
  'sebagai',
  'the',
  'and',
  'for',
  'with',
  'from',
  'into',
  'about',
  'of',
  'in',
  'on',
  'to',
  'a',
  'an',
  'buku',
  'book',
  'arsip',
  'berkas',
  'dokumen',
  'document',
  'file',
  'tahun',
  'year'
])

// Bilingual domain keyword boosters for common library & archive terms
const DDC_KEYWORD_HINTS: Record<string, string[]> = {
  '004': ['komputer', 'computer', 'informatika', 'internet', 'jaringan', 'network', 'teknologi informasi'],
  '005': ['pemrograman', 'programming', 'coding', 'python', 'javascript', 'typescript', 'java', 'web', 'database', 'sql', 'software', 'aplikasi', 'algoritma'],
  '020': ['perpustakaan', 'library', 'pustakawan', 'kearsipan', 'archive', 'katalogisasi', 'literasi'],
  '150': ['psikologi', 'psychology', 'mental', 'motivasi', 'kepribadian', 'remaja', 'konseling'],
  '297': ['islam', 'quran', 'al-quran', 'hadis', 'hadith', 'fiqih', 'fiqh', 'akhlak', 'syariah', 'tajwid', 'pai'],
  '300': ['sosiologi', 'sociology', 'masyarakat', 'sosial', 'social', 'budaya'],
  '320': ['politik', 'politics', 'demokrasi', 'pancasila', 'ppkn', 'kewarganegaraan', 'pemilu'],
  '330': ['ekonomi', 'economics', 'keuangan', 'finance', 'investasi', 'perbankan', 'koperasi', 'saham'],
  '340': ['hukum', 'law', 'undang-undang', 'peraturan', 'pidana', 'perdata', 'konstitusi', 'uud', 'ham'],
  '350': ['pemerintahan', 'administrasi', 'publik', 'birokrasi', 'kebijakan', 'governance'],
  '370': ['pendidikan', 'education', 'kurikulum', 'pedagogik', 'guru', 'pembelajaran', 'sekolah'],
  '420': ['inggris', 'english', 'grammar', 'vocabulary', 'toefl', 'ielts', 'conversation'],
  '499.221': ['indonesia', 'bahasa indonesia', 'kbbi', 'eyd', 'tata bahasa', 'ejaan'],
  '510': ['matematika', 'mathematics', 'aljabar', 'kalkulus', 'geometri', 'statistika', 'trigonometri'],
  '530': ['fisika', 'physics', 'mekanika', 'listrik', 'energi', 'kuantum', 'optik'],
  '540': ['kimia', 'chemistry', 'molekul', 'reaksi', 'organik', 'laboratorium'],
  '570': ['biologi', 'biology', 'genetika', 'ekosistem', 'sel', 'anatomi', 'mikrobiologi'],
  '610': ['kedokteran', 'kesehatan', 'medical', 'health', 'gizi', 'nutrisi', 'keperawatan', 'farmasi', 'penyakit'],
  '620': ['teknik', 'engineering', 'mesin', 'elektro', 'sipil', 'robotika', 'otomotif', 'arsitektur'],
  '630': ['pertanian', 'agriculture', 'perkebunan', 'hidroponik', 'peternakan', 'perikanan', 'kehutanan'],
  '640': ['masak', 'kuliner', 'resep', 'tata boga', 'cooking', 'menjahit', 'rumah tangga'],
  '650': ['manajemen', 'management', 'akuntansi', 'accounting', 'bisnis', 'business', 'pemasaran', 'marketing', 'kewirausahaan', 'leadership'],
  '700': ['seni', 'art', 'desain', 'design', 'musik', 'music', 'fotografi', 'lukis', 'film'],
  '796': ['olahraga', 'sport', 'sepak bola', 'basket', 'bulu tangkis', 'renang', 'pjok', 'pramuka'],
  '813': ['novel', 'cerpen', 'fiksi', 'fiction', 'dongeng', 'roman', 'kisah', 'cerita'],
  '899.221': ['sastra', 'puisi', 'prosa', 'antologi', 'pantun', 'drama'],
  '920': ['biografi', 'biography', 'autobiografi', 'memoar', 'tokoh', 'pahlawan'],
  '959.8': ['sejarah', 'history', 'nusantara', 'kemerdekaan', 'kerajaan', 'soekarno', 'majapahit']
}

const JRA_KEYWORD_HINTS: Record<string, string[]> = {
  KU: ['keuangan', 'anggaran', 'spj', 'kwitansi', 'kas', 'pajak', 'invoice', 'tagihan', 'belanja', 'gaji', 'honor', 'bendahara', 'budget', 'financial', 'receipt', 'payment', 'audit'],
  KP: ['kepegawaian', 'pegawai', 'karyawan', 'cuti', 'absensi', 'kehadiran', 'mutasi', 'pangkat', 'pensiun', 'skp', 'kinerja', 'rekrutmen', 'hr', 'employee', 'leave', 'personnel', 'attendance'],
  HK: ['hukum', 'keputusan', 'sk', 'mou', 'perjanjian', 'kontrak', 'peraturan', 'sop', 'pedoman', 'legal', 'contract', 'agreement', 'decree', 'policy', 'notaris'],
  TU: ['surat', 'undangan', 'pengumuman', 'notulen', 'rapat', 'edaran', 'pengantar', 'agenda', 'disposisi', 'letter', 'memo', 'invitation', 'minutes', 'correspondence'],
  PL: ['perlengkapan', 'inventaris', 'aset', 'barang', 'pengadaan', 'bast', 'serah terima', 'pemeliharaan', 'gedung', 'kendaraan', 'inventory', 'asset', 'procurement', 'equipment'],
  PR: ['perencanaan', 'renstra', 'program', 'kerja', 'laporan tahunan', 'evaluasi', 'lakip', 'rkakl', 'planning', 'annual report', 'evaluation', 'proposal'],
  OT: ['organisasi', 'tata laksana', 'struktur', 'uraian tugas', 'tupoksi', 'jobdesc', 'organization', 'governance', 'charter'],
  UM: ['umum', 'kerumahtanggaan', 'ruang', 'konsumsi', 'izin', 'kegiatan', 'tamu', 'keamanan', 'general', 'facility', 'event', 'booking']
}

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9.\s-]+/g, ' ')
    .split(/\s+/)
    .map((w) => w.trim())
    .filter((w) => w.length >= 2 && !STOPWORDS.has(w))
}

function scoreCandidate(
  queryTokens: string[],
  rawQueryLower: string,
  code: string,
  haystackText: string,
  extraHints: string[],
  isCustom: boolean
): { score: number; matched: string[] } {
  const hayLower = haystackText.toLowerCase()
  const hayTokens = new Set(tokenize(haystackText))
  const matched = new Set<string>()
  let score = 0

  // Direct code match
  if (code && rawQueryLower.includes(code.toLowerCase())) {
    score += 12
    matched.add(code)
  }

  for (const token of queryTokens) {
    if (hayTokens.has(token)) {
      score += 5
      matched.add(token)
    } else if (token.length >= 4 && hayLower.includes(token)) {
      score += 3
      matched.add(token)
    }
  }

  for (const hint of extraHints) {
    if (rawQueryLower.includes(hint)) {
      score += hint.includes(' ') ? 7 : 5
      matched.add(hint)
    }
  }

  if (score > 0 && isCustom) {
    score += 2 // Prefer institution's custom dictionary on ties
  }

  return { score, matched: Array.from(matched).slice(0, 3) }
}

export function suggestDdcClasses(
  queryText: string,
  customDdc: DdcDictionaryEntry[],
  limit = 3
): DdcSuggestion[] {
  const rawQuery = queryText.trim().toLowerCase()
  if (rawQuery.length < 3) return []
  const queryTokens = tokenize(rawQuery)
  if (queryTokens.length === 0) return []

  const results = new Map<string, DdcSuggestion>()

  // 1. Custom institution DDC dictionary
  for (const entry of customDdc) {
    const hints = DDC_KEYWORD_HINTS[entry.code] ?? []
    const { score, matched } = scoreCandidate(
      queryTokens,
      rawQuery,
      entry.code,
      `${entry.code} ${entry.label} ${entry.examples}`,
      hints,
      true
    )
    if (score > 0) {
      results.set(entry.code, {
        code: entry.code,
        label: entry.label,
        score,
        source: 'custom',
        matchedTerms: matched
      })
    }
  }

  // 2. Built-in DDC catalog
  for (const preset of DDC_CATALOG) {
    const hints = DDC_KEYWORD_HINTS[preset.code] ?? []
    const { score, matched } = scoreCandidate(
      queryTokens,
      rawQuery,
      preset.code,
      `${preset.code} ${preset.label} ${preset.examples}`,
      hints,
      false
    )
    if (score > 0) {
      const existing = results.get(preset.code)
      if (!existing || score > existing.score) {
        results.set(preset.code, {
          code: preset.code,
          label: preset.label,
          score,
          source: 'builtin',
          matchedTerms: matched
        })
      }
    }
  }

  return Array.from(results.values())
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
}

export function suggestJraSchedules(
  queryText: string,
  customJra: JraDictionaryEntry[],
  limit = 3
): JraSuggestion[] {
  const rawQuery = queryText.trim().toLowerCase()
  if (rawQuery.length < 3) return []
  const queryTokens = tokenize(rawQuery)
  if (queryTokens.length === 0) return []

  const results = new Map<string, JraSuggestion>()

  // 1. Custom institution JRA dictionary
  for (const entry of customJra) {
    const prefix = entry.classificationCode.split('.')[0].toUpperCase()
    const hints = JRA_KEYWORD_HINTS[prefix] ?? []
    const { score, matched } = scoreCandidate(
      queryTokens,
      rawQuery,
      entry.classificationCode,
      `${entry.classificationCode} ${entry.seriesName} ${entry.notes}`,
      hints,
      true
    )
    if (score > 0) {
      results.set(entry.classificationCode, {
        classificationCode: entry.classificationCode,
        seriesName: entry.seriesName,
        retentionActive: entry.retentionActive,
        retentionInactive: entry.retentionInactive,
        finalAction: entry.finalAction,
        score,
        source: 'custom',
        matchedTerms: matched
      })
    }
  }

  // 2. Built-in Office JRA presets
  for (const preset of OFFICE_JRA_PRESETS) {
    const hints = JRA_KEYWORD_HINTS[preset.code] ?? []
    const { score, matched } = scoreCandidate(
      queryTokens,
      rawQuery,
      preset.code,
      `${preset.code} ${preset.name} ${preset.examples}`,
      hints,
      false
    )
    if (score > 0) {
      const existing = results.get(preset.code)
      if (!existing || score > existing.score) {
        results.set(preset.code, {
          classificationCode: preset.code,
          seriesName: preset.name,
          retentionActive: preset.retentionActive,
          retentionInactive: preset.retentionInactive,
          finalAction: preset.finalAction,
          score,
          source: 'builtin',
          matchedTerms: matched
        })
      }
    }
  }

  return Array.from(results.values())
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
}

import type { BookAccessStatus, BookGmd } from '../../../shared/types'

export interface InstitutionalSubjectPreset {
  id: string
  labelId: string
  labelEn: string
  recommendedDdc: string
  suggestedGmd?: BookGmd
  accentColor: string
}

export interface DdcMainClassInfo {
  prefix: string
  code: string
  labelId: string
  labelEn: string
  accentColor: string
}

export const DDC_MAIN_CLASSES: DdcMainClassInfo[] = [
  { prefix: '0', code: '000', labelId: 'Karya Umum & Komputer', labelEn: 'General Works & CS', accentColor: '#94a3b8' },
  { prefix: '1', code: '100', labelId: 'Filsafat & Psikologi', labelEn: 'Philosophy & Psychology', accentColor: '#a78bfa' },
  { prefix: '2', code: '200', labelId: 'Agama', labelEn: 'Religion', accentColor: '#34d399' },
  { prefix: '3', code: '300', labelId: 'Ilmu Sosial & Hukum', labelEn: 'Social Sciences & Law', accentColor: '#fbbf24' },
  { prefix: '4', code: '400', labelId: 'Bahasa', labelEn: 'Language', accentColor: '#f472b6' },
  { prefix: '5', code: '500', labelId: 'Sains & Matematika', labelEn: 'Science & Mathematics', accentColor: '#38bdf8' },
  { prefix: '6', code: '600', labelId: 'Teknologi & Ilmu Terapan', labelEn: 'Technology & Applied Sciences', accentColor: '#fb923c' },
  { prefix: '7', code: '700', labelId: 'Kesenian & Olahraga', labelEn: 'Arts & Recreation', accentColor: '#f87171' },
  { prefix: '8', code: '800', labelId: 'Kesusastraan', labelEn: 'Literature', accentColor: '#c084fc' },
  { prefix: '9', code: '900', labelId: 'Sejarah & Geografi', labelEn: 'History & Geography', accentColor: '#2dd4bf' }
]

export type SubjectPresetPackId = 'general' | 'government' | 'geospatial'

export interface SubjectPresetPack {
  id: SubjectPresetPackId
  labelId: string
  labelEn: string
  presets: InstitutionalSubjectPreset[]
}

export const GENERAL_SUBJECT_PRESETS: InstitutionalSubjectPreset[] = [
  { id: 'pendidikan', labelId: 'Pendidikan', labelEn: 'Education', recommendedDdc: '370', accentColor: '#fbbf24' },
  { id: 'sejarah', labelId: 'Sejarah', labelEn: 'History', recommendedDdc: '900', accentColor: '#2dd4bf' },
  { id: 'sastra', labelId: 'Sastra', labelEn: 'Literature', recommendedDdc: '899.221', accentColor: '#c084fc' },
  { id: 'fiksi', labelId: 'Fiksi', labelEn: 'Fiction', recommendedDdc: '813', accentColor: '#f472b6' },
  { id: 'ekonomi', labelId: 'Ekonomi', labelEn: 'Economics', recommendedDdc: '330', accentColor: '#34d399' },
  { id: 'manajemen', labelId: 'Manajemen', labelEn: 'Management', recommendedDdc: '658', accentColor: '#fb923c' },
  { id: 'komputer-ti', labelId: 'Komputer & TI', labelEn: 'Computer & IT', recommendedDdc: '004', accentColor: '#38bdf8' },
  { id: 'kesehatan', labelId: 'Kesehatan', labelEn: 'Health', recommendedDdc: '610', accentColor: '#f87171' },
  { id: 'agama', labelId: 'Agama', labelEn: 'Religion', recommendedDdc: '200', accentColor: '#10b981' },
  { id: 'bahasa', labelId: 'Bahasa', labelEn: 'Language', recommendedDdc: '499.221', accentColor: '#ec4899' },
  { id: 'sains', labelId: 'Sains', labelEn: 'Science', recommendedDdc: '500', accentColor: '#60a5fa' },
  { id: 'referensi', labelId: 'Referensi', labelEn: 'Reference', recommendedDdc: '030', accentColor: '#94a3b8' }
]

export const GOVERNMENT_SUBJECT_PRESETS: InstitutionalSubjectPreset[] = [
  { id: 'hukum', labelId: 'Hukum & Regulasi', labelEn: 'Law & Regulation', recommendedDdc: '340', accentColor: '#fbbf24' },
  { id: 'kebijakan-publik', labelId: 'Kebijakan Publik', labelEn: 'Public Policy', recommendedDdc: '320.6', accentColor: '#38bdf8' },
  { id: 'administrasi-negara', labelId: 'Administrasi Negara', labelEn: 'Public Administration', recommendedDdc: '351', accentColor: '#a78bfa' },
  { id: 'keuangan-negara', labelId: 'Keuangan Negara', labelEn: 'Public Finance', recommendedDdc: '336', accentColor: '#34d399' },
  { id: 'kearsipan', labelId: 'Kearsipan', labelEn: 'Archives & Records', recommendedDdc: '025.17', accentColor: '#f59e0b' },
  { id: 'perpustakaan', labelId: 'Ilmu Perpustakaan', labelEn: 'Library Science', recommendedDdc: '020', accentColor: '#d4af37' },
  { id: 'statistik', labelId: 'Statistik', labelEn: 'Statistics', recommendedDdc: '310', accentColor: '#22d3ee' },
  { id: 'tata-ruang', labelId: 'Tata Ruang & Wilayah', labelEn: 'Urban & Regional Planning', recommendedDdc: '711', accentColor: '#fb923c' }
]

/**
 * Optional Geospatial & Environmental Subjects (for mapping, earth-science, or spatial agencies).
 */
export const GEOSPATIAL_SUBJECT_PRESETS: InstitutionalSubjectPreset[] = [
  {
    id: 'batas-wilayah',
    labelId: 'Batas Wilayah',
    labelEn: 'Territorial Boundaries',
    recommendedDdc: '320.12',
    accentColor: '#d4af37'
  },
  {
    id: 'ekologi',
    labelId: 'Ekologi',
    labelEn: 'Ecology',
    recommendedDdc: '577',
    accentColor: '#34d399'
  },
  {
    id: 'fotogrametri',
    labelId: 'Fotogrametri',
    labelEn: 'Photogrammetry',
    recommendedDdc: '526.982',
    accentColor: '#f59e0b'
  },
  {
    id: 'geografi',
    labelId: 'Geografi',
    labelEn: 'Geography',
    recommendedDdc: '910',
    accentColor: '#38bdf8'
  },
  {
    id: 'geologi',
    labelId: 'Geologi',
    labelEn: 'Geology',
    recommendedDdc: '551',
    accentColor: '#fb923c'
  },
  {
    id: 'gis',
    labelId: 'GIS',
    labelEn: 'GIS',
    recommendedDdc: '910.285',
    accentColor: '#60a5fa'
  },
  {
    id: 'ilmu-tanah',
    labelId: 'Ilmu Tanah',
    labelEn: 'Soil Science',
    recommendedDdc: '631.4',
    accentColor: '#a3e635'
  },
  {
    id: 'kartografi',
    labelId: 'Kartografi',
    labelEn: 'Cartography',
    recommendedDdc: '526',
    suggestedGmd: 'Cartographic Material',
    accentColor: '#eab308'
  },
  {
    id: 'manajemen-bencana',
    labelId: 'Manajemen Bencana',
    labelEn: 'Disaster Management',
    recommendedDdc: '363.34',
    accentColor: '#fb7185'
  },
  {
    id: 'oceanografi',
    labelId: 'Oceanografi',
    labelEn: 'Oceanography',
    recommendedDdc: '551.46',
    accentColor: '#22d3ee'
  },
  {
    id: 'penginderaan-jauh',
    labelId: 'Penginderaan Jauh',
    labelEn: 'Remote Sensing',
    recommendedDdc: '621.3678',
    accentColor: '#c084fc'
  },
  {
    id: 'peta',
    labelId: 'Peta',
    labelEn: 'Maps',
    recommendedDdc: '912.598',
    suggestedGmd: 'Cartographic Material',
    accentColor: '#2dd4bf'
  }
]

export const SUBJECT_PRESET_PACKS: SubjectPresetPack[] = [
  { id: 'general', labelId: 'Umum / Pendidikan', labelEn: 'General / Academic', presets: GENERAL_SUBJECT_PRESETS },
  { id: 'government', labelId: 'Pemerintahan & Hukum', labelEn: 'Government & Law', presets: GOVERNMENT_SUBJECT_PRESETS },
  { id: 'geospatial', labelId: 'Geospasial & Lingkungan', labelEn: 'Geospatial & Environment', presets: GEOSPATIAL_SUBJECT_PRESETS }
]

export const BOOK_GMD_OPTIONS: Array<{ value: BookGmd; labelId: string; labelEn: string }> = [
  { value: 'Text', labelId: 'Buku / Monograf (Text)', labelEn: 'Book / Monograph (Text)' },
  {
    value: 'Cartographic Material',
    labelId: 'Peta / Bahan Kartografi',
    labelEn: 'Maps / Cartographic Material'
  },
  {
    value: 'Technical Report',
    labelId: 'Laporan Teknis / SNI / Kajian',
    labelEn: 'Technical Report / Standard'
  },
  {
    value: 'Electronic Resource',
    labelId: 'Koleksi Digital (PDF / GeoTIFF / SHP)',
    labelEn: 'Electronic Resource (PDF / GeoTIFF / SHP)'
  },
  { value: 'Serial', labelId: 'Terbitan Berkala / Jurnal (ISSN)', labelEn: 'Serial / Journal (ISSN)' }
]

export const BOOK_ACCESS_OPTIONS: Array<{
  value: BookAccessStatus
  labelId: string
  labelEn: string
}> = [
  { value: 'Umum', labelId: 'Terbuka (Umum)', labelEn: 'Open (General)' },
  { value: 'Baca di Tempat', labelId: 'Baca di Tempat (Referensi)', labelEn: 'In-Library Reference' },
  { value: 'Terbatas', labelId: 'Terbatas (Internal Instansi)', labelEn: 'Restricted (Internal)' }
]

export function parseSubjectTags(raw: string): string[] {
  return raw
    .split(/[;,]/)
    .map((s) => s.trim())
    .filter(Boolean)
}

export function toggleSubjectTag(raw: string, tag: string): string {
  const tags = parseSubjectTags(raw)
  const existsIdx = tags.findIndex((t) => t.toLowerCase() === tag.toLowerCase())
  if (existsIdx >= 0) {
    tags.splice(existsIdx, 1)
  } else {
    tags.push(tag)
  }
  return tags.join('; ')
}

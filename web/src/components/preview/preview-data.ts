export type PreviewRouteId =
  | 'hub'
  | 'library-catalog'
  | 'library-labels'
  | 'library-stock-opname'
  | 'library-circulation'
  | 'library-stats'
  | 'archives-list'
  | 'archives-labels'
  | 'archives-loans'
  | 'archives-depot'
  | 'renamer'
  | 'pdf-toolkit'
  | 'team-sync'
  | 'modules'
  | 'settings'

export interface SampleBook {
  id: string
  isbn: string
  ddc: string
  ddcGroup: string
  ddcColor: string
  cutter: string
  initial: string
  title: string
  author: string
  year: number
  barcode: string
  copies: number
  opnameStatus: 'found' | 'missing' | 'pending'
}

export interface SampleArchive {
  id: string
  code: string
  title: string
  unit: string
  year: number
  activeYears: number
  inactiveYears: number
  fateId: string
  fateEn: string
  status: 'aktif' | 'inaktif' | 'usul'
  box: string
  rack: string
  period: string
}

export const BARCODE_WIDTHS = [2, 1, 3, 1, 2, 2, 1, 3, 1, 1, 2, 3, 1, 2, 1, 2, 3, 1, 1, 2, 2, 1, 3, 1, 2]

export const SAMPLE_BOOKS: SampleBook[] = [
  {
    id: 'b1',
    isbn: '978-602-291-412-9',
    ddc: '025.431',
    ddcGroup: '000',
    ddcColor: '#9c7b24',
    cutter: 'PRA',
    initial: 'p',
    title: 'Pengantar Klasifikasi DDC Edisi 23',
    author: 'Prasetyo, H.',
    year: 2024,
    barcode: 'B0004821',
    copies: 4,
    opnameStatus: 'found'
  },
  {
    id: 'b2',
    isbn: '978-623-001-198-4',
    ddc: '025.171',
    ddcGroup: '000',
    ddcColor: '#9c7b24',
    cutter: 'ANR',
    initial: 'p',
    title: 'Pedoman Pemberkasan Arsip Dinamis',
    author: 'ANRI',
    year: 2023,
    barcode: 'B0004822',
    copies: 3,
    opnameStatus: 'found'
  },
  {
    id: 'b3',
    isbn: '978-979-433-821-0',
    ddc: '297.122',
    ddcGroup: '200',
    ddcColor: '#2b6b59',
    cutter: 'SHI',
    initial: 'w',
    title: 'Wawasan Al-Qur’an & Literatur Klasik',
    author: 'Shihab, M.Q.',
    year: 2022,
    barcode: 'B0004905',
    copies: 5,
    opnameStatus: 'pending'
  },
  {
    id: 'b4',
    isbn: '978-602-033-114-7',
    ddc: '959.803',
    ddcGroup: '900',
    ddcColor: '#8b5a24',
    cutter: 'KOE',
    initial: 's',
    title: 'Sejarah Nasional & Dokumentasi Nusantara',
    author: 'Koentjaraningrat',
    year: 2021,
    barcode: 'B0005110',
    copies: 6,
    opnameStatus: 'missing'
  }
]

export const SAMPLE_ARCHIVES: SampleArchive[] = [
  {
    id: 'a1',
    code: 'HK.01.02',
    title: 'SK Pembentukan Tim Akreditasi 2024',
    unit: 'Tata Usaha',
    year: 2024,
    activeYears: 2,
    inactiveYears: 3,
    fateId: 'Permanen (Usul Serah 2029)',
    fateEn: 'Permanent (Transfer 2029)',
    status: 'aktif',
    box: 'BOKS 04',
    rack: 'R-02',
    period: '2022–2024'
  },
  {
    id: 'a2',
    code: 'KU.03.01',
    title: 'LPJ Pengadaan Koleksi Semester II',
    unit: 'Keuangan',
    year: 2021,
    activeYears: 2,
    inactiveYears: 3,
    fateId: 'Musnah (Jatuh Tempo 2026)',
    fateEn: 'Destroy (Due 2026)',
    status: 'usul',
    box: 'BOKS 09',
    rack: 'R-04',
    period: '2021'
  },
  {
    id: 'a3',
    code: 'KP.04.00',
    title: 'Berkas Penilaian Kinerja Staf',
    unit: 'Kepegawaian',
    year: 2023,
    activeYears: 1,
    inactiveYears: 2,
    fateId: 'Dinilai Kembali (2026)',
    fateEn: 'Re-evaluate (2026)',
    status: 'inaktif',
    box: 'BOKS 12',
    rack: 'R-05',
    period: '2023'
  }
]

export const SAMPLE_DDC_STATS = [
  { cls: '000', labelId: 'Karya Umum & Ilmu Perpustakaan', labelEn: 'Generalities & Library Science', count: 148, pct: 86 },
  { cls: '200', labelId: 'Agama & Studi Islam', labelEn: 'Religion & Islamic Studies', count: 112, pct: 68 },
  { cls: '300', labelId: 'Ilmu Sosial & Pendidikan', labelEn: 'Social Sciences & Education', count: 164, pct: 95 },
  { cls: '600', labelId: 'Teknologi & Ilmu Terapan', labelEn: 'Technology & Applied Sciences', count: 94, pct: 54 },
  { cls: '800', labelId: 'Kesusastraan', labelEn: 'Literature', count: 126, pct: 74 },
  { cls: '900', labelId: 'Sejarah & Geografi', labelEn: 'History & Geography', count: 88, pct: 51 }
]

export const SAMPLE_DEPOT_RACKS = [
  { id: 'R-01', zone: 'Depot A', used: 18, capacity: 20, boxes: ['BOKS 01', 'BOKS 02', 'BOKS 03'] },
  { id: 'R-02', zone: 'Depot A', used: 14, capacity: 20, boxes: ['BOKS 04', 'BOKS 05', 'BOKS 06'] },
  { id: 'R-03', zone: 'Depot B', used: 9, capacity: 20, boxes: ['BOKS 07', 'BOKS 08'] },
  { id: 'R-04', zone: 'Depot B', used: 19, capacity: 20, boxes: ['BOKS 09', 'BOKS 10', 'BOKS 11'] }
]

export const RENAME_PATTERNS = [
  {
    id: 'p1',
    pattern: '{YYYY}-{KodeKlasifikasi}-{SEQ3}.pdf',
    outputs: ['2026-HK.01-001.pdf', '2026-HK.01-002.pdf', '2026-HK.01-003.pdf']
  },
  {
    id: 'p2',
    pattern: 'ARSIP_{KodeKlasifikasi}_{YYYY}_{SEQ4}.pdf',
    outputs: ['ARSIP_HK.01_2026_0001.pdf', 'ARSIP_HK.01_2026_0002.pdf', 'ARSIP_HK.01_2026_0003.pdf']
  }
]

export const OCR_SAMPLES = [
  {
    id: 'o1',
    file: 'scan-sk-akreditasi.pdf',
    accuracy: '97.4%',
    letterNo: '421.5/108/UPT-PERPUS/2026',
    year: '2026',
    subjectId: 'Penyerahan Arsip Statis Tahun Anggaran 2025',
    subjectEn: 'Static Archive Handover Fiscal Year 2025'
  },
  {
    id: 'o2',
    file: 'nota-dinas-pengadaan.jpg',
    accuracy: '95.8%',
    letterNo: '005/314/KEARSIPAN/2026',
    year: '2026',
    subjectId: 'Usulan Pemusnahan Arsip Inaktif Boks 09',
    subjectEn: 'Inactive Archive Disposal Proposal Box 09'
  }
]

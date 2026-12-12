import ddcExtendedRaw from '../data/ddc-extended.json'

export interface DdcPreset {
  code: string
  label: string
  examples: string
  mainClass: string
  isSchoolPreset?: boolean
}

export const DDC_MAIN_CLASSES: Array<{ code: string; name: string }> = [
  { code: 'all', name: 'Semua' },
  { code: 'school', name: 'Populer Umum' },
  { code: '000', name: '000 Umum' },
  { code: '100', name: '100 Filsafat' },
  { code: '200', name: '200 Agama' },
  { code: '300', name: '300 Sosial' },
  { code: '400', name: '400 Bahasa' },
  { code: '500', name: '500 Sains' },
  { code: '600', name: '600 Teknologi' },
  { code: '700', name: '700 Seni' },
  { code: '800', name: '800 Sastra' },
  { code: '900', name: '900 Sejarah' }
]

const BASE_DDC_CATALOG: DdcPreset[] = [
  // Preset Khusus Perpustakaan Sekolah Indonesia
  { code: 'R', label: 'R — Koleksi Referensi', examples: 'Kamus besar, ensiklopedia, atlas (tidak dipinjam pulang)', mainClass: '000', isSchoolPreset: true },
  { code: 'F', label: 'F — Fiksi (Kode Rak Umum)', examples: 'Novel, cerpen, sastra populer, komik edukasi', mainClass: '800', isSchoolPreset: true },
  { code: '004', label: '004 — Ilmu Komputer & TIK', examples: 'Informatika, pengenalan komputer, internet', mainClass: '000', isSchoolPreset: true },
  { code: '005', label: '005 — Pemrograman & Perangkat Lunak', examples: 'Coding, Python, web, aplikasi perkantoran', mainClass: '000', isSchoolPreset: true },
  { code: '297', label: '297 — Agama Islam (DDC Standar)', examples: 'PAI, Al-Qur’an, Hadis, Fiqih, Akhlak', mainClass: '200', isSchoolPreset: true },
  { code: '2X0', label: '2X0 — Agama Islam (Perluasan Perpusnas)', examples: 'Adaptasi Perpusnas RI untuk koleksi Islam', mainClass: '200', isSchoolPreset: true },
  { code: '320', label: '320 — Ilmu Politik & PPKn', examples: 'Pendidikan Pancasila, kewarganegaraan, demokrasi', mainClass: '300', isSchoolPreset: true },
  { code: '371', label: '371 — Sekolah & Kegiatan Belajar', examples: 'Bimbingan konseling, metode belajar, manajemen sekolah', mainClass: '300', isSchoolPreset: true },
  { code: '372', label: '372 — Pendidikan Dasar (SD/MI)', examples: 'Buku penunjang SD, literasi dasar', mainClass: '300', isSchoolPreset: true },
  { code: '373', label: '373 — Pendidikan Menengah (SMP/SMA)', examples: 'Buku penunjang SMP/SMA/SMK', mainClass: '300', isSchoolPreset: true },
  { code: '499.221', label: '499.221 — Bahasa Indonesia (DDC)', examples: 'Tata bahasa Indonesia, KBBI, ejaan (EYD)', mainClass: '400', isSchoolPreset: true },
  { code: '420', label: '420 — Bahasa Inggris', examples: 'Grammar, kamus Inggris-Indonesia, conversation', mainClass: '400', isSchoolPreset: true },
  { code: '510', label: '510 — Matematika', examples: 'Aljabar, geometri, statistika, olimpiade matematika', mainClass: '500', isSchoolPreset: true },
  { code: '530', label: '530 — Fisika', examples: 'Mekanika, listrik, optik, energi', mainClass: '500', isSchoolPreset: true },
  { code: '540', label: '540 — Kimia', examples: 'Unsur kimia, reaksi, praktikum laboratorium', mainClass: '500', isSchoolPreset: true },
  { code: '570', label: '570 — Biologi / Ilmu Hayati', examples: 'Sel, ekosistem, genetika, anatomi', mainClass: '500', isSchoolPreset: true },
  { code: '796', label: '796 — Olahraga & PJOK', examples: 'Sepak bola, bulu tangkis, atletik, pramuka', mainClass: '700', isSchoolPreset: true },
  { code: '813', label: '813 — Fiksi / Novel Indonesia (Adaptasi)', examples: 'Novel, cerita rakyat, kumpulan cerpen Indonesia', mainClass: '800', isSchoolPreset: true },
  { code: '899.221', label: '899.221 — Kesusastraan Indonesia (DDC)', examples: 'Puisi, prosa, sastra Indonesia modern & klasik', mainClass: '800', isSchoolPreset: true },
  { code: '920', label: '920 — Biografi & Tokoh', examples: 'Biografi pahlawan nasional, ilmuwan, tokoh inspiratif', mainClass: '900', isSchoolPreset: true },
  { code: '959.8', label: '959.8 — Sejarah Indonesia', examples: 'Sejarah kemerdekaan, kerajaan Nusantara, sejarah nasional', mainClass: '900', isSchoolPreset: true },

  // Ringkasan Kedua DDC (100 Divisi: 000–990)
  // 000
  { code: '000', label: '000 — Ilmu Komputer, Informasi & Karya Umum', examples: 'Pengetahuan umum, sistem informasi, komputer', mainClass: '000' },
  { code: '010', label: '010 — Bibliografi', examples: 'Daftar buku, katalog pustaka', mainClass: '000' },
  { code: '020', label: '020 — Ilmu Perpustakaan & Informasi', examples: 'Pengelolaan perpustakaan, kearsipan, literasi', mainClass: '000' },
  { code: '030', label: '030 — Ensiklopedia & Buku Fakta', examples: 'Ensiklopedia umum, buku pintar', mainClass: '000' },
  { code: '050', label: '050 — Majalah, Jurnal & Terbitan Berseri', examples: 'Majalah sekolah, buletin, jurnal', mainClass: '000' },
  { code: '060', label: '060 — Asosiasi, Organisasi & Museum', examples: 'Organisasi umum, permuseuman', mainClass: '000' },
  { code: '070', label: '070 — Media Berita, Jurnalisme & Penerbitan', examples: 'Jurnalistik sekolah, pers, mading', mainClass: '000' },
  { code: '080', label: '080 — Kutipan & Kumpulan Karya Umum', examples: 'Antologi umum, kumpulan pidato', mainClass: '000' },
  { code: '090', label: '090 — Manuskrip & Buku Langka', examples: 'Naskah kuno, manuskrip', mainClass: '000' },

  // 100
  { code: '100', label: '100 — Filsafat & Psikologi', examples: 'Pengantar filsafat, pemikiran kritis', mainClass: '100' },
  { code: '110', label: '110 — Metafisika', examples: 'Hakikat keberadaan, ruang & waktu', mainClass: '100' },
  { code: '120', label: '120 — Epistemologi & Kemanusiaan', examples: 'Teori pengetahuan, tujuan hidup', mainClass: '100' },
  { code: '130', label: '130 — Parapsikologi & Okultisme', examples: 'Fenomena psikis', mainClass: '100' },
  { code: '140', label: '140 — Aliran-Aliran Filsafat', examples: 'Idealisme, humanisme, rasionalisme', mainClass: '100' },
  { code: '150', label: '150 — Psikologi', examples: 'Psikologi remaja, motivasi, pengembangan diri', mainClass: '100' },
  { code: '160', label: '160 — Logika', examples: 'Penalaran logis, argumen', mainClass: '100' },
  { code: '170', label: '170 — Etika (Filsafat Moral)', examples: 'Budi pekerti, sopan santun, etika pergaulan', mainClass: '100' },
  { code: '180', label: '180 — Filsafat Kuno, Abad Pertengahan & Timur', examples: 'Filsafat Yunani, filsafat Timur', mainClass: '100' },
  { code: '190', label: '190 — Filsafat Barat Modern', examples: 'Pemikir filsafat modern', mainClass: '100' },

  // 200
  { code: '200', label: '200 — Agama (Umum)', examples: 'Ilmu perbandingan agama, toleransi beragama', mainClass: '200' },
  { code: '210', label: '210 — Filsafat & Teori Agama', examples: 'Ketuhanan, teologi alam', mainClass: '200' },
  { code: '220', label: '220 — Alkitab', examples: 'Perjanjian Lama, Perjanjian Baru', mainClass: '200' },
  { code: '230', label: '230 — Agama Kristen & Teologi Kristen', examples: 'Pendidikan Agama Kristen', mainClass: '200' },
  { code: '240', label: '240 — Moral Kristen & Ibadah', examples: 'Renungan, doa, etika Kristen', mainClass: '200' },
  { code: '250', label: '250 — Gereja Lokal & Ordo Keagamaan', examples: 'Pelayanan gereja, khotbah', mainClass: '200' },
  { code: '260', label: '260 — Teologi Sosial & Gerejawi', examples: 'Ibadah, sakramen, misi', mainClass: '200' },
  { code: '270', label: '270 — Sejarah Gereja Kristen', examples: 'Sejarah kekristenan', mainClass: '200' },
  { code: '280', label: '280 — Denominasi & Sekte Kristen', examples: 'Katolik, Protestan, Ortodoks', mainClass: '200' },
  { code: '290', label: '290 — Agama-Agama Lain', examples: 'Hindu (294.5), Buddha (294.3), Islam (297), Konghucu', mainClass: '200' },

  // 300
  { code: '300', label: '300 — Ilmu-Ilmu Sosial & Sosiologi', examples: 'Sosiologi, IPS, antropologi, masyarakat', mainClass: '300' },
  { code: '310', label: '310 — Statistik Umum', examples: 'Data statistik penduduk & wilayah', mainClass: '300' },
  { code: '330', label: '330 — Ilmu Ekonomi', examples: 'Ekonomi makro/mikro, koperasi, literasi keuangan', mainClass: '300' },
  { code: '340', label: '340 — Ilmu Hukum', examples: 'UUD 1945, hukum tata negara, HAM', mainClass: '300' },
  { code: '350', label: '350 — Administrasi Publik & Ilmu Militer', examples: 'Pemerintahan, pelayanan publik, bela negara', mainClass: '300' },
  { code: '360', label: '360 — Masalah Sosial & Layanan Sosial', examples: 'Lingkungan hidup, kebencanaan, PMI, kepanduan', mainClass: '300' },
  { code: '370', label: '370 — Pendidikan', examples: 'Pedagogik, kurikulum, pengajaran', mainClass: '300' },
  { code: '380', label: '380 — Perdagangan, Komunikasi & Transportasi', examples: 'Ekspor-impor, transportasi, telekomunikasi', mainClass: '300' },
  { code: '390', label: '390 — Adat Istiadat, Etiket & Cerita Rakyat', examples: 'Budaya daerah, pakaian adat, dongeng nusantara', mainClass: '300' },

  // 400
  { code: '400', label: '400 — Bahasa (Umum)', examples: 'Linguistik umum, keterampilan berbahasa', mainClass: '400' },
  { code: '410', label: '410 — Linguistik (Sering dipakai untuk B. Indonesia)', examples: 'Fonologi, morfologi, kamus umum', mainClass: '400' },
  { code: '430', label: '430 — Bahasa Jerman', examples: 'Pelajaran & kamus Bahasa Jerman', mainClass: '400' },
  { code: '440', label: '440 — Bahasa Prancis', examples: 'Pelajaran & kamus Bahasa Prancis', mainClass: '400' },
  { code: '450', label: '450 — Bahasa Italia & Rumania', examples: 'Bahasa Italia', mainClass: '400' },
  { code: '460', label: '460 — Bahasa Spanyol & Portugis', examples: 'Bahasa Spanyol', mainClass: '400' },
  { code: '470', label: '470 — Bahasa Latin', examples: 'Bahasa Latin', mainClass: '400' },
  { code: '480', label: '480 — Bahasa Yunani', examples: 'Bahasa Yunani klasik & modern', mainClass: '400' },
  { code: '490', label: '490 — Bahasa-Bahasa Lain', examples: 'Bahasa Arab (492.7), Jepang (495.6), Mandarin, Jawa, Sunda', mainClass: '400' },

  // 500
  { code: '500', label: '500 — Ilmu Pengetahuan Alam (IPA) & Matematika', examples: 'IPA terpadu, eksperimen sains populer', mainClass: '500' },
  { code: '520', label: '520 — Astronomi & Ilmu Terkait', examples: 'Tata surya, bintang, planet, kalender', mainClass: '500' },
  { code: '550', label: '550 — Ilmu Bumi (Geologi & Meteorologi)', examples: 'Gunung api, gempa bumi, cuaca, iklim', mainClass: '500' },
  { code: '560', label: '560 — Paleontologi (Fosil & Dinosaurus)', examples: 'Dinosaurus, fosil purba', mainClass: '500' },
  { code: '580', label: '580 — Botani (Tumbuhan)', examples: 'Flora, tanaman obat, struktur tumbuhan', mainClass: '500' },
  { code: '590', label: '590 — Zoologi (Hewan)', examples: 'Fauna, mamalia, serangga, satwa langka', mainClass: '500' },

  // 600
  { code: '600', label: '600 — Teknologi & Ilmu Terapan', examples: 'Penemuan teknologi, rekayasa', mainClass: '600' },
  { code: '610', label: '610 — Kedokteran & Kesehatan', examples: 'Gizi, UKS, kesehatan remaja, P3K', mainClass: '600' },
  { code: '620', label: '620 — Teknik & Rekayasa', examples: 'Elektronika, robotika, otomotif, mesin', mainClass: '600' },
  { code: '630', label: '630 — Pertanian, Kehutanan & Peternakan', examples: 'Hidroponik, berkebun, perikanan', mainClass: '600' },
  { code: '640', label: '640 — Ekonomi Rumah Tangga & Tata Boga', examples: 'Memasak, menjahit, prakarya rumah tangga', mainClass: '600' },
  { code: '650', label: '650 — Manajemen & Akuntansi', examples: 'Kewirausahaan, akuntansi, perkantoran, bisnis', mainClass: '600' },
  { code: '660', label: '660 — Teknik Kimia & Teknologi Pangan', examples: 'Pengolahan makanan, industri kimia', mainClass: '600' },
  { code: '670', label: '670 — Manufaktur', examples: 'Pengolahan kayu, tekstil, kertas', mainClass: '600' },
  { code: '680', label: '680 — Manufaktur untuk Keperluan Khusus', examples: 'Percetakan, penjilidan, kerajinan alat', mainClass: '600' },
  { code: '690', label: '690 — Konstruksi & Bangunan', examples: 'Teknik sipil dasar, pertukangan', mainClass: '600' },

  // 700
  { code: '700', label: '700 — Kesenian & Rekreasi', examples: 'Seni budaya, estetika, pameran seni', mainClass: '700' },
  { code: '710', label: '710 — Seni Lanskap & Tata Kota', examples: 'Taman sekolah, penataan ruang', mainClass: '700' },
  { code: '720', label: '720 — Arsitektur', examples: 'Rumah adat, bangunan bersejarah', mainClass: '700' },
  { code: '730', label: '730 — Seni Patung & Keramik', examples: 'Origami, ukiran, gerabah', mainClass: '700' },
  { code: '740', label: '740 — Seni Menggambar & Desain', examples: 'Sketsa, komik, desain grafis, batik, kriya', mainClass: '700' },
  { code: '750', label: '750 — Seni Lukis', examples: 'Melukis cat air, sejarah seni lukis', mainClass: '700' },
  { code: '760', label: '760 — Seni Grafika & Cetak', examples: 'Sablon, cukil kayu', mainClass: '700' },
  { code: '770', label: '770 — Fotografi & Seni Digital', examples: 'Teknik kamera, editing foto, videografi', mainClass: '700' },
  { code: '780', label: '780 — Musik', examples: 'Lagu wajib nasional, alat musik, not balok', mainClass: '700' },
  { code: '790', label: '790 — Seni Pertunjukan, Olahraga & Permainan', examples: 'Tari tradisional, teater, catur, olahraga', mainClass: '700' },

  // 800
  { code: '800', label: '800 — Kesusastraan & Retorika', examples: 'Teori sastra, teknik menulis kreatif', mainClass: '800' },
  { code: '810', label: '810 — Sastra Amerika (Sering diadaptasi jadi Sastra Indonesia)', examples: 'Puisi, drama, fiksi', mainClass: '800' },
  { code: '820', label: '820 — Sastra Inggris', examples: 'Novel & puisi berbahasa Inggris', mainClass: '800' },
  { code: '830', label: '830 — Sastra Jerman', examples: 'Karya sastra Jerman', mainClass: '800' },
  { code: '840', label: '840 — Sastra Prancis', examples: 'Karya sastra Prancis', mainClass: '800' },
  { code: '850', label: '850 — Sastra Italia', examples: 'Karya sastra Italia', mainClass: '800' },
  { code: '860', label: '860 — Sastra Spanyol & Portugis', examples: 'Karya sastra Spanyol', mainClass: '800' },
  { code: '870', label: '870 — Sastra Latin', examples: 'Karya sastra Latin klasik', mainClass: '800' },
  { code: '880', label: '880 — Sastra Yunani', examples: 'Mitologi & sastra Yunani', mainClass: '800' },
  { code: '890', label: '890 — Sastra Bahasa-Bahasa Lain', examples: 'Sastra Indonesia (899.221), Jepang, Arab, daerah', mainClass: '800' },

  // 900
  { code: '900', label: '900 — Sejarah & Geografi (Umum)', examples: 'Sejarah dunia, peradaban manusia', mainClass: '900' },
  { code: '910', label: '910 — Geografi & Perjalanan', examples: 'Atlas dunia, peta Indonesia, pariwisata', mainClass: '900' },
  { code: '930', label: '930 — Sejarah Dunia Kuno', examples: 'Mesir kuno, Mesopotamia, Romawi', mainClass: '900' },
  { code: '940', label: '940 — Sejarah Eropa', examples: 'Sejarah negara-negara Eropa', mainClass: '900' },
  { code: '950', label: '950 — Sejarah Asia', examples: 'Sejarah Asia Tenggara, Indonesia (959.8)', mainClass: '900' },
  { code: '960', label: '960 — Sejarah Afrika', examples: 'Sejarah benua Afrika', mainClass: '900' },
  { code: '970', label: '970 — Sejarah Amerika Utara', examples: 'Sejarah Amerika Serikat & Kanada', mainClass: '900' },
  { code: '980', label: '980 — Sejarah Amerika Selatan', examples: 'Sejarah Amerika Latin', mainClass: '900' },
  { code: '990', label: '990 — Sejarah Wilayah Lainnya', examples: 'Australia, Oseania, Antartika', mainClass: '900' }
]

const EXTENDED_DDC_CATALOG: DdcPreset[] = (ddcExtendedRaw as Array<[string, string, string]>).map(
  ([code, title, examples]) => ({
    code,
    label: `${code} — ${title}`,
    examples,
    mainClass: `${code[0]}00`
  })
)

export const DDC_CATALOG: DdcPreset[] = [...BASE_DDC_CATALOG, ...EXTENDED_DDC_CATALOG]

// Short preset list for compact dropdowns (e.g. Book Form Modal)
export const SCHOOL_DDC_PRESETS: DdcPreset[] = DDC_CATALOG.filter((item) => item.isSchoolPreset)

function sanitizeLetters(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z\s]/g, ' ')
    .trim()
}

export function generateCallNumber(
  ddcClass: string,
  author: string,
  title: string,
  prefix = ''
): string {
  const cleanPrefix = prefix.trim().toUpperCase()
  const cleanDdc = ddcClass.trim() || '000'

  const primaryAuthor = author.split(/[;,]/)[0] ?? ''
  const authorWords = sanitizeLetters(primaryAuthor).split(/\s+/).filter(Boolean)
  const authorAnchor = authorWords.length > 0 ? authorWords[authorWords.length - 1] : ''
  const authorCode = authorAnchor ? authorAnchor.slice(0, 3).toUpperCase() : ''

  const titleWords = sanitizeLetters(title).split(/\s+/).filter(Boolean)
  const titleInitial = titleWords.length > 0 ? titleWords[0].slice(0, 1).toLowerCase() : ''

  return [cleanPrefix, cleanDdc, authorCode, titleInitial].filter(Boolean).join(' ')
}

export function parseCallNumberLines(callNumber: string): string[] {
  const parts = callNumber
    .trim()
    .split(/\s+/)
    .filter(Boolean)
  if (parts.length === 0) return ['—']
  return parts.slice(0, 4)
}

export function generateDefaultBarcode(seedNumber: number): string {
  const padded = String(Math.max(1, seedNumber)).padStart(5, '0')
  return `B${padded}`
}

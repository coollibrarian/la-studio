import { useMemo, useState } from 'react'
import {
  ArrowRight,
  BookOpenCheck,
  ChevronDown,
  ChevronUp,
  Keyboard,
  Lightbulb,
  Search,
  ShieldCheck,
  X
} from 'lucide-react'
import type { RouteId } from '../../../../shared/types'
import { useAppStore } from '../../stores/use-app-store'
import { cn } from '../../utils/cn'
import { useLang } from '../../utils/i18n'

interface StudioGuideModalProps {
  open: boolean
  onClose: () => void
}

type GuideCategory = 'all' | 'library' | 'archives' | 'utilities' | 'workspace'

interface GuideItem {
  id: string
  category: Exclude<GuideCategory, 'all'>
  route?: RouteId
  requiresModule?: 'library' | 'archives'
  requiresCirculation?: boolean
  badge: string
  titleId: string
  titleEn: string
  summaryId: string
  summaryEn: string
  stepsId: string[]
  stepsEn: string[]
  tipId: string
  tipEn: string
}

const GUIDE_ITEMS: GuideItem[] = [
  // LIBRARIAN
  {
    id: 'library-catalog',
    category: 'library',
    route: 'library-catalog',
    requiresModule: 'library',
    badge: 'Pustakawan · v1.0–1.6',
    titleId: 'Katalog Cepat, Batch ISBN & Ekspor SLiMS / INLISLite / MARC21',
    titleEn: 'Quick Catalog, Batch ISBN & SLiMS / INLISLite / MARC21 Export',
    summaryId: 'Catat koleksi buku secara satuan atau massal, lalu ekspor ke sistem perpustakaan.',
    summaryEn: 'Catalog books individually or in bulk, then export to your library system.',
    stepsId: [
      'Klik "Tambah Buku" lalu masukkan ISBN dan tekan Cari (atau isi manual jika offline).',
      'Saat mengetik Judul, klik saran "Smart DDC Assist" untuk mengisi kelas DDC & Nomor Panggil otomatis.',
      'Untuk pengadaan buku baru dalam jumlah banyak, gunakan tombol "Batch ISBN" (mendukung USB Barcode Scanner) atau "Impor CSV".',
      'Klik menu Ekspor untuk mengunduh format SLiMS 9 CSV, INLISLite CSV, MARC21 (.mrk), atau Excel CSV.'
    ],
    stepsEn: [
      'Click "Add Book", enter an ISBN and click Lookup (or enter manually when offline).',
      'While typing the title, click a "Smart DDC Assist" chip to auto-fill DDC class & Call Number.',
      'For bulk acquisitions, use "Batch ISBN" (supports USB Barcode Scanners) or "Import CSV".',
      'Use Export to generate SLiMS 9 CSV, INLISLite CSV, MARC21 (.mrk), or Excel CSV.'
    ],
    tipId: 'Anda bisa menambah field kustom (Edisi, Kolasi, Sumber Perolehan) di bagian bawah Form Buku.',
    tipEn: 'You can add custom metadata fields (Edition, Collation, Source) at the bottom of the Book Form.'
  },
  {
    id: 'library-labels',
    category: 'library',
    route: 'library-labels',
    requiresModule: 'library',
    badge: 'Pustakawan · v1.2',
    titleId: 'Generator Nomor Panggil (DDC) & Cetak Label Punggung + Barcode',
    titleEn: 'Call Number Generator (DDC) & Spine + Barcode Label Printer',
    summaryId: 'Susun nomor panggil sesuai DDC dan cetak stiker punggung buku beserta barcode.',
    summaryEn: 'Build DDC call numbers and print ready-to-stick spine labels with barcodes.',
    stepsId: [
      'Gunakan tab "Panduan DDC" untuk mencari kelas DDC 000–990 dan menyusun Nomor Panggil.',
      'Buka tab "Cetak Label & Barcode", lalu centang buku yang ingin dicetak dari katalog.',
      'Pilih preset kertas stiker (A4, Tom & Jerry 103/121, atau Thermal 50×30mm / 80×40mm).',
      'Aktifkan opsi "Kode Warna DDC" jika ingin pita warna otomatis (000–900), lalu klik Ekspor PDF.'
    ],
    stepsEn: [
      'Use the "DDC Guide" tab to browse DDC 000–990 classes and build Call Numbers.',
      'Open "Print Labels & Barcodes" and select books from your catalog queue.',
      'Choose a sticker preset (A4, Tom & Jerry 103/121, or Thermal 50×30mm / 80×40mm).',
      'Toggle "DDC Color Coding" for automatic 000–900 color strips, then click Export PDF.'
    ],
    tipId: 'Kop instansi dan logo pada label otomatis mengikuti data di menu Profil.',
    tipEn: 'Institution headers and logos on printed labels are pulled automatically from your Profile.'
  },
  {
    id: 'library-stock-opname',
    category: 'library',
    route: 'library-stock-opname',
    requiresModule: 'library',
    badge: 'Pustakawan · v1.2',
    titleId: 'Stock Opname (Inventarisasi Koleksi)',
    titleEn: 'Stock Opname (Collection Inventory Audit)',
    summaryId: 'Audit fisik koleksi di rak menggunakan USB Barcode Scanner dan cetak Berita Acara.',
    summaryEn: 'Audit physical books on shelves with a USB Barcode Scanner and export official reports.',
    stepsId: [
      'Buat Sesi Stock Opname baru (misal: "Inventarisasi Semester Genap 2026").',
      'Arahkan kursor ke kotak scan dan tembak barcode buku di rak satu per satu.',
      'Centang "Tandai Rusak" jika buku ditemukan dalam kondisi rusak, lalu pantau progres Ada / Hilang / Rusak.',
      'Setelah selesai, klik "Berita Acara PDF" atau "Ekspor CSV" untuk laporan resmi perpustakaan.'
    ],
    stepsEn: [
      'Create a new Stock Opname session (e.g. "2026 Annual Shelf Audit").',
      'Focus the scanner input and scan book barcodes one by one along the shelves.',
      'Toggle "Mark Damaged" when needed and track Found / Missing / Damaged progress in real time.',
      'When finished, export the official Inventory Report PDF or CSV.'
    ],
    tipId: 'Sesi tersimpan otomatis di SQLite — Anda bisa menjeda dan melanjutkan besok tanpa kehilangan progres.',
    tipEn: 'Sessions persist in SQLite — pause and resume across multiple days without losing progress.'
  },
  {
    id: 'library-circulation',
    category: 'library',
    route: 'library-circulation',
    requiresModule: 'library',
    requiresCirculation: true,
    badge: 'Sub-Modul · v1.5',
    titleId: 'Sirkulasi Ringan & Cetak Kartu Anggota (CR80)',
    titleEn: 'Light Circulation & Member ID Cards (CR80)',
    summaryId: 'Peminjaman, pengembalian, denda keterlambatan otomatis, dan cetak kartu anggota barcode.',
    summaryEn: 'Book checkouts, returns, automatic overdue fines, and printable CR80 barcode member cards.',
    stepsId: [
      'Aktifkan sub-modul ini terlebih dahulu di menu "Kelola Modul" → Sirkulasi Ringan.',
      'Tambahkan data anggota pada tab "Daftar Anggota" (Siswa, Mahasiswa, Guru, Umum).',
      'Catat peminjaman di tab "Peminjaman & Pengembalian" (bisa scan barcode buku), lalu klik "Kembalikan" saat buku kembali.',
      'Cetak kartu anggota ukuran CR80 ber-barcode di tab "Cetak Kartu Anggota".'
    ],
    stepsEn: [
      'Enable this optional sub-module first in "Manage Modules" → Light Circulation.',
      'Register patrons in the "Members" tab (Student, Faculty, Staff, Public).',
      'Record loans in "Loans & Returns" (supports barcode lookup) and click "Return" to calculate overdue fines.',
      'Print CR80 barcode ID cards in the "Print Member Cards" tab.'
    ],
    tipId: 'Nominal denda harian dapat disesuaikan langsung di halaman Sirkulasi.',
    tipEn: 'Daily overdue fine rates can be configured directly inside the Circulation page.'
  },
  {
    id: 'library-stats',
    category: 'library',
    route: 'library-stats',
    requiresModule: 'library',
    badge: 'Pustakawan · v1.5',
    titleId: 'Dashboard Statistik Koleksi & Laporan Akreditasi DDC',
    titleEn: 'Collection Statistics & DDC Accreditation Report',
    summaryId: 'Lihat proporsi koleksi per 10 kelas utama DDC (000–900) dan cetak laporan akreditasi.',
    summaryEn: 'Inspect collection balance across 10 DDC main classes (000–900) and print accreditation reports.',
    stepsId: [
      'Buka menu "Statistik Akreditasi" untuk melihat ringkasan Total Judul, Eksemplar, Rasio, dan kelengkapan metadata.',
      'Gunakan toggle Judul / Eksemplar untuk membandingkan grafik batang DDC 000–900.',
      'Klik "Cetak Laporan Akreditasi (PDF)" untuk menghasilkan ringkasan siap lampir borang akreditasi.'
    ],
    stepsEn: [
      'Open "Accreditation Stats" to review Total Titles, Copies, Ratio, and ISBN/DDC completeness.',
      'Switch between Titles / Copies to inspect the 000–900 DDC bar chart and publication decades.',
      'Click "Export Accreditation Report (PDF)" for a printable summary with signature blocks.'
    ],
    tipId: 'Pastikan kelas DDC terisi di Katalog agar grafik 000–900 dan skor kelengkapan mencapai 100%.',
    tipEn: 'Fill DDC classes in the Catalog so the 000–900 distribution and completeness reach 100%.'
  },

  // ARCHIVIST
  {
    id: 'archives-list',
    category: 'archives',
    route: 'archives-list',
    requiresModule: 'archives',
    badge: 'Arsiparis · v1.0–1.6',
    titleId: 'Daftar Arsip, Kalkulator JRA, OCR Auto-Fill & Ekspor SRIKANDI / ANRI',
    titleEn: 'Archive Register, JRA Calculator, OCR Auto-Fill & SRIKANDI / ANRI Export',
    summaryId: 'Kelola berkas arsip dengan perhitungan retensi otomatis, lampiran digital, dan ekspor standar ANRI.',
    summaryEn: 'Manage archive records with automated retention schedules, digital attachments, and ANRI/SRIKANDI exports.',
    stepsId: [
      'Klik "Tambah Arsip" — Anda bisa menekan "Scan Gambar (OCR Auto-Fill)" untuk membaca teks scan surat secara otomatis.',
      'Saat mengetik Uraian Arsip, klik saran "Smart JRA Assist" agar Kode Klasifikasi, Retensi Aktif/Inaktif, dan Nasib Akhir terisi otomatis.',
      'Tautkan file PDF/JPG hasil scan pada bagian Lampiran Digital agar bisa dibuka 1 klik dari tabel.',
      'Gunakan kartu JRA Tracker untuk memfilter arsip Inaktif/Usul Musnah, lalu cetak Daftar Usul Musnah/Serah ANRI (PDF) atau ekspor SRIKANDI CSV.'
    ],
    stepsEn: [
      'Click "Add Archive" — optionally click "Scan Image (OCR Auto-Fill)" to extract number, year & subject from a scan.',
      'While typing the description, click a "Smart JRA Assist" chip to auto-fill classification code & retention years.',
      'Attach local PDF/JPG scan files in Digital Attachments for 1-click viewing from the table.',
      'Filter by JRA Tracker status and export ANRI Disposal/Transfer Lists (PDF) or SRIKANDI CSV.'
    ],
    tipId: 'Lampiran digital hanya menyimpan tautan path file lokal, sehingga ukuran database SQLite tetap ringan.',
    tipEn: 'Digital attachments store local file links rather than blobs, keeping your SQLite database fast and small.'
  },
  {
    id: 'archives-labels',
    category: 'archives',
    route: 'archives-labels',
    requiresModule: 'archives',
    badge: 'Arsiparis · v1.2',
    titleId: 'Cetak Label Boks & Map Arsip (+ QR Code Offline)',
    titleEn: 'Box & Folder Label Printer (+ Offline QR Code)',
    summaryId: 'Cetak label kardus boks dan map arsip lengkap dengan QR Code ringkasan isi boks.',
    summaryEn: 'Print standardized archive box and hanging folder labels with embedded offline QR codes.',
    stepsId: [
      'Buka "Label Boks & Map" — berkas dari Daftar Arsip otomatis dikelompokkan berdasarkan Nomor Boks.',
      'Aktifkan toggle "Sertakan QR Code" agar label memuat QR ringkasan kode boks, rak, dan jumlah berkas.',
      'Pilih tab Label Boks atau Label Map, pratinjau hasilnya, lalu klik "Ekspor PDF Siap Cetak".'
    ],
    stepsEn: [
      'Open "Box & Folder Labels" — records from the Archive Register are automatically grouped by Box Number.',
      'Enable "Include QR Code" to embed an offline SVG QR summary of box, rack, and file count.',
      'Choose Box Labels or Folder Labels, preview, and click "Export Print-Ready PDF".'
    ],
    tipId: 'QR Code dibuat 100% offline dalam format SVG vektor sehingga tetap tajam saat dicetak.',
    tipEn: 'QR codes are generated 100% offline as crisp vector SVGs for sharp printing.'
  },
  {
    id: 'archives-loans',
    category: 'archives',
    route: 'archives-loans',
    requiresModule: 'archives',
    badge: 'Arsiparis · v1.5',
    titleId: 'Bon Pinjam Arsip Fisik (Out-Card)',
    titleEn: 'Physical Archive Loans (Out-Card)',
    summaryId: 'Kontrol keluar-masuk berkas fisik antar unit kerja dan cetak Kartu Keluar Arsip (Out-Card).',
    summaryEn: 'Track physical file checkouts across departments and print official Out-Card slips.',
    stepsId: [
      'Klik "Catat Peminjaman" lalu pilih berkas arsip, nama peminjam, unit kerja, keperluan, dan jatuh tempo.',
      'Klik ikon cetak pada baris pinjaman untuk menghasilkan Bon Pinjam / Out-Card PDF yang diselipkan di boks arsip.',
      'Pantau badge merah "Terlambat" jika melewati jatuh tempo, dan klik "Tandai Kembali" saat berkas dikembalikan.'
    ],
    stepsEn: [
      'Click "Record Checkout", choose the archive record, borrower, department, purpose, and due date.',
      'Click the print icon to generate an official Out-Card PDF slip to place inside the archive box.',
      'Track overdue items with red badges and click "Mark Returned" once the file is back.'
    ],
    tipId: 'Snapshot lokasi rak & boks disimpan di bon pinjam agar petugas tahu persis tempat mengembalikan berkas.',
    tipEn: 'Rack and box snapshots are saved on each loan so staff know exactly where to re-file returned items.'
  },
  {
    id: 'archives-depot',
    category: 'archives',
    route: 'archives-depot',
    requiresModule: 'archives',
    badge: 'Arsiparis · v1.5',
    titleId: 'Peta Rak & Kapasitas Boks (Depot Map)',
    titleEn: 'Depot Rack & Box Capacity Map',
    summaryId: 'Visualisasi posisi fisik rak → boks → isi berkas serta pemantauan boks yang penuh.',
    summaryEn: 'Visualize physical rack → box → file layout and monitor full or available storage boxes.',
    stepsId: [
      'Atur batas "Kapasitas Maks/Boks" (default 25 berkas) sesuai ukuran boks fisik instansi Anda.',
      'Warna indikator otomatis berubah: Hijau (tersedia), Kuning (hampir penuh ≥75%), Merah (penuh ≥100%).',
      'Klik kartu boks mana saja untuk melihat daftar seluruh berkas di dalamnya tanpa membuka Daftar Arsip.'
    ],
    stepsEn: [
      'Adjust "Max Capacity/Box" (default 25 files) to match your physical archive boxes.',
      'Fill bars update automatically: Emerald (available), Amber (≥75% full), Rose (≥100% full).',
      'Click any box card to inspect every archive record stored inside it.'
    ],
    tipId: 'Gunakan kotak pencarian untuk langsung menemukan di rak dan boks mana suatu berkas tersimpan.',
    tipEn: 'Use the search box to locate the exact rack and box holding a specific archive record.'
  },

  // UTILITIES & TEAM
  {
    id: 'pdf-toolkit',
    category: 'utilities',
    route: 'pdf-toolkit',
    badge: 'Utilitas · v1.3–1.6',
    titleId: 'PDF Toolkit Offline & OCR Scan (ID / EN)',
    titleEn: 'Offline PDF Toolkit & OCR Scan (ID / EN)',
    summaryId: '8 alat PDF & OCR 100% lokal: Gabung, Pisah, Gambar ke PDF, Kompresi, Watermark, Nomor Halaman, Rotasi/Hapus & OCR.',
    summaryEn: '8 local PDF & OCR tools: Merge, Split, Images-to-PDF, Optimize, Watermark, Page Numbers, Rotate/Delete & OCR.',
    stepsId: [
      'Pilih tab alat yang dibutuhkan (Gabung PDF, Pisah PDF, Gambar ke PDF A4/F4, Kompresi, Watermark, Nomor Halaman, atau Rotasi & Hapus).',
      'Setelah selesai memproses, gunakan kartu "Alur Lanjut Otomatis" untuk langsung mengirim hasil ke Batch Renamer atau menautkan ke Daftar Arsip.',
      'Pada tab "OCR Scan (ID/EN)", pilih gambar scan (JPG/PNG), pilih bahasa (ID / EN / ID+EN), lalu klik "Jalankan OCR".',
      'Hasil teks OCR dapat disalin, disimpan ke .txt, atau dikirim 1-klik menjadi draf berkas baru di Daftar Arsip.'
    ],
    stepsEn: [
      'Pick any tool tab (Merge, Split, Images-to-PDF A4/F4, Optimize, Watermark, Page Numbers, or Rotate & Delete).',
      'Use the "Next-Step Workflow" card after processing to send output straight to Batch Renamer or attach to an Archive.',
      'In "OCR Scan (ID/EN)", select a scanned image (JPG/PNG), choose language (ID / EN / ID+EN), and run OCR.',
      'Copy extracted text, save as .txt, or click "Create Archive Record from OCR" to pre-fill the Archive form.'
    ],
    tipId: 'OCR mengunduh data bahasa ke cache lokal pada pemakaian pertama per bahasa, setelah itu 100% offline.',
    tipEn: 'OCR caches language models locally on first use per language, then runs 100% offline.'
  },
  {
    id: 'renamer',
    category: 'utilities',
    route: 'renamer',
    badge: 'Utilitas · v1.0–1.3',
    titleId: 'Batch File Renamer & Preset Pola',
    titleEn: 'Batch File Renamer & Pattern Presets',
    summaryId: 'Ubah nama ratusan file scan atau e-book sekaligus dengan pola token & Undo aman.',
    summaryEn: 'Bulk rename hundreds of scanned files or e-books with custom tokens & safe Undo.',
    stepsId: [
      'Klik "Pilih File" atau "Pilih Folder" untuk memuat daftar file yang akan dirapikan.',
      'Susun pola menggunakan token seperti {YYYY}, {MM}, {DD}, {SEQ3}, {SEQ4}, {KodeKlasifikasi}, atau pilih Preset tersimpan.',
      'Periksa pratinjau "Nama Lama → Nama Baru", lalu klik "Jalankan Rename".',
      'Jika ada kekeliruan, klik tombol "Undo Rename Terakhir" untuk mengembalikan semua nama file semula.'
    ],
    stepsEn: [
      'Click "Select Files" or "Select Folder" to load files you want to rename.',
      'Build a pattern with tokens like {YYYY}, {MM}, {DD}, {SEQ3}, {SEQ4}, {KodeKlasifikasi}, or load a saved Preset.',
      'Verify the "Old Name → New Name" preview table, then click "Run Rename".',
      'Need to revert? Click "Undo Last Rename" to safely restore all original filenames.'
    ],
    tipId: 'Simpan pola penamaan baku instansi sebagai Preset agar tim Anda selalu memakai format yang seragam.',
    tipEn: 'Save your institution’s naming standard as a Preset so your team stays consistent.'
  },
  {
    id: 'team-sync',
    category: 'utilities',
    route: 'team-sync',
    badge: 'Kolaborasi · v2.0',
    titleId: 'Sinkronisasi Tim (.lastudio-sync), LAN Sync & Audit Log',
    titleEn: 'Team Sync (.lastudio-sync), LAN Sync & Audit Log',
    summaryId: 'Gabungkan hasil kerja beberapa laptop dengan resolusi konflik, sinkronisasi Folder Bersama, dan lacak Audit Log.',
    summaryEn: 'Merge work across multiple laptops with conflict resolution, Shared Folder / LAN sync, and Audit Logs.',
    stepsId: [
      'Tab Paket Sinkronisasi: Staf mengekspor file .lastudio-sync, lalu ketua tim memilih file tersebut untuk melihat pratinjau data baru vs duplikat.',
      'Pilih strategi konflik (Lewati Duplikat / Timpa dengan Data Masuk / Simpan Keduanya) lalu klik "Terapkan Penggabungan".',
      'Tab Folder Bersama / LAN Sync: Hubungkan ke folder jaringan (SMB/NAS) atau Google Drive/OneDrive Desktop, lalu gunakan 1-klik Push & Pull.',
      'Tab Audit Log: Pantau riwayat aktivitas sinkronisasi & pengelolaan data, filter per kategori, atau ekspor ke CSV.'
    ],
    stepsEn: [
      'Sync Package tab: Staff export a .lastudio-sync file; the lead imports it to preview new records vs duplicates.',
      'Choose a conflict strategy (Skip Duplicates / Overwrite with Incoming / Keep Both) and click "Apply Merge".',
      'Shared Folder / LAN Sync tab: Link a network share (SMB/NAS) or Google Drive/OneDrive folder for 1-click Push & Pull with lockfile safety.',
      'Audit Log tab: Review chronological team/sync activities, filter by category, or export to CSV.'
    ],
    tipId: 'Folder Bersama memakai file kunci (la-studio-sync.lock) agar 2 staf tidak menimpa file secara bersamaan.',
    tipEn: 'Shared Folder Sync uses a lockfile (la-studio-sync.lock) so two staff members never overwrite each other.'
  },

  // WORKSPACE & SHORTCUTS
  {
    id: 'workspace-settings',
    category: 'workspace',
    route: 'settings',
    badge: 'Sistem · v1.1–1.4',
    titleId: 'Multi-Workspace, Kamus DDC/JRA Kustom, Backup & Pintasan Ctrl+K',
    titleEn: 'Multi-Workspace, Custom DDC/JRA Dictionaries, Backup & Ctrl+K',
    summaryId: 'Pisahkan database per proyek, impor kamus instansi, backup 1-klik, dan navigasi instan lewat keyboard.',
    summaryEn: 'Separate SQLite databases per project, import custom dictionaries, 1-click backups, and instant keyboard search.',
    stepsId: [
      'Tekan Ctrl+K kapan saja (atau klik "Cari cepat" di topbar) untuk mencari buku, arsip, boks, pindah workspace, atau ganti bahasa/tema.',
      'Gunakan pemilih Workspace di sidebar atau menu Pengaturan untuk memisahkan database antar unit kerja/proyek.',
      'Impor CSV Kamus DDC & JRA milik instansi di Pengaturan agar muncul di Autocomplete dan Smart Assist.',
      'Lakukan Backup Database (.sqlite) secara berkala di Pengaturan untuk cadangan keamanan data.'
    ],
    stepsEn: [
      'Press Ctrl+K anytime (or click "Quick search" in the topbar) to search books, archives, boxes, workspaces, or toggle theme/language.',
      'Use the Workspace switcher in the sidebar or Settings to isolate databases per project or department.',
      'Import institutional DDC & JRA CSV dictionaries in Settings to power Autocomplete and Smart Assist.',
      'Create regular 1-click Database Backups (.sqlite) in Settings to safeguard your records.'
    ],
    tipId: 'Seluruh tampilan UI dan template cetak PDF dapat diganti seketika antara Bahasa Indonesia dan English.',
    tipEn: 'All UI screens and printable PDF templates switch instantaneously between Bahasa Indonesia and English.'
  }
]

export function StudioGuideModal({ open, onClose }: StudioGuideModalProps): React.JSX.Element | null {
  const { settings, setRoute } = useAppStore()
  const { isEn, tr } = useLang()

  const [category, setCategory] = useState<GuideCategory>('all')
  const [query, setQuery] = useState('')
  const [expandedId, setExpandedId] = useState<string>('library-catalog')

  const filteredGuides = useMemo(() => {
    const q = query.trim().toLowerCase()
    return GUIDE_ITEMS.filter((item) => {
      if (category !== 'all' && item.category !== category) return false
      if (!q) return true
      const hay = [
        item.titleId,
        item.titleEn,
        item.summaryId,
        item.summaryEn,
        item.badge,
        ...item.stepsId,
        ...item.stepsEn
      ]
        .join(' ')
        .toLowerCase()
      return hay.includes(q)
    })
  }, [category, query])

  if (!open) return null

  const canOpenRoute = (item: GuideItem): boolean => {
    if (!item.route) return false
    if (item.requiresModule && !settings.enabledModules.includes(item.requiresModule)) return false
    if (item.requiresCirculation && !settings.circulationEnabled) return false
    return true
  }

  const handleOpenTool = (item: GuideItem): void => {
    if (canOpenRoute(item) && item.route) {
      setRoute(item.route)
      onClose()
    } else {
      setRoute('modules')
      onClose()
    }
  }

  const categories: Array<{ id: GuideCategory; label: string }> = [
    { id: 'all', label: tr('Semua (13)', 'All (13)') },
    { id: 'library', label: tr('Pustakawan', 'Librarian') },
    { id: 'archives', label: tr('Arsiparis', 'Archivist') },
    { id: 'utilities', label: tr('Utilitas & Tim', 'Utilities & Team') },
    { id: 'workspace', label: tr('Sistem & Tips', 'System & Tips') }
  ]

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="la-panel flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[var(--la-border-strong)] shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[var(--la-border)] px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--la-surface-subtle)] text-[var(--la-accent)] ring-1 ring-[var(--la-border)]">
              <BookOpenCheck className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-semibold tracking-[-0.01em] text-[var(--la-ink)]">
                  {tr('Panduan Penggunaan LA Studio', 'LA Studio User Guide')}
                </h2>
                <span className="rounded-md bg-[var(--la-accent)]/15 px-2 py-0.5 font-mono text-[10px] font-bold text-[var(--la-accent)]">
                  v2.0.0
                </span>
              </div>
              <p className="text-xs text-[var(--la-ink-muted)]">
                {tr(
                  'Langkah cepat menggunakan seluruh fitur Pustakawan, Arsiparis, PDF/OCR Offline, dan Sinkronisasi Tim.',
                  'Quick step-by-step manual for all Librarian, Archivist, Offline PDF/OCR, and Team Sync tools.'
                )}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={tr('Tutup', 'Close')}
            className="rounded-lg p-1.5 text-[var(--la-ink-muted)] hover:bg-[var(--la-surface-subtle)] hover:text-[var(--la-ink)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Filter & Search Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--la-border)] bg-[var(--la-surface-subtle)]/50 px-6 py-3">
          <div className="flex flex-wrap gap-1.5">
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(cat.id)}
                className={cn(
                  'rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors',
                  category === cat.id
                    ? 'bg-[var(--la-ink)] text-[var(--la-surface)]'
                    : 'border border-[var(--la-border)] bg-[var(--la-surface)] text-[var(--la-ink-secondary)] hover:text-[var(--la-ink)]'
                )}
              >
                {cat.label}
              </button>
            ))}
          </div>

          <div className="relative min-w-[220px] flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute top-2 left-2.5 h-3.5 w-3.5 text-[var(--la-ink-muted)]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={tr('Cari fitur (misal: OCR, SRIKANDI, JRA)...', 'Search tool (e.g. OCR, SRIKANDI, JRA)...')}
              className="la-input w-full rounded-lg bg-[var(--la-surface)] py-1.5 pr-3 pl-8 text-xs"
            />
          </div>
        </div>

        {/* Guide List */}
        <div className="flex-1 space-y-2.5 overflow-y-auto px-6 py-4">
          {filteredGuides.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[var(--la-border)] py-10 text-center text-xs text-[var(--la-ink-muted)]">
              {tr('Tidak ada panduan yang cocok dengan kata kunci tersebut.', 'No guide matches your search keyword.')}
            </div>
          ) : (
            filteredGuides.map((item) => {
              const isOpen = expandedId === item.id || query.trim().length > 0
              const enabled = canOpenRoute(item)
              const steps = isEn ? item.stepsEn : item.stepsId
              return (
                <div
                  key={item.id}
                  className="overflow-hidden rounded-xl border border-[var(--la-border)] bg-[var(--la-surface)] transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => setExpandedId(isOpen && !query.trim() ? '' : item.id)}
                    className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-[var(--la-surface-subtle)]/60"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-semibold text-[var(--la-ink)]">
                          {isEn ? item.titleEn : item.titleId}
                        </span>
                        <span className="rounded border border-[var(--la-border)] bg-[var(--la-surface-subtle)] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[var(--la-ink-muted)]">
                          {item.badge}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-[var(--la-ink-secondary)]">
                        {isEn ? item.summaryEn : item.summaryId}
                      </p>
                    </div>
                    {isOpen ? (
                      <ChevronUp className="h-4 w-4 shrink-0 text-[var(--la-ink-muted)]" />
                    ) : (
                      <ChevronDown className="h-4 w-4 shrink-0 text-[var(--la-ink-muted)]" />
                    )}
                  </button>

                  {isOpen && (
                    <div className="space-y-3 border-t border-[var(--la-border)] bg-[var(--la-surface-subtle)]/35 px-4 py-3.5 text-xs">
                      <ol className="space-y-1.5 text-[var(--la-ink-secondary)]">
                        {steps.map((stepText, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <span className="mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full bg-[var(--la-ink)]/10 font-mono text-[10px] font-bold text-[var(--la-ink)]">
                              {idx + 1}
                            </span>
                            <span className="leading-relaxed">{stepText}</span>
                          </li>
                        ))}
                      </ol>

                      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--la-border)] pt-3">
                        <div className="flex items-start gap-1.5 text-[11px] text-[var(--la-ink-muted)]">
                          <Lightbulb className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" />
                          <span>
                            <strong>{tr('Tips:', 'Tip:')}</strong> {isEn ? item.tipEn : item.tipId}
                          </span>
                        </div>

                        {item.route && (
                          <button
                            type="button"
                            onClick={() => handleOpenTool(item)}
                            className={cn(
                              'inline-flex shrink-0 items-center gap-1 rounded-lg px-3 py-1.5 text-[11px] font-semibold transition-colors',
                              enabled
                                ? 'bg-[var(--la-ink)] text-[var(--la-surface)] hover:opacity-90'
                                : 'border border-[var(--la-border)] bg-[var(--la-surface)] text-[var(--la-ink-secondary)] hover:text-[var(--la-ink)]'
                            )}
                          >
                            {enabled
                              ? tr('Buka Alat', 'Open Tool')
                              : tr('Aktifkan di Kelola Modul', 'Enable in Modules')}
                            <ArrowRight className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )
            })
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--la-border)] bg-[var(--la-surface-subtle)]/60 px-6 py-3 text-[11px] text-[var(--la-ink-muted)]">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <Keyboard className="h-3.5 w-3.5 text-[var(--la-accent)]" />
              <kbd className="rounded border border-[var(--la-border)] bg-[var(--la-surface)] px-1.5 py-0.5 font-mono text-[10px]">
                Ctrl+K
              </kbd>{' '}
              {tr('Pencarian Global & Lompat Menu', 'Global Search & Quick Jump')}
            </span>
            <span className="inline-flex items-center gap-1">
              <ShieldCheck className="h-3.5 w-3.5 text-[var(--la-archives)]" />
              {tr('100% Local-First & Bilingual (ID/EN)', '100% Local-First & Bilingual (ID/EN)')}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-[var(--la-ink)] px-3.5 py-1.5 text-xs font-semibold text-[var(--la-surface)]"
          >
            {tr('Mengerti', 'Got It')}
          </button>
        </div>
      </div>
    </div>
  )
}

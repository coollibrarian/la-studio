import type { AppLanguage, RouteId } from '../../../shared/types'
import { useAppStore } from '../stores/use-app-store'

interface RouteCopy {
  title: string
  subtitle: string
}

interface Dictionary {
  appSubtitleFallback: string
  localDbBadge: string
  nav: {
    workspace: string
    librarian: string
    archivist: string
    utilities: string
    hub: string
    catalog: string
    bookLabels: string
    stockOpname: string
    circulation: string
    libraryStats: string
    archivesList: string
    archiveLabels: string
    archiveLoans: string
    depotMap: string
    renamer: string
    pdfToolkit: string
    teamSync: string
    profile: string
    modules: string
    settings: string
    lightMode: string
    darkMode: string
    collapseSidebar: string
    expandSidebar: string
    newWorkspaceBtn: string
    selectWorkspaceAria: string
    quickSearchBtn: string
    quickSearchShortcut: string
  }
  commandPalette: {
    placeholder: string
    emptyTitle: string
    emptyHint: string
    sectionNavigation: string
    sectionBooks: string
    sectionArchives: string
    sectionWorkspaces: string
    sectionActions: string
    activeWorkspaceBadge: string
    switchThemeAction: string
    switchLanguageAction: string
    footerNavigate: string
    footerOpen: string
    footerClose: string
  }
  routes: Record<RouteId, RouteCopy>
  settings: {
    institutionTitle: string
    institutionDesc: string
    institutionPlaceholder: string
    save: string
    saved: string
    languageTitle: string
    languageDesc: string
    themeTitle: string
    themeDesc: string
    themeLight: string
    themeDark: string
    themeSystem: string
    storageTitle: string
    storageDesc: string
    loadingDb: string
    backupBtn: string
    backingUp: string
    restoreBtn: string
    restoring: string
    backupNote: string
    restoreConfirmTitle: string
    restoreConfirmDesc: string
    restoreCurrentData: string
    restoreBackupData: string
    restoreCancel: string
    restoreConfirmBtn: string
    onboardingTitle: string
    onboardingDesc: string
    showAgain: string
  }
  hub: {
    activeMode: string
    bothModes: string
    librarianMode: string
    archivistMode: string
    utilitiesOnly: string
    bookCatalog: string
    titlesUnit: string
    archiveFiles: string
    filesUnit: string
    manageModules: string
    open: string
  }
  modules: {
    active: string
    inactive: string
    offlineNote: string
    activate: string
    deactivate: string
    coreTitle: string
    coreDesc: string
    builtIn: string
  }
}

const DICTIONARIES: Record<AppLanguage, Dictionary> = {
  id: {
    appSubtitleFallback: 'Perpustakaan & Arsip',
    localDbBadge: 'SQLite Lokal',
    nav: {
      workspace: 'Ruang Kerja',
      librarian: 'Pustakawan',
      archivist: 'Arsiparis',
      utilities: 'Utilitas',
      hub: 'Studio Hub',
      catalog: 'Katalog Cepat',
      bookLabels: 'Label & Barcode',
      stockOpname: 'Stock Opname',
      circulation: 'Sirkulasi & Anggota',
      libraryStats: 'Statistik Akreditasi',
      archivesList: 'Daftar Arsip & JRA',
      archiveLabels: 'Label Boks & Map',
      archiveLoans: 'Bon Pinjam Arsip',
      depotMap: 'Peta Rak & Boks',
      renamer: 'Batch File Renamer',
      pdfToolkit: 'PDF Toolkit Offline',
      teamSync: 'Sinkronisasi Tim & Audit',
      profile: 'Profil',
      modules: 'Kelola Modul',
      settings: 'Pengaturan',
      lightMode: 'Mode Terang',
      darkMode: 'Mode Gelap',
      collapseSidebar: 'Lipat sidebar',
      expandSidebar: 'Buka sidebar',
      newWorkspaceBtn: '+ Baru',
      selectWorkspaceAria: 'Pilih Workspace Aktif',
      quickSearchBtn: 'Cari cepat...',
      quickSearchShortcut: 'Ctrl+K'
    },
    commandPalette: {
      placeholder: 'Cari buku, arsip, boks, workspace, atau lompat ke menu...',
      emptyTitle: 'Tidak ada hasil ditemukan',
      emptyHint: 'Coba kata kunci lain seperti judul buku, ISBN, kode arsip, nomor boks, atau nama alat.',
      sectionNavigation: 'Navigasi & Alat',
      sectionBooks: 'Katalog Buku',
      sectionArchives: 'Daftar Arsip',
      sectionWorkspaces: 'Workspace',
      sectionActions: 'Aksi Cepat',
      activeWorkspaceBadge: 'Aktif',
      switchThemeAction: 'Ganti Tema (Terang / Gelap)',
      switchLanguageAction: 'Ganti Bahasa (Indonesia ↔ English)',
      footerNavigate: 'Navigasi',
      footerOpen: 'Buka',
      footerClose: 'Tutup'
    },
    routes: {
      hub: {
        title: 'Studio Hub',
        subtitle: 'Direktori alat bantu kerja perpustakaan dan kearsipan untuk berbagai instansi'
      },
      'library-catalog': {
        title: 'Katalog Cepat & Ekspor SLiMS',
        subtitle: 'Input metadata buku via ISBN atau manual, lalu ekspor ke CSV SLiMS / Excel'
      },
      'library-labels': {
        title: 'Generator Nomor Panggil & Label',
        subtitle: 'Panduan DDC umum, susun Call Number, dan cetak stiker punggung + barcode PDF'
      },
      'library-stock-opname': {
        title: 'Stock Opname (Inventarisasi Koleksi)',
        subtitle: 'Scan barcode buku di rak, cocokkan dengan katalog lokal, dan buat Berita Acara'
      },
      'library-circulation': {
        title: 'Sirkulasi Ringan & Kartu Anggota',
        subtitle: 'Catat peminjaman/pengembalian buku, hitung keterlambatan, dan cetak kartu anggota'
      },
      'library-stats': {
        title: 'Statistik Koleksi & Akreditasi DDC',
        subtitle: 'Analisis sebaran koleksi per kelas DDC (000–900) dan laporan borang akreditasi'
      },
      'archives-list': {
        title: 'Daftar Arsip & Kalkulator JRA',
        subtitle: 'Pemberkasan arsip instansi & organisasi dengan penghitungan jadwal retensi otomatis'
      },
      'archives-labels': {
        title: 'Cetak Label Boks & Map Arsip',
        subtitle: 'Susun label standar siap tempel untuk kardus boks dan map arsip'
      },
      'archives-loans': {
        title: 'Bon Pinjam Arsip Fisik (Out-Card)',
        subtitle: 'Kontrol keluar-masuk berkas fisik, jatuh tempo pengembalian, dan cetak Out-Card PDF'
      },
      'archives-depot': {
        title: 'Peta Rak & Kapasitas Boks (Depot Map)',
        subtitle: 'Visualisasi lokasi fisik rak, lemari, kapasitas boks, dan daftar isi berkas'
      },
      renamer: {
        title: 'Batch File Renamer',
        subtitle: 'Ubah nama ratusan file scan dokumen atau e-book dengan pola kustom aman'
      },
      'pdf-toolkit': {
        title: 'PDF Toolkit Offline',
        subtitle: 'Gabung, pisah, gambar ke PDF, kompresi, watermark, nomor halaman & rotasi 100% lokal'
      },
      'team-sync': {
        title: 'Sinkronisasi Tim & Audit Log',
        subtitle: 'Ekspor/gabung paket .lastudio-sync, sinkronisasi Folder Bersama / LAN, dan riwayat aktivitas'
      },
      profile: {
        title: 'Profil Pengguna & Instansi',
        subtitle: 'Kelola identitas petugas, jabatan, jenis instansi, dan unit kerja'
      },
      modules: {
        title: 'Kelola Modul',
        subtitle: 'Atur modul Pustakawan dan Arsiparis yang tampil di ruang kerjamu'
      },
      settings: {
        title: 'Pengaturan',
        subtitle: 'Identitas instansi, bahasa, tema tampilan, dan informasi database lokal'
      }
    },
    settings: {
      institutionTitle: 'Identitas Lembaga / Instansi',
      institutionDesc: 'Nama ini tampil di sidebar dan otomatis digunakan pada kop label cetak PDF.',
      institutionPlaceholder: 'Contoh: Perpustakaan Universitas / Instansi / Sekolah',
      save: 'Simpan',
      saved: 'Tersimpan',
      languageTitle: 'Bahasa Tampilan',
      languageDesc: 'Pilih bahasa antarmuka aplikasi. Perubahan langsung diterapkan secara otomatis.',
      themeTitle: 'Tema Tampilan',
      themeDesc: 'Pilih tampilan yang paling nyaman untuk mata sesuai pencahayaan ruanganmu.',
      themeLight: 'Terang (Gading)',
      themeDark: 'Gelap (Obsidian)',
      themeSystem: 'Ikuti Sistem',
      storageTitle: 'Penyimpanan Lokal (SQLite)',
      storageDesc: 'Semua data katalog, arsip, dan pengaturan tersimpan aman secara lokal di komputermu.',
      loadingDb: 'Memuat lokasi database...',
      backupBtn: 'Backup Database',
      backingUp: 'Menyimpan Backup...',
      restoreBtn: 'Restore Database',
      restoring: 'Memulihkan...',
      backupNote:
        'Backup mencakup seluruh data buku, arsip, kamus DDC/JRA, profil instansi, dan pengaturan dalam satu file .sqlite.',
      restoreConfirmTitle: 'Konfirmasi Pemulihan Database',
      restoreConfirmDesc:
        'Data aktif saat ini akan digantikan dengan isi file backup berikut. Salinan pengaman (.sqlite.bak) akan dibuat otomatis sebelum proses berlangsung.',
      restoreCurrentData: 'Data Saat Ini',
      restoreBackupData: 'Isi File Backup',
      restoreCancel: 'Batal',
      restoreConfirmBtn: 'Ya, Pulihkan Database',
      onboardingTitle: 'Ulangi Layar Selamat Datang',
      onboardingDesc: 'Menampilkan kembali layar pemilihan mode awal tanpa menghapus data yang tersimpan.',
      showAgain: 'Tampilkan Lagi'
    },
    hub: {
      activeMode: 'Mode Aktif',
      bothModes: 'Pustakawan & Arsiparis',
      librarianMode: 'Mode Pustakawan',
      archivistMode: 'Mode Arsiparis',
      utilitiesOnly: 'Utilitas Saja',
      bookCatalog: 'Katalog Buku',
      titlesUnit: 'judul',
      archiveFiles: 'Berkas Arsip',
      filesUnit: 'berkas',
      manageModules: 'Kelola Modul',
      open: 'Buka'
    },
    modules: {
      active: 'Aktif',
      inactive: 'Nonaktif',
      offlineNote: 'Tersedia offline (paket lokal)',
      activate: 'Aktifkan Modul',
      deactivate: 'Nonaktifkan Modul',
      coreTitle: 'Utilitas Inti: Batch File Renamer',
      coreDesc: 'Selalu aktif sebagai alat bantu bersama untuk merapikan file scan dan e-book.',
      builtIn: 'Bawaan'
    }
  },
  en: {
    appSubtitleFallback: 'Library & Archives',
    localDbBadge: 'Local SQLite',
    nav: {
      workspace: 'Workspace',
      librarian: 'Librarian',
      archivist: 'Archivist',
      utilities: 'Utilities',
      hub: 'Studio Hub',
      catalog: 'Quick Catalog',
      bookLabels: 'Labels & Barcodes',
      stockOpname: 'Stock Opname',
      circulation: 'Circulation & Members',
      libraryStats: 'Accreditation Stats',
      archivesList: 'Archives & JRA',
      archiveLabels: 'Box & Folder Labels',
      archiveLoans: 'Archive Out-Cards',
      depotMap: 'Depot Rack Map',
      renamer: 'Batch File Renamer',
      pdfToolkit: 'Offline PDF Toolkit',
      teamSync: 'Team Sync & Audit',
      profile: 'Profile',
      modules: 'Manage Modules',
      settings: 'Settings',
      lightMode: 'Light Mode',
      darkMode: 'Dark Mode',
      collapseSidebar: 'Collapse sidebar',
      expandSidebar: 'Expand sidebar',
      newWorkspaceBtn: '+ New',
      selectWorkspaceAria: 'Select Active Workspace',
      quickSearchBtn: 'Quick search...',
      quickSearchShortcut: 'Ctrl+K'
    },
    commandPalette: {
      placeholder: 'Search books, archives, boxes, workspaces, or jump to a tool...',
      emptyTitle: 'No matching results',
      emptyHint: 'Try another keyword such as book title, ISBN, archive code, box number, or tool name.',
      sectionNavigation: 'Navigation & Tools',
      sectionBooks: 'Book Catalog',
      sectionArchives: 'Archive Register',
      sectionWorkspaces: 'Workspaces',
      sectionActions: 'Quick Actions',
      activeWorkspaceBadge: 'Active',
      switchThemeAction: 'Toggle Theme (Light / Dark)',
      switchLanguageAction: 'Switch Language (English ↔ Bahasa Indonesia)',
      footerNavigate: 'Navigate',
      footerOpen: 'Open',
      footerClose: 'Close'
    },
    routes: {
      hub: {
        title: 'Studio Hub',
        subtitle: 'Companion workbench directory for libraries and archives across institutions'
      },
      'library-catalog': {
        title: 'Quick Catalog & SLiMS Export',
        subtitle: 'Catalog books via ISBN lookup or manual entry, then export to SLiMS CSV / Excel'
      },
      'library-labels': {
        title: 'Call Number Generator & Labels',
        subtitle: 'General DDC directory, Call Number builder, and printable spine + barcode PDF'
      },
      'library-stock-opname': {
        title: 'Stock Opname (Collection Inventory)',
        subtitle: 'Scan shelf barcodes against your local catalog and export inventory reports'
      },
      'library-circulation': {
        title: 'Light Circulation & Member Cards',
        subtitle: 'Track book loans/returns, automatic overdue fines, and printable member ID cards'
      },
      'library-stats': {
        title: 'Collection Statistics & DDC Accreditation',
        subtitle: 'Analyze DDC (000–900) collection balance and export accreditation summary reports'
      },
      'archives-list': {
        title: 'Archive Register & JRA Calculator',
        subtitle: 'Manage institutional archive records with automatic retention schedule status'
      },
      'archives-labels': {
        title: 'Box & Folder Label Printer',
        subtitle: 'Generate printable standard labels for archive boxes and hanging folders'
      },
      'archives-loans': {
        title: 'Physical Archive Loans (Out-Card)',
        subtitle: 'Track physical file checkouts, due dates, returns, and printable Out-Card PDFs'
      },
      'archives-depot': {
        title: 'Rack & Box Capacity Map (Depot Map)',
        subtitle: 'Visualize physical shelf locations, box capacity, and quick box contents inspection'
      },
      renamer: {
        title: 'Batch File Renamer',
        subtitle: 'Bulk rename scanned documents or e-books with custom patterns and safe undo'
      },
      'pdf-toolkit': {
        title: 'Offline PDF Toolkit',
        subtitle: 'Merge, split, images-to-PDF, optimize, watermark, page numbers & rotate 100% locally'
      },
      'team-sync': {
        title: 'Team Sync & Audit Log',
        subtitle: 'Export/merge .lastudio-sync packages, Shared Folder / LAN sync, and activity audit logs'
      },
      profile: {
        title: 'User & Institution Profile',
        subtitle: 'Manage staff identity, position, institution type, and department'
      },
      modules: {
        title: 'Manage Modules',
        subtitle: 'Enable or disable Librarian and Archivist modules in your workspace anytime'
      },
      settings: {
        title: 'Settings',
        subtitle: 'Institution identity, display language, theme, and local database info'
      }
    },
    settings: {
      institutionTitle: 'Institution / Organization Name',
      institutionDesc: 'Shown in the sidebar and automatically printed on PDF label headers.',
      institutionPlaceholder: 'Example: University Library / Records Center / School',
      save: 'Save',
      saved: 'Saved',
      languageTitle: 'Display Language',
      languageDesc: 'Choose the application interface language. Changes take effect immediately.',
      themeTitle: 'Appearance Theme',
      themeDesc: 'Choose the most comfortable theme for your workspace lighting.',
      themeLight: 'Light (Ivory)',
      themeDark: 'Dark (Obsidian)',
      themeSystem: 'System Default',
      storageTitle: 'Local Storage (SQLite)',
      storageDesc: 'All catalog items, archives, and preferences are stored locally on your computer.',
      loadingDb: 'Loading database path...',
      backupBtn: 'Backup Database',
      backingUp: 'Creating Backup...',
      restoreBtn: 'Restore Database',
      restoring: 'Restoring...',
      backupNote:
        'Backup includes all books, archives, DDC/JRA dictionaries, institution profile, and settings in one .sqlite file.',
      restoreConfirmTitle: 'Confirm Database Restore',
      restoreConfirmDesc:
        'Your current active data will be replaced with the selected backup file. A safety copy (.sqlite.bak) will be created automatically first.',
      restoreCurrentData: 'Current Data',
      restoreBackupData: 'Backup File Contents',
      restoreCancel: 'Cancel',
      restoreConfirmBtn: 'Yes, Restore Database',
      onboardingTitle: 'Show Welcome Screen Again',
      onboardingDesc: 'Re-open the initial mode picker without deleting any of your saved records.',
      showAgain: 'Show Again'
    },
    hub: {
      activeMode: 'Active Mode',
      bothModes: 'Librarian & Archivist',
      librarianMode: 'Librarian Mode',
      archivistMode: 'Archivist Mode',
      utilitiesOnly: 'Utilities Only',
      bookCatalog: 'Book Catalog',
      titlesUnit: 'titles',
      archiveFiles: 'Archive Records',
      filesUnit: 'records',
      manageModules: 'Manage Modules',
      open: 'Open'
    },
    modules: {
      active: 'Active',
      inactive: 'Inactive',
      offlineNote: 'Available offline (built-in local module)',
      activate: 'Enable Module',
      deactivate: 'Disable Module',
      coreTitle: 'Core Utility: Batch File Renamer',
      coreDesc: 'Always enabled as a shared utility for organizing scanned documents and e-books.',
      builtIn: 'Built-in'
    }
  }
}

export function getDictionary(language: AppLanguage): Dictionary {
  return DICTIONARIES[language] ?? DICTIONARIES.id
}

export function pickLang(language: AppLanguage, id: string, en: string): string {
  return language === 'en' ? en : id
}

export function useI18n(): Dictionary {
  const language = useAppStore((s) => s.settings.language)
  return DICTIONARIES[language] ?? DICTIONARIES.id
}

export function useLang(): {
  lang: AppLanguage
  isEn: boolean
  tr: (id: string, en: string) => string
} {
  const lang = useAppStore((s) => s.settings.language)
  const isEn = lang === 'en'
  const tr = (id: string, en: string): string => (isEn ? en : id)
  return { lang, isEn, tr }
}

export type Lang = 'id' | 'en'

export type ModuleKey = 'librarian' | 'archivist' | 'utilities' | 'sync'

export interface FeatureBullet {
  title: string
  detail: string
  tag?: string
}

export interface ModuleTabContent {
  key: ModuleKey
  label: string
  headline: string
  summary: string
  features: FeatureBullet[]
}

export interface FaqItem {
  question: string
  answer: string
}

export interface SiteCopy {
  nav: {
    features: string
    workflow: string
    download: string
    faq: string
    cta: string
    switchThemeToLight: string
    switchThemeToDark: string
  }
  hero: {
    titlePrefix: string
    titleEmphasis: string
    titleSuffix: string
    subtitle: string
    downloadPrimary: string
    downloadSecondary: string
    metaOffline: string
    metaPlatform: string
    metaLicense: string
    previewTabs: {
      librarian: string
      archivist: string
      utilities: string
    }
  }
  standards: {
    heading: string
    description: string
    pillars: {
      title: string
      body: string
      meta: string
    }[]
  }
  modules: {
    heading: string
    subtitle: string
    tabs: ModuleTabContent[]
  }
  workflow: {
    heading: string
    subtitle: string
    steps: {
      num: string
      title: string
      body: string
    }[]
  }
  download: {
    heading: string
    subtitle: string
    installerTitle: string
    installerBadge: string
    installerDesc: string
    portableTitle: string
    portableBadge: string
    portableDesc: string
    downloadBtn: string
    unavailableBtn: string
    unavailableHint: string
    releaseDateLabel: string
    fileSizeLabel: string
    systemReqLabel: string
    systemReqValue: string
    copySha: string
    copiedSha: string
    changelogHeading: string
    allReleasesLink: string
    smartScreenTitle: string
    smartScreenBody: string
  }
  faq: {
    heading: string
    subtitle: string
    items: FaqItem[]
  }
  footer: {
    tagline: string
    builtFor: string
    contactHeading: string
    links: {
      features: string
      download: string
      faq: string
      releases: string
    }
    copyright: string
  }
}

export const SITE_COPY: Record<Lang, SiteCopy> = {
  id: {
    nav: {
      features: 'Fitur',
      workflow: 'Cara Kerja',
      download: 'Unduh',
      faq: 'FAQ',
      cta: 'Unduh',
      switchThemeToLight: 'Ganti ke mode terang',
      switchThemeToDark: 'Ganti ke mode gelap'
    },
    hero: {
      titlePrefix: 'Perangkat kerja desktop untuk ',
      titleEmphasis: 'pustakawan dan arsiparis',
      titleSuffix: '.',
      subtitle:
        'Kelola katalog ISBN dan DDC, cetak label punggung serta barcode, hitung retensi JRA sesuai standar ANRI, proses OCR dan PDF secara luring, hingga sinkronisasi data tim dalam satu aplikasi lokal tanpa server.',
      downloadPrimary: 'Unduh untuk Windows',
      downloadSecondary: 'Versi Portable',
      metaOffline: 'Luring Penuh (SQLite Lokal)',
      metaPlatform: 'Windows 10 / 11 (64-bit)',
      metaLicense: 'Bahasa Indonesia & Inggris',
      previewTabs: {
        librarian: 'Katalog & Label DDC',
        archivist: 'Daftar Arsip & JRA',
        utilities: 'OCR & PDF Toolkit'
      }
    },
    standards: {
      heading: 'Disusun mengikuti standar perpustakaan dan kearsipan Indonesia',
      description:
        'LA Studio mengadopsi format katalogisasi, klasifikasi, dan pengelolaan arsip yang digunakan sehari-hari di sekolah, perguruan tinggi, maupun instansi.',
      pillars: [
        {
          title: 'Privat dan Mandiri Tanpa Server',
          body: 'Seluruh data tersimpan dalam berkas SQLite lokal di komputer Anda. Basis data dapat dicadangkan dalam satu klik, dipindahkan antar perangkat, dan tetap berjalan cepat tanpa koneksi internet.',
          meta: 'SQLite Lokal, Backup 1-Klik, Multi-Workspace'
        },
        {
          title: 'Modular Sesuai Kebutuhan Unit',
          body: 'Pada penggunaan pertama, Anda dapat memilih mode Pustakawan, Arsiparis, atau Keduanya. Ruang kerja hanya menampilkan menu yang relevan dan tetap dapat diubah sewaktu-waktu melalui Kelola Modul.',
          meta: 'Pustakawan, Arsiparis, Utilitas Bersama'
        },
        {
          title: 'Kompatibel dengan SLiMS, INLISLite, dan SRIKANDI',
          body: 'Ekspor katalog buku ke format SLiMS CSV, INLISLite CSV, dan MARC21 (.mrk). Untuk kebutuhan kearsipan, tersedia ekspor daftar arsip serta usul musnah atau serah sesuai struktur ANRI dan SRIKANDI CSV.',
          meta: 'SLiMS, INLISLite, MARC21, ANRI, SRIKANDI'
        }
      ]
    },
    modules: {
      heading: 'Alat kerja teknis dalam satu aplikasi',
      subtitle:
        'Pilih modul di bawah untuk meninjau fitur yang tersedia bagi pustakawan, arsiparis, dan pengolahan dokumen harian.',
      tabs: [
        {
          key: 'librarian',
          label: 'Modul Pustakawan',
          headline: 'Dari pemindaian ISBN hingga label punggung siap cetak',
          summary:
            'Percepat pengolahan koleksi dengan dukungan pemindai barcode USB, rekomendasi kelas DDC luring, preset stiker presisi, stock opname, serta sirkulasi ringan.',
          features: [
            {
              title: 'Katalog Cepat, Jenis Bahan (GMD), dan Jelajah Subjek',
              detail:
                'Ambil metadata via ISBN atau pemindai USB, kelola tajuk subjek, jenis bahan, status akses, metadata peta (MARC21 034/255), serta jelajah subjek dan kelas DDC dinamis.',
              tag: 'ISBN, GMD & Peta'
            },
            {
              title: 'Kamus DDC 13.412 Kelas dan Smart DDC Assist',
              detail:
                'Telusuri 13.412 kelas DDC lengkap 000 hingga 999 beserta perluasan Indonesia dan rekomendasi kelas otomatis luring, plus dukungan kamus DDC kustom.',
              tag: '13.412 DDC'
            },
            {
              title: 'Cetak Label Punggung, Barcode, dan Label Peta QR',
              detail:
                'Tersedia preset kertas A4, Tom & Jerry 103 dan 121, thermal 50x30mm dan 80x40mm dengan kode warna DDC, serta label peta atau tabung peta ber-QR Code luring.',
              tag: 'PDF, Thermal & QR'
            },
            {
              title: 'Stock Opname, Sirkulasi, dan Laporan Akreditasi',
              detail:
                'Lakukan audit koleksi persisten beserta Berita Acara PDF, kelola peminjaman dan kartu anggota CR80, serta susun laporan statistik kelas DDC.',
              tag: 'SLiMS & MARC21'
            }
          ]
        },
        {
          key: 'archivist',
          label: 'Modul Arsiparis',
          headline: 'Pemberkasan tertib dengan perhitungan retensi JRA otomatis',
          summary:
            'Catat arsip aktif dan inaktif, pantau jadwal penyusutan tahun berjalan, cetak label boks ber-QR Code luring, serta terbitkan dokumen resmi standar ANRI.',
          features: [
            {
              title: 'Kalkulator Retensi JRA dan Pemantau Tahunan',
              detail:
                'Hitung otomatis masa aktif, masa inaktif, dan nasib akhir arsip (Musnah, Permanen, atau Dinilai Kembali) disertai penanda jadwal penyusutan tahun berjalan.',
              tag: 'Smart JRA'
            },
            {
              title: 'Daftar Usul Musnah atau Serah ANRI dan SRIKANDI CSV',
              detail:
                'Susun Daftar Usul Musnah, Usul Serah, dan Berita Acara standar ANRI siap cetak PDF, serta ekspor data langsung ke format CSV SRIKANDI.',
              tag: 'ANRI & SRIKANDI'
            },
            {
              title: 'Label Boks dan Map Arsip dengan QR Code Luring',
              detail:
                'Cetak label boks dan map arsip dilengkapi QR Code SVG luring, serta tautkan berkas digital hasil pindaian langsung pada setiap entri arsip.',
              tag: 'QR Luring'
            },
            {
              title: 'Bon Pinjam Fisik (Out-Card) dan Peta Rak Depot',
              detail:
                'Catat peminjaman arsip fisik beserta cetak Out-Card dwibahasa, lalu pantau kapasitas boks pada setiap rak melalui tampilan Peta Rak Depot.',
              tag: 'Peta Depot'
            }
          ]
        },
        {
          key: 'utilities',
          label: 'Utilitas Bersama',
          headline: 'Pengolahan PDF, OCR, dan penamaan berkas massal secara luring',
          summary:
            'Alat bantu dokumen harian yang terhubung langsung ke alur kerja pemberkasan. Seluruh proses berjalan lokal untuk menjaga kerahasiaan dokumen instansi.',
          features: [
            {
              title: 'PDF Toolkit Luring',
              detail:
                'Gabung berkas PDF, pecah rentang halaman, konversi gambar ke PDF (A4 dan F4), tambahkan Watermark teks, nomor halaman otomatis, serta rotasi atau hapus halaman.',
              tag: 'pdf-lib'
            },
            {
              title: 'OCR Scan Luring (Bahasa Indonesia dan Inggris)',
              detail:
                'Ekstrak teks dari hasil pindai surat atau dokumen PDF secara lokal, lengkap dengan deteksi Nomor Surat, Tahun, dan Perihal untuk mengisi formulir arsip.',
              tag: 'Tesseract Luring'
            },
            {
              title: 'Batch File Renamer dengan Preset dan Undo',
              detail:
                'Ubah nama ratusan berkas sekaligus memakai pola {YYYY}, {MM}, {SEQ3}, dan {KodeKlasifikasi}, simpan preset favorit, dan batalkan perubahan bila diperlukan.',
              tag: 'Preset & Undo'
            },
            {
              title: 'Pencarian Global Instan (Ctrl+K)',
              detail:
                'Temukan buku, arsip, nomor boks, workspace, atau menu fitur dengan cepat melalui Command Palette.',
              tag: 'Ctrl + K'
            }
          ]
        },
        {
          key: 'sync',
          label: 'Tim & Data v2.0',
          headline: 'Kolaborasi antar petugas tanpa pengelolaan server basis data',
          summary:
            'Versi 2.0 menghadirkan mekanisme sinkronisasi lokal yang aman bagi unit perpustakaan dan kearsipan dengan beberapa staf.',
          features: [
            {
              title: 'Paket Sinkronisasi Tim (.lastudio-sync)',
              detail:
                'Ekspor dan gabungkan data antar komputer dengan deteksi duplikat otomatis serta tiga pilihan strategi penyelesaian konflik dalam satu transaksi SQLite.',
              tag: 'Merge Aman'
            },
            {
              title: 'Mode Shared Folder dan LAN Sync',
              detail:
                'Sinkronkan basis data melalui jaringan LAN (SMB/NAS) atau folder Google Drive dan OneDrive Desktop dengan proteksi lockfile untuk mencegah penimpaan data.',
              tag: 'Proteksi Lockfile'
            },
            {
              title: 'Multi-Workspace per Unit atau Proyek',
              detail:
                'Pisahkan basis data antar perpustakaan, unit kerja, atau proyek pemberkasan dan berpindah antar workspace dalam satu klik.',
              tag: 'SQLite Terpisah'
            },
            {
              title: 'Riwayat Aktivitas (Audit Log CSV)',
              detail:
                'Pantau setiap pencatatan, perubahan, impor, dan sinkronisasi data lengkap dengan filter kategori, pencarian, dan ekspor CSV.',
              tag: 'Audit Log'
            }
          ]
        }
      ]
    },
    workflow: {
      heading: 'Tiga langkah untuk mulai menggunakan LA Studio',
      subtitle: 'Tanpa pendaftaran akun, tanpa biaya langganan, dan tanpa konfigurasi server.',
      steps: [
        {
          num: '01',
          title: 'Unduh dan Pasang',
          body: 'Gunakan Windows Installer (.exe) untuk pemasangan standar, atau pilih versi Portable apabila komputer kantor membatasi hak administrator.'
        },
        {
          num: '02',
          title: 'Pilih Mode Kerja',
          body: 'Pada layar awal, aktifkan Modul Pustakawan, Modul Arsiparis, atau Keduanya. Antarmuka akan menyesuaikan secara otomatis.'
        },
        {
          num: '03',
          title: 'Kerja Luring dan Ekspor',
          body: 'Catat koleksi atau arsip, cetak label PDF maupun thermal, hitung retensi JRA, lalu ekspor ke SLiMS, INLISLite, MARC21, atau SRIKANDI.'
        }
      ]
    },
    download: {
      heading: 'Unduh LA Studio versi terbaru',
      subtitle:
        'Tautan unduhan tersinkronisasi langsung dengan rilis resmi di GitHub Releases. Pilih paket yang sesuai dengan perangkat kerja Anda.',
      installerTitle: 'Windows Installer',
      installerBadge: 'Direkomendasikan',
      installerDesc:
        'Pemasangan desktop standar dengan pintasan Start Menu dan Desktop. Cocok untuk penggunaan harian di komputer pribadi maupun kantor.',
      portableTitle: 'Windows Portable',
      portableBadge: 'Tanpa Instalasi',
      portableDesc:
        'Dapat langsung dijalankan tanpa hak administrator dan mudah dibawa di flashdisk. Sesuai untuk komputer instansi atau laboratorium terkunci.',
      downloadBtn: 'Unduh Sekarang',
      unavailableBtn: 'Rilis Segera Tersedia',
      unavailableHint:
        'Atur variabel GITHUB_RELEASE_REPO di Vercel agar tautan unduhan tersambung otomatis ke GitHub Releases.',
      releaseDateLabel: 'Tanggal Rilis',
      fileSizeLabel: 'Ukuran Berkas',
      systemReqLabel: 'Sistem',
      systemReqValue: 'Windows 10 / 11 (64-bit)',
      copySha: 'Salin SHA-256',
      copiedSha: 'Tersalin',
      changelogHeading: 'Pembaruan pada versi ini',
      allReleasesLink: 'Lihat semua riwayat rilis',
      smartScreenTitle: 'Catatan Windows SmartScreen',
      smartScreenBody:
        'Karena installer didistribusikan secara independen tanpa sertifikat EV komersial, Windows dapat menampilkan peringatan "Windows protected your PC" saat pertama kali dibuka. Klik "More info", lalu pilih "Run anyway" untuk melanjutkan pemasangan.'
    },
    faq: {
      heading: 'Pertanyaan yang sering diajukan',
      subtitle: 'Informasi ringkas mengenai privasi data, pembaruan versi, dan kompatibilitas format.',
      items: [
        {
          question: 'Apakah LA Studio gratis dan dapat digunakan tanpa internet?',
          answer:
            'Ya. Seluruh fitur inti seperti katalogisasi, cetak label dan barcode, daftar arsip, kalkulator JRA, PDF Toolkit, OCR luring, dan Batch Renamer berjalan sepenuhnya di komputer lokal tanpa internet. Koneksi internet hanya digunakan secara opsional saat mencari metadata ISBN daring.'
        },
        {
          question: 'Di mana data perpustakaan dan arsip disimpan?',
          answer:
            'Semua data disimpan secara lokal di komputer Anda dalam format SQLite standar dan tidak pernah dikirim ke server eksternal. Anda memiliki kendali penuh atas keamanan dokumen instansi serta dapat melakukan Backup dan Restore kapan saja.'
        },
        {
          question: 'Bagaimana cara memperbarui versi tanpa kehilangan data lama?',
          answer:
            'Berkas basis data SQLite disimpan terpisah dari folder aplikasi di direktori AppData pengguna. Anda cukup menjalankan installer versi terbaru dan data lama tetap terjaga. Sebagai langkah pencegahan, disarankan melakukan Backup satu klik sebelum memperbarui.'
        },
        {
          question: 'Apakah mendukung impor dari Excel atau CSV serta ekspor ke SLiMS dan SRIKANDI?',
          answer:
            'Ya. Tersedia fitur impor massal CSV dengan deteksi pemisah kolom otomatis (koma maupun titik koma) serta ekspor siap pakai ke SLiMS CSV, INLISLite CSV, MARC21 (.mrk), SRIKANDI CSV, Excel, dan laporan PDF standar ANRI.'
        },
        {
          question: 'Apakah LA Studio dapat digunakan oleh beberapa petugas di satu kantor?',
          answer:
            'Ya. Mulai versi 2.0.0 tersedia Paket Sinkronisasi Tim (.lastudio-sync) untuk penggabungan data antar komputer disertai resolusi konflik, serta mode Shared Folder dan LAN Sync dengan proteksi lockfile.'
        },
        {
          question: 'Mengapa muncul peringatan Windows Defender atau SmartScreen saat membuka installer?',
          answer:
            'Peringatan tersebut umum muncul pada aplikasi desktop Windows independen yang belum menggunakan sertifikat EV berbayar. Anda dapat memeriksa keaslian berkas melalui checksum SHA-256 pada halaman rilis, lalu memilih "More info" dan "Run anyway".'
        }
      ]
    },
    footer: {
      tagline:
        'Perangkat kerja desktop luring untuk pustakawan dan arsiparis di sekolah, perguruan tinggi, dan instansi.',
      builtFor: 'Kembali ke atas',
      contactHeading: 'Hubungi Admin',
      links: {
        features: 'Fitur',
        download: 'Unduh',
        faq: 'FAQ',
        releases: 'Riwayat Rilis'
      },
      copyright: 'LA Studio. Seluruh hak cipta dilindungi.'
    }
  },
  en: {
    nav: {
      features: 'Features',
      workflow: 'How It Works',
      download: 'Download',
      faq: 'FAQ',
      cta: 'Download',
      switchThemeToLight: 'Switch to light mode',
      switchThemeToDark: 'Switch to dark mode'
    },
    hero: {
      titlePrefix: 'Desktop workspace built for ',
      titleEmphasis: 'librarians and archivists',
      titleSuffix: '.',
      subtitle:
        'Manage ISBN and DDC cataloging, print spine labels and barcodes, calculate JRA retention schedules, run offline OCR and PDF tools, and sync team records locally with zero server setup.',
      downloadPrimary: 'Download for Windows',
      downloadSecondary: 'Portable Build',
      metaOffline: '100% Offline (Local SQLite)',
      metaPlatform: 'Windows 10 / 11 (64-bit)',
      metaLicense: 'Indonesian & English UI',
      previewTabs: {
        librarian: 'Catalog & DDC Labels',
        archivist: 'Archives & Retention',
        utilities: 'OCR & PDF Toolkit'
      }
    },
    standards: {
      heading: 'Built around real library and archival standards',
      description:
        'LA Studio supports the cataloging, classification, and records management formats used daily by schools, universities, and institutions.',
      pillars: [
        {
          title: 'Private, Zero-Server Local Storage',
          body: 'All records live inside a standard local SQLite database on your computer. Back up in one click, move between workstations easily, and work smoothly without an internet connection.',
          meta: 'Local SQLite, 1-Click Backup, Multi-Workspace'
        },
        {
          title: 'Modular Workspace for Your Role',
          body: 'Select Librarian, Archivist, or Both on first launch. Only the tools you need appear in the sidebar, and modules can be toggled anytime in Manage Modules.',
          meta: 'Librarian, Archivist, Shared Utilities'
        },
        {
          title: 'Ready for SLiMS, INLISLite, MARC21, and SRIKANDI',
          body: 'Export book catalogs to SLiMS CSV, INLISLite CSV, or MARC21 (.mrk), alongside ANRI-compliant disposal or transfer lists and SRIKANDI CSV records.',
          meta: 'SLiMS, INLISLite, MARC21, ANRI, SRIKANDI'
        }
      ]
    },
    modules: {
      heading: 'Complete technical workflows in one application',
      subtitle:
        'Select a module below to review the tools available for library cataloging, records retention, and daily document processing.',
      tabs: [
        {
          key: 'librarian',
          label: 'Librarian Module',
          headline: 'From ISBN scanning to print-ready spine labels',
          summary:
            'Streamline cataloging with USB barcode scanner support, offline DDC suggestions, precision sticker presets, persistent stocktaking, and lightweight circulation.',
          features: [
            {
              title: 'Fast Cataloging, Material Types (GMD), and Subject Explorer',
              detail:
                'Fetch metadata via ISBN or USB scanner, manage subject headings, material types, access status, cartographic metadata (MARC21 034/255), and dynamic subject browsing.',
              tag: 'ISBN, GMD & Maps'
            },
            {
              title: '13,412-Class DDC Dictionary and Smart DDC Assist',
              detail:
                'Browse 13,412 built-in DDC classes from 000 to 999 with Indonesian extensions, offline class recommendations, and custom importable DDC dictionaries.',
              tag: '13,412 DDC'
            },
            {
              title: 'Spine Labels, Barcodes, and Offline Map QR Labels',
              detail:
                'Includes presets for A4, Tom & Jerry 103 and 121, 50x30mm or 80x40mm thermal printers with DDC color coding, plus offline QR labels for map drawers and tubes.',
              tag: 'PDF, Thermal & QR'
            },
            {
              title: 'Stock Opname, Circulation, and Accreditation Reports',
              detail:
                'Run persistent SQLite stocktaking with PDF reports, manage optional member circulation and CR80 cards, and generate DDC 000-999 statistics.',
              tag: 'SLiMS & MARC21'
            }
          ]
        },
        {
          key: 'archivist',
          label: 'Archivist Module',
          headline: 'Structured filing with automatic JRA retention calculation',
          summary:
            'Track active and inactive archives, monitor current-year disposition schedules, print offline QR box labels, and generate ANRI-standard documentation.',
          features: [
            {
              title: 'JRA Retention Calculator and Annual Tracker',
              detail:
                'Automatically calculate active periods, inactive years, and final disposition (Destroy, Permanent, or Review) with current-year schedule tracking.',
              tag: 'Smart JRA'
            },
            {
              title: 'ANRI Disposal or Transfer Lists and SRIKANDI CSV',
              detail:
                'Generate printable ANRI-standard disposal lists, transfer lists, and official minutes in PDF, plus SRIKANDI-compatible CSV exports.',
              tag: 'ANRI & SRIKANDI'
            },
            {
              title: 'Box and Folder Labels with Offline QR Codes',
              detail:
                'Print box and folder labels with offline SVG QR codes and attach scanned digital files directly to each archive record.',
              tag: 'Offline QR'
            },
            {
              title: 'Physical Out-Cards and Depot Rack Map',
              detail:
                'Log physical archive loans with printable bilingual Out-Cards and monitor box capacity across shelves on the Depot Map.',
              tag: 'Depot Map'
            }
          ]
        },
        {
          key: 'utilities',
          label: 'Shared Utilities',
          headline: 'Offline PDF processing, OCR, and bulk file renaming',
          summary:
            'Everyday document utilities connected directly to your filing workflow. Every operation runs locally so institutional documents stay private.',
          features: [
            {
              title: 'Offline PDF Toolkit',
              detail:
                'Merge files, split page ranges, convert images to A4 or F4 PDF, add text watermarks, insert automatic page numbers, and rotate or remove pages.',
              tag: 'pdf-lib'
            },
            {
              title: 'Offline OCR Scan (Indonesian and English)',
              detail:
                'Extract text locally from scanned letters and PDFs, detecting Letter Number, Year, and Subject to pre-fill archive forms.',
              tag: 'Offline Tesseract'
            },
            {
              title: 'Batch File Renamer with Presets and Undo',
              detail:
                'Rename hundreds of files in one pass using {YYYY}, {MM}, {SEQ3}, and {KodeKlasifikasi} tokens, saved presets, and safe undo.',
              tag: 'Presets & Undo'
            },
            {
              title: 'Instant Global Search (Ctrl+K)',
              detail:
                'Jump to any book, archive record, box number, workspace, or menu action through the Command Palette.',
              tag: 'Ctrl + K'
            }
          ]
        },
        {
          key: 'sync',
          label: 'Team & Data v2.0',
          headline: 'Team collaboration without maintaining a database server',
          summary:
            'Version 2.0 adds local-first synchronization designed for multi-staff library and archive teams.',
          features: [
            {
              title: 'Team Sync Packages (.lastudio-sync)',
              detail:
                'Export and merge records between workstations with automatic duplicate detection and three conflict resolution strategies in a single transaction.',
              tag: 'Safe Merge'
            },
            {
              title: 'Shared Folder and LAN Sync Mode',
              detail:
                'Sync over SMB/NAS shares or Google Drive and OneDrive Desktop folders with lockfile protection to prevent collisions.',
              tag: 'Lockfile Guard'
            },
            {
              title: 'Multi-Workspace per Unit or Project',
              detail:
                'Keep isolated SQLite databases for different branches, departments, or filing projects with one-click switching.',
              tag: 'Isolated SQLite'
            },
            {
              title: 'Activity Audit Log (CSV Export)',
              detail:
                'Review every create, edit, import, and sync action with category filters, search, and CSV export.',
              tag: 'Audit Log'
            }
          ]
        }
      ]
    },
    workflow: {
      heading: 'Three steps to get started',
      subtitle: 'No account registration, no subscriptions, and no server configuration.',
      steps: [
        {
          num: '01',
          title: 'Download and Install',
          body: 'Use the standard Windows Installer (.exe), or choose the Portable build if your office computer restricts administrator privileges.'
        },
        {
          num: '02',
          title: 'Choose Your Workspace Mode',
          body: 'Enable Librarian, Archivist, or Both on first launch. The interface adapts automatically to your unit.'
        },
        {
          num: '03',
          title: 'Work Offline and Export',
          body: 'Catalog collections, calculate retention schedules, print labels, and export to SLiMS, INLISLite, MARC21, or SRIKANDI.'
        }
      ]
    },
    download: {
      heading: 'Download the latest LA Studio',
      subtitle:
        'Download links stay synced with the latest official GitHub release. Choose the package that fits your workstation.',
      installerTitle: 'Windows Installer',
      installerBadge: 'Recommended',
      installerDesc:
        'Standard desktop installation with Start Menu and Desktop shortcuts. Ideal for daily work on personal or institutional PCs.',
      portableTitle: 'Windows Portable',
      portableBadge: 'No Install Required',
      portableDesc:
        'Run directly without administrator rights or carry on a USB drive. Suitable for restricted office or lab computers.',
      downloadBtn: 'Download Now',
      unavailableBtn: 'Release Coming Soon',
      unavailableHint:
        'Set GITHUB_RELEASE_REPO in Vercel environment variables to connect live downloads from GitHub Releases.',
      releaseDateLabel: 'Released',
      fileSizeLabel: 'File Size',
      systemReqLabel: 'System',
      systemReqValue: 'Windows 10 / 11 (64-bit)',
      copySha: 'Copy SHA-256',
      copiedSha: 'Copied',
      changelogHeading: 'What is new in this release',
      allReleasesLink: 'View all release notes',
      smartScreenTitle: 'Windows SmartScreen Note',
      smartScreenBody:
        'Because this installer is distributed independently without a commercial EV code-signing certificate, Windows may display "Windows protected your PC" on first launch. Click "More info", then select "Run anyway" to proceed.'
    },
    faq: {
      heading: 'Frequently asked questions',
      subtitle: 'Key details on data privacy, version updates, and format compatibility.',
      items: [
        {
          question: 'Is LA Studio free and usable completely offline?',
          answer:
            'Yes. All core tools including cataloging, label and barcode printing, archive lists, the JRA calculator, PDF Toolkit, offline OCR, and Batch Renamer run locally without internet. Internet is only optionally used for online ISBN lookup.'
        },
        {
          question: 'Where is my data stored?',
          answer:
            'All records are stored locally on your computer in a standard SQLite database file and are never sent to external servers. You retain full control and can run one-click Backup and Restore anytime.'
        },
        {
          question: 'How do I update without losing existing records?',
          answer:
            'Your SQLite database is stored separately from application files in your user AppData folder. Running the latest installer keeps your data intact, and one-click Backup is available before updating.'
        },
        {
          question: 'Can I import Excel or CSV files and export to SLiMS or SRIKANDI?',
          answer:
            'Yes. LA Studio includes bulk CSV import with automatic delimiter detection and column mapping, plus exports for SLiMS CSV, INLISLite CSV, MARC21 (.mrk), SRIKANDI CSV, Excel, and ANRI-standard PDF reports.'
        },
        {
          question: 'Can multiple staff members collaborate in one office?',
          answer:
            'Yes. Version 2.0.0 includes Team Sync Packages (.lastudio-sync) with duplicate detection and conflict resolution, alongside Shared Folder and LAN Sync protected by lockfiles.'
        },
        {
          question: 'Why does Windows Defender or SmartScreen warn me when opening the installer?',
          answer:
            'Windows shows SmartScreen warnings for independent desktop installers without a paid EV signing certificate. You can verify the file using the published SHA-256 checksum, then select "More info" and "Run anyway".'
        }
      ]
    },
    footer: {
      tagline:
        'Offline desktop workspace for librarians and archivists across schools, universities, and institutions.',
      builtFor: 'Back to top',
      contactHeading: 'Contact Admin',
      links: {
        features: 'Features',
        download: 'Download',
        faq: 'FAQ',
        releases: 'Releases'
      },
      copyright: 'LA Studio. All rights reserved.'
    }
  }
}

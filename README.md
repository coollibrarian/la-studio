# LA Studio (Library and Archives Studio)

LA Studio adalah aplikasi desktop lokal (*local-first*) yang dirancang untuk menyederhanakan pekerjaan teknis harian pustakawan dan arsiparis di sekolah, perguruan tinggi, instansi pemerintah, perusahaan, perpustakaan umum, maupun komunitas.

Seluruh data tersimpan secara lokal menggunakan SQLite (100% luring), tanpa memerlukan instalasi server tambahan seperti XAMPP atau MySQL.

- **Unduh Rilis Terbaru (Windows Installer & Portable):** [GitHub Releases](https://github.com/coollibrarian/la-studio/releases)
- **Website Resmi:** *https://la-studio-eight.vercel.app/*

---

## Fitur Utama (v2.0.0)

### 1. Ruang Kerja Modular, Multi-Workspace, dan Pengaturan
- **Onboarding & Kelola Modul:** Pilih mode kerja awal (Pustakawan, Arsiparis, atau Keduanya) dan ubah modul aktif kapan saja tanpa onboarding ulang.
- **Multi-Workspace:** Pisahkan basis data SQLite untuk tiap proyek, unit kerja, atau cabang perpustakaan dengan perpindahan satu klik di sidebar.
- **Profil & Branding Instansi:** Unggah logo instansi dan foto profil yang tampil otomatis pada kop label PDF serta blok tanda tangan laporan.
- **Tema & Dwibahasa:** Tersedia Mode Gelap (Obsidian & Gold) dan Mode Terang (Ivory & Gold), serta sinkronisasi penuh Bahasa Indonesia (ID) dan English (EN) hingga ke seluruh template cetak PDF.
- **Command Palette (`Ctrl+K`):** Pencarian instan lintas katalog buku, daftar arsip, nomor boks, workspace, dan navigasi menu.
- **Backup & Restore 1-Klik:** Ekspor berkas `.sqlite` secara aman dan pulihkan dengan salinan pengaman `.bak` otomatis.
- **Kamus DDC & JRA Kustom:** Input manual atau impor CSV kamus klasifikasi dan retensi instansi untuk autocomplete di formulir.

### 2. Modul Pustakawan
- **Katalog Cepat, Batch ISBN, & USB Scanner:** Pencarian metadata otomatis via ISBN dengan fallback manual saat luring, dukungan pemindai barcode USB, metadata tambahan kustom, serta Impor Massal CSV dengan pemetaan kolom.
- **Smart DDC Assist & Generator Nomor Panggil:** Rekomendasi 3 kelas DDC secara luring berdasarkan judul/subjek, dilengkapi kamus DDC bawaan dan kustom.
- **Cetak Label Punggung & Barcode:** Mendukung preset kertas A4, Tom & Jerry 103/121, serta printer thermal 50x30mm dan 80x40mm lengkap dengan kode warna DDC (000-900).
- **Stock Opname:** Audit koleksi persisten di SQLite lengkap dengan ekspor Berita Acara (PDF dan CSV).
- **Sirkulasi Ringan & Kartu Anggota (Opsional):** Pencatatan peminjaman/pengembalian, perhitungan denda keterlambatan otomatis, dan cetak Kartu Anggota CR80 ber-barcode (PDF).
- **Statistik & Laporan Akreditasi:** Ringkasan distribusi koleksi kelas DDC 000-900 siap cetak PDF dwibahasa.
- **Ekspor Standar Perpustakaan:** Ekspor langsung ke **SLiMS CSV**, **INLISLite CSV**, **MARC21 (`.mrk`)**, dan **Excel CSV**.

### 3. Modul Arsiparis
- **Daftar Arsip & Kalkulator Retensi (JRA):** Pemberkasan arsip lengkap dengan Impor Massal CSV, Smart JRA Assist, penghitungan status otomatis (Aktif, Inaktif, Musnah, Permanen, Dinilai Kembali), serta JRA Tracker tahun berjalan.
- **Dokumen Resmi Standar ANRI & SRIKANDI:** Generator Daftar Usul Musnah, Daftar Usul Serah, dan Berita Acara standar ANRI (PDF), serta ekspor **SRIKANDI CSV** dan Excel CSV.
- **Label Boks & Map Arsip (QR Code Luring):** Cetak label boks dan map arsip dilengkapi QR Code SVG luring, serta penautan berkas digital pindaian langsung pada tiap arsip.
- **Bon Pinjam Fisik & Peta Rak Depot:** Pencatatan peminjaman arsip fisik dengan cetak Out-Card dwibahasa (PDF) serta visualisasi kapasitas boks pada Peta Rak Depot.

### 4. Utilitas Bersama (100% Luring)
- **PDF Toolkit Luring:** Gabung PDF (Merge), pecah halaman (Split), konversi gambar ke PDF (A4/F4/Asli), kompresi ringan, Watermark teks, Nomor Halaman otomatis, serta rotasi dan hapus halaman.
- **OCR Scan Luring (ID & EN):** Ekstraksi teks dari hasil pindai surat atau PDF secara lokal (`tesseract.js`), deteksi otomatis Nomor Surat, Tahun, dan Perihal untuk mengisi draft formulir arsip.
- **Batch File Renamer:** Pola penamaan kustom (`{YYYY}`, `{MM}`, `{DD}`, `{SEQ3}`, `{SEQ4}`, `{KodeKlasifikasi}`), simpan preset di SQLite, pratinjau real-time, deteksi bentrok nama, dan Undo.

### 5. Kolaborasi Tim & Audit Log
- **Paket Sinkronisasi Tim (`.lastudio-sync`):** Ekspor dan gabungkan data antar komputer dengan deteksi duplikat otomatis serta 3 strategi penyelesaian konflik dalam satu transaksi SQLite.
- **Mode Folder Bersama / LAN Sync:** Sinkronisasi melalui jaringan kantor (SMB/NAS) atau Google Drive/OneDrive Desktop dengan proteksi `la-studio-sync.lock` anti-tabrakan.
- **Riwayat Aktivitas (Audit Log):** Pencatatan aktivitas lokal lengkap dengan filter kategori, pencarian, dan ekspor CSV.

---

## Tech Stack

### Aplikasi Desktop
- **Runtime:** Electron (`electron-vite`)
- **Frontend:** React 19, TypeScript (`strict: true`), Tailwind CSS v4
- **State Management:** Zustand
- **Database Lokal:** SQLite via `sql.js` (WASM)
- **Dokumen, OCR, & Cetak:** `pdf-lib`, `tesseract.js`, `jsbarcode`, `xlsx`, `papaparse`, dan Electron `printToPDF`

### Website Resmi (`web/`)
- **Framework:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS v4
- **Hosting & Rilis:** Vercel dengan integrasi otomatis GitHub Releases API (ISR)

---

## Menjalankan Proyek Secara Lokal

Prasyarat: **Node.js 20+** dan **npm**.

### Aplikasi Desktop
```bash
# 1. Install dependencies
npm install

# 2. Jalankan mode pengembangan (Electron + HMR)
npm run dev

# 3. Cek TypeScript dan build produksi
npm run typecheck
npm run build

# 4. Kemas installer Windows (.exe dan portable)
npm run build:win
```

### Website Resmi (`web/`)
```bash
cd web
npm install
npm run dev
```

---

## Kontak Admin
- **Email:** pustakawanganteng.workspace@gmail.com
- **LinkedIn:** [Muhammad Dimas Alfathir, S.SI](https://www.linkedin.com/in/muhammad-dimas-alfathir)

# Changelog — LA Studio (Library and Archives Studio)

All notable changes to **LA Studio** are documented in this file.

---

## [v2.0.0] — 2026-12-08

### Added — Team Collaboration, LAN Sync & Audit Log
- **Paket Sinkronisasi Tim (`.lastudio-sync`)**: Ekspor seluruh data workspace (Katalog Buku, Daftar Arsip, Kamus DDC/JRA, Preset Rename) dan impor gabungan dengan deteksi duplikat otomatis serta **3 strategi resolusi konflik** (*Lewati Duplikat*, *Timpa dengan Data Masuk*, *Simpan Keduanya*) dalam 1 transaksi SQLite atomik.
- **Mode Folder Bersama / LAN Sync**: Sinkronisasi 1-klik (*Push* & *Pull Preview*) melalui folder jaringan (SMB/NAS) atau Google Drive / OneDrive Desktop dengan proteksi lockfile (`la-studio-sync.lock`).
- **Riwayat Aktivitas (Audit Log)**: Pencatatan aktivitas lokal (`audit_logs`), filter kategori, pencarian, dan ekspor CSV.
- **Panduan Penggunaan Interaktif di Studio Hub**: Menu **Panduan** (*Guide*) bilingual (`ID`/`EN`) yang dapat dicari dan difilter untuk seluruh alat di LA Studio.

### Added — Offline OCR & Smart Assist (v1.6.0)
- **OCR Offline (`tesseract.js`, `ind` + `eng`)**: Tab **OCR Scan** di PDF Toolkit (ekstrak teks, deteksi otomatis Nomor Surat/Tahun/Perihal, simpan `.txt`, kirim draf ke Form Arsip) serta tombol **Scan OCR Auto-Fill** langsung di Form Arsip.
- **Smart DDC & JRA Assist**: Rekomendasi otomatis 3 kelas DDC di Form Buku dan 3 jadwal JRA di Form Arsip secara offline berdasarkan kamus kustom instansi + kamus bawaan.

### Added — Archivist & Librarian Expansion (v1.5.0)
- **Ekspor Format SRIKANDI (CSV)**: Format kolom standar impor SRIKANDI ANRI langsung dari Daftar Arsip.
- **Bon Pinjam Arsip Fisik (Out-Card PDF)**: Pencatatan keluar-masuk berkas fisik, indikator terlambat, dan cetak Kartu Keluar Arsip (Out-Card) PDF bilingual.
- **Peta Rak & Kapasitas Boks (Depot Map)**: Visualisasi fisik Rak → Boks → Isi Berkas dengan indikator kapasitas boks.
- **Sub-Modul Opsional Sirkulasi Ringan & Kartu Anggota**: Toggle 1-klik di Kelola Modul, peminjaman/pengembalian buku via barcode, hitung denda otomatis, CRUD anggota, dan cetak Kartu Anggota CR80 Barcode PDF.
- **Dashboard Statistik & Laporan Akreditasi DDC**: Grafik sebaran koleksi 10 kelas utama DDC (000–900), distribusi tahun terbit, dan ekspor Laporan Akreditasi PDF bilingual.

### Added — Full Bilingual Sync, PDF Toolkit Upgrade & Command Palette (v1.4.0)
- **Sinkronisasi Bilingual Penuh (`ID` & `EN`)**: 100% halaman, modal, utilitas, dan seluruh template cetak PDF kini mendukung Bahasa Indonesia & English secara sinkron.
- **Upgrade PDF Toolkit Offline (`pdf-lib`)**: Tambahan alat **Watermark Teks**, **Nomor Halaman Otomatis**, serta **Rotasi & Hapus Halaman**.
- **Command Palette (`Ctrl+K`) & Pencarian Global**: Pencarian instan lintas Katalog Buku, Daftar Arsip, Nomor Boks, Workspace, navigasi menu, dan aksi cepat tema/bahasa.

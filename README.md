# LA Studio — Library and Archives Studio

**LA Studio** adalah aplikasi desktop pendamping (*local-first companion toolkit*) yang dirancang untuk menyederhanakan pekerjaan teknis harian **pustakawan** dan **arsiparis** di berbagai instansi (sekolah, universitas, instansi pemerintah, perusahaan, perpustakaan umum, maupun komunitas).

Seluruh data tersimpan aman secara lokal menggunakan **SQLite** (100% *offline-ready*), tanpa perlu instalasi server lokal seperti XAMPP/MySQL.

---

## Fitur Utama (v1.0)

### 1. Ruang Kerja Modular & Profil Instansi
- **Onboarding 2 Langkah**: Pilih mode kerja awal (**Mode Pustakawan**, **Mode Arsiparis**, atau **Studio Lengkap**) serta isi profil pengguna dan instansi.
- **Kelola Modul**: Aktifkan atau nonaktifkan modul kapan saja tanpa perlu onboarding ulang.
- **Profil & Branding Instansi**: Upload foto profil dan logo instansi (tampil otomatis di *header* aplikasi, kop cetak label PDF, dan blok tanda tangan laporan).
- **Tema & Bahasa**: Mode Terang (*Ivory & Gold*) dan Mode Gelap (*Obsidian & Brushed Gold*), serta pergantian bahasa **Bahasa Indonesia (`ID`) / English (`EN`)**.

### 2. Modul Pustakawan
- **Katalog Cepat & Ekspor SLiMS**:
  - Pencarian metadata otomatis via **ISBN** (Google Books + OpenLibrary dengan *fallback* manual saat offline).
  - Dukungan **Metadata Tambahan (Kustom)** di luar field bawaan.
  - Ekspor langsung ke **CSV format impor SLiMS 9 Bulian** dan **Excel (CSV)** dengan kolom dinamis.
- **Generator Nomor Panggil (DDC) & Cetak Label**:
  - Panduan 100 Divisi DDC + kelas populer Indonesia yang dapat dicari dengan kata kunci.
  - Penyusun *Call Number* otomatis dan cetak **Label Punggung Buku + Barcode Code-39 (PDF A4)**.

### 3. Modul Arsiparis
- **Daftar Arsip & Kalkulator Retensi (JRA)**:
  - Pemberkasan arsip lengkap dengan preset JRA umum instansi.
  - Penghitungan status otomatis dengan penanda warna: **Aktif**, **Inaktif**, dan **Siap Usul Musnah / Permanen / Dinilai Kembali**.
  - Ekspor **Excel (CSV)** dan **Laporan PDF (A4 Landscape)** lengkap dengan kop instansi dan kolom tanda tangan.
- **Cetak Label Boks & Map Arsip (PDF)**:
  - Pengelompokan otomatis berkas per Nomor Boks serta form manual untuk cetak label boks kardus dan map gantung (PDF A4).

### 4. Utilitas Bersama
- **Batch File Renamer**:
  - Format penamaan kustom buatan pengguna (`{name}`, `{num}`, `{year}`, `{date}`, `{code}`) + simpan format favorit.
  - *Preview* real-time, deteksi bentrok nama, *2-phase safe rename* dengan *auto-rollback*, dan **Undo Rename Terakhir**.

---

## Tech Stack

- **Runtime**: Electron (`electron-vite`)
- **Frontend**: React 19 + TypeScript (`strict: true`) + Tailwind CSS v4
- **State**: Zustand
- **Local Database**: SQLite (`sql.js` WASM dengan penulisan atomik ke `.sqlite`)
- **PDF & Print**: Electron `printToPDF` berbasis template HTML vektor + pure SVG Code-39

---

## Menjalankan Proyek Secara Lokal

Prasyarat: **Node.js 20+** dan **npm**.

```bash
# 1. Install dependencies
npm install

# 2. Jalankan mode pengembangan (Electron + HMR)
npm run dev

# 3. Cek TypeScript & build produksi
npm run build

# 4. Kemas installer Windows (.exe / portable)
npm run build:win
```

---

## Lisensi

Proyek ini dirilis di bawah lisensi [MIT](./LICENSE).

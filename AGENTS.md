# AGENTS.md — Library and Archives Studio (LA Studio)

## 1. Project Overview

- **Name**: Library and Archives Studio (`LA Studio`)
- **Description**: A local-first desktop companion toolkit designed to simplify daily technical workflows for librarians and archivists across schools, universities, government/private institutions, and communities.
- **Goal**: Reduce repetitive manual work (book cataloging, DDC call number & barcode label printing, SLiMS CSV export, archive listing, retention schedule calculation, box labeling, and bulk file renaming) in a clean, offline-ready desktop app.
- **Target Users**: Librarians (Perpustakaan Sekolah, Universitas, Instansi, Umum) and archivists / records staff (Unit Kearsipan Instansi, Kampus, Kantor, Organisasi).
- **UI Language**: Bilingual Bahasa Indonesia (`id`) & English (`en`) synchronized across all features, modals, and PDF templates; codebase, comments, and identifiers in English.
- **Version**: `v2.2.0`
- **Status**: v2.2.0 complete (Kamus DDC 13.412 kelas lengkap 000–999 + perluasan Indonesia, Tajuk Subjek & 3 Paket Preset Bidang opsional [Umum, Pemerintahan & Hukum, Geospasial], Jenis Bahan GMD & Status Akses, Metadata Kartografi/Peta standar MARC21 034/255 & SLiMS, Jelajah Subjek & Kelas Utama DDC dinamis di Katalog, serta Preset Cetak Label Peta/Tabung + QR Code Offline)

---

## 2. Tech Stack

- **Language**: TypeScript (`strict: true`)
- **Desktop Runtime**: Electron (via `electron-vite`)
- **Frontend Framework**: React 19 + Vite
- **Styling**: Tailwind CSS (Light & Dark mode via CSS variables)
- **UI Components & Icons**: Radix UI / shadcn-style primitives + `lucide-react`
- **Local Database**: SQLite via `sql.js` (WASM SQLite persisted to local `.sqlite` file — zero native C++ build dependencies on Windows)
- **State Management**: Zustand
- **Export & Print**:
  - Built-in Electron `printToPDF` / printable React templates for book spine labels, barcodes (`jsbarcode`), and archive box labels
  - CSV / Excel export (`papaparse` / `xlsx`) including SLiMS-compatible CSV format
- **Package Manager**: `npm` (always use `npm`; do not mix with yarn/pnpm/bun)
- **Architecture**: Local-first desktop app, designed so the React UI layer can later connect to an online/cloud backend.

---

## 3. Commands

```bash
# Development
npm run dev            # Start Electron + Vite dev server with HMR
npm run build          # Build renderer, preload, and main process
npm run preview        # Preview built Electron app
npm run lint           # Run ESLint
npm run typecheck      # Run TypeScript type checking

# Packaging (Windows)
npm run build:win      # Build Windows desktop installer via electron-builder

# Package Management
npm install <package>  # Always use npm
```

---

## 4. Project Structure

Architecture: Feature-modular Electron app (`main`, `preload`, `renderer`).

```
e:\LA Studio\
  src/
    main/                # Electron main process (window, IPC handlers, SQLite file I/O, fs batch rename, PDF print)
      db/                # SQLite schema, migrations, and queries
      ipc/               # Typed IPC channel handlers (library, archives, renamer, settings)
      index.ts           # Main entry point
    preload/             # Secure contextBridge API exposing typed IPC to renderer
      index.ts
    renderer/            # React UI application
      src/
        components/
          ui/            # Reusable base UI primitives (Button, Input, Card, Dialog, Table, etc.)
          layout/        # AppShell, collapsible slim left Sidebar, Topbar
          onboarding/    # First-launch mode picker (Pustakawan / Arsiparis / Keduanya)
        features/
          hub/           # Studio Hub dashboard (cards for active tools)
          library/       # Librarian module (ISBN catalog, SLiMS CSV export, DDC & label/barcode printer)
          archives/      # Archivist module (Archive list, JRA retention calculator, box/folder label printer, Excel/PDF export)
          renamer/       # Shared utility (Batch File Renamer)
          modules/       # Module Manager (activate/deactivate Pustakawan & Arsiparis modules)
        stores/          # Zustand stores (app settings, active modules, theme)
        types/           # Shared TypeScript interfaces and IPC contracts
        utils/           # Pure helpers (DDC formatter, JRA retention calculator, filename pattern preview)
        styles/          # Global Tailwind CSS and theme variables
        App.tsx
        main.tsx
  AGENTS.md
  package.json
```

---

## 5. Naming Conventions

- **Components**: `kebab-case.tsx` (e.g., `book-catalog-table.tsx`, `ddc-label-preview.tsx`)
- **Non-components / hooks / utils**: `kebab-case.ts` (e.g., `jra-calculator.ts`, `use-module-store.ts`)
- **Folders**: `kebab-case` (e.g., `batch-renamer/`)
- **Variables & Functions**: `camelCase`
- **Constants**: `UPPER_SNAKE_CASE`
- **Types / Interfaces**: `PascalCase`
- **Git Branches**: `feat/<feature-name>`, `fix/<bug-name>`

---

## 6. Code & Architecture Conventions

- **Modular UX**:
  - On first launch, show Onboarding so the user selects their mode: `librarian`, `archivist`, or `both`.
  - Only active modules appear in the collapsible slim left sidebar and Studio Hub.
  - Users can toggle modules anytime via the **Kelola Modul** page (no re-onboarding required).
- **TypeScript**:
  - `strict: true`; never use `any`.
  - Define explicit types for all IPC payloads and database rows in `src/renderer/src/types/` (or shared types).
- **Security (Electron)**:
  - Always keep `contextIsolation: true` and `nodeIntegration: false`.
  - Expose only minimal, validated IPC methods via `preload/index.ts`.
  - Never expose raw `fs` or `child_process` to the renderer.
- **Error Handling**:
  - Wrap all IPC handlers, file operations, and network requests (ISBN lookup) in `try-catch`.
  - Return structured IPC responses: `{ success: boolean; data: T | null; message: string }`.
- **Styling**:
  - Tailwind CSS with CSS variables for Light & Dark mode.
  - Minimalist, functional "Hybrid Studio" aesthetic: slim collapsible left sidebar, clean Studio Hub cards, generous whitespace for tables and print previews.
  - No inline styles unless dynamically computed (e.g., barcode/label print dimensions).

---

## 7. Git Rules

- Commit logically after each completed milestone/feature using conventional prefixes (`feat:`, `fix:`, `refactor:`, `style:`, `docs:`).
- Never commit `.env`, local `.sqlite` user data files, `node_modules/`, or build outputs (`out/`, `dist/`).

---

## 8. Roadmap & Features (v1.0 MVP)

### Completed
- [x] Phase 1: Project Foundation (Electron + Vite + React + Tailwind + SQLite + AppShell + Slim Sidebar + Light/Dark Mode)
- [x] Phase 2: Onboarding Mode Picker + Studio Hub + Kelola Modul (Module Manager)
- [x] Phase 3: Modul Pustakawan — Katalog Cepat (ISBN Lookup + Manual) & Ekspor CSV SLiMS / Excel
- [x] Phase 4: Modul Pustakawan — Generator Nomor Panggil (DDC) & Cetak Label Punggung Buku + Barcode (PDF)
- [x] Phase 5: Modul Arsiparis — Pemberkasan, Daftar Arsip, Kalkulator Retensi (JRA) & Ekspor Excel/PDF
- [x] Phase 6: Modul Arsiparis — Cetak Label Boks & Map Arsip (PDF)
- [x] Phase 7: Shared Utility — Batch File Renamer (format kustom + preview pola + rename massal aman + undo)

### Completed (v1.1.0)
- [x] Phase 8: Backup & Restore Database 1-Klik (`.sqlite` export, validation preview, `.bak` safety copy, instant reload)
- [x] Phase 9: Impor Massal CSV untuk Katalog Buku & Daftar Arsip (auto delimiter `,`/`;`, UTF-8 BOM, column mapping modal, single SQLite transaction, template CSV)
- [x] Phase 10: Kamus DDC & JRA Kustom (tabel `ddc_dictionary` & `jra_dictionary`, impor CSV/input manual di Pengaturan, autocomplete di form buku & arsip)

### Completed (v1.2.0)
- [x] Phase 11: Modul Pustakawan — Batch ISBN Lookup + Mode USB Barcode Scanner, Mode Stock Opname (persisten di SQLite + Berita Acara PDF/CSV), Preset Ukuran Stiker (A4, Tom & Jerry 103/121, Thermal 50×30mm & 80×40mm) + Kode Warna DDC (000–900), Ekspor INLISLite CSV & MARC21 (.mrk)
- [x] Phase 12: Modul Arsiparis — JRA Tracker Tahun Berjalan (Studio Hub & Daftar Arsip), Generator Daftar Usul Musnah / Usul Serah + Berita Acara Standar ANRI (PDF), Tautan File Digital (`archive_attachments` + `shell.openPath`), QR Code Offline SVG pada Label Boks & Map Arsip
- [x] Phase 13: Shared Utility — Simpan Preset Pola Rename di SQLite (`rename_presets`)

### Completed (v1.3.0)
- [x] Phase 14: Shared Utility — PDF Toolkit Offline (`pdf-lib`: Merge, Split halaman/rentang, Gambar ke PDF A4/F4/Asli, Kompresi Ringan + Alur Lanjut ke Batch Renamer & Daftar Arsip)
- [x] Phase 15: Shared Utility — Upgrade Batch File Renamer (token `{YYYY}`, `{MM}`, `{DD}`, `{SEQ3}`, `{SEQ4}`, `{KodeKlasifikasi}`, dropdown preset cepat, penerimaan file dari PDF Toolkit)
- [x] Phase 16: Distribusi & Skala — Multi-Workspace (`workspaces.json` + `.sqlite` terpisah per proyek + switcher 1-klik di Sidebar & Pengaturan) + Packaging Windows Installer & Portable (`npm run build:win`)

### Completed (v1.4.0)
- [x] Phase 17: Bilingual Penuh (`id` & `en`) — Type-safe `i18n.ts` (`useI18n`, `useLang`, `pickLang`), sinkronisasi terjemahan 100% di seluruh halaman, modal, utilitas, dan template cetak PDF (Label Buku, Berita Acara Stock Opname, Label Boks/Map Arsip, Daftar Arsip & Usul Musnah/Serah ANRI)
- [x] Phase 18: Upgrade PDF Toolkit Offline (`pdf-lib`) — Tambahan alat Watermark Teks (diagonal/stempel atas, warna & transparansi), Nomor Halaman Otomatis (4 format & 3 posisi), serta Rotasi & Hapus Halaman
- [x] Phase 19: Command Palette (`Ctrl+K`) & Pencarian Global — Pencarian instan lintas Katalog Buku, Daftar Arsip, Nomor Boks, Workspace, navigasi menu, dan aksi cepat tema/bahasa

### Completed (v1.5.0)
- [x] Phase 20: Modul Arsiparis — Ekspor Format SRIKANDI CSV (`archives:export-srikandi-csv`), Bon Pinjam Arsip Fisik / Out-Card (`archive_loans` + PDF Out-Card bilingual), Peta Rak & Kapasitas Boks (`DepotMapPage`)
- [x] Phase 21: Modul Pustakawan — Sub-Modul Opsional Sirkulasi Ringan & Kartu Anggota (`library_members`, `library_loans`, toggle di Kelola Modul, denda keterlambatan otomatis, cetak Kartu Anggota CR80 Barcode PDF), Dashboard Statistik & Laporan Akreditasi DDC (000–900 + PDF bilingual)

### Completed (v1.6.0)
- [x] Phase 22: OCR Offline (`tesseract.js`, `ind` + `eng`, cache lokal di `userData/ocr-cache`) — Tab **OCR Scan** di PDF Toolkit (ekstrak teks, akurasi, deteksi Nomor Surat/Tahun/Perihal, simpan `.txt`, kirim draft otomatis ke Daftar Arsip) & tombol **Scan OCR Auto-Fill** langsung di Form Arsip
- [x] Phase 23: Smart DDC & JRA Assist (`smart-assist.ts`) — Rekomendasi otomatis 3 kelas DDC di Form Buku & 3 jadwal JRA di Form Arsip secara offline berdasarkan kamus kustom + kamus bawaan

### Completed (v2.0.0)
- [x] Phase 24: Paket Sinkronisasi Tim (`.lastudio-sync` Export/Import Merge + deteksi duplikat otomatis & 3 strategi resolusi konflik dalam 1 transaksi SQLite)
- [x] Phase 25: Mode Folder Bersama / LAN Sync (SMB/NAS/Google Drive/OneDrive Desktop dengan proteksi `la-studio-sync.lock` anti-tabrakan, 1-klik Push & Pull Preview)
- [x] Phase 26: Riwayat Aktivitas / Audit Log (`audit_logs` SQLite, filter kategori, pencarian, ekspor CSV)

### Completed (v2.1.0)
- [x] Phase 27: UI Refresh v2.1.0 — Studio Hub 4-kolom dengan 12 ilustrasi vektor 2D emas & pencarian modul inline, Sidebar ikon 2D berwarna & kotak profil bawah lipat, Background blueprint perpustakaan/kearsipan Dark & Light Mode, Ikon bendera bahasa ID/EN di Pengaturan, Preview Pas Foto 3×4 + 6 tautan media sosial klik-langsung di Profil, serta Website Resmi One-Page Next.js (`web/`) terintegrasi GitHub Releases API

### Completed (v2.2.0)
- [x] Phase 28: Perpustakaan Umum & Khusus Instansi — Kamus DDC 13.412 kelas (000–999 + perluasan Indonesia `499.221`, `899.221`, `912.598`, `915.98`, `959.8`), Tajuk Subjek (`subjects`) + saran subjek dinamis dari katalog & 3 paket preset opsional (Umum/Pendidikan, Pemerintahan & Hukum, Geospasial & Lingkungan), Jenis Bahan (GMD) & Status Akses Koleksi, Metadata Kartografi/Peta (NLP, Skala, Proyeksi/Datum, Wilayah, Lokasi Laci/Tabung), Ekspor SLiMS CSV (`gmd_name`, `subjects`) & MARC21 (`034`, `255`, `506`, `650`), Jelajah Subjek Katalog & Kelas Utama DDC (000–900) dinamis, serta Preset Cetak Label Peta / Tabung Peta + QR Code Offline

### Future Ideas (v2.3+)

---

## 9. Do Not

- If user intent is ambiguous, stop and ask before assuming.
- Do not install new npm packages without informing/confirming with the user.
- Do not delete or move existing user files without confirmation.
- Do not use TypeScript `any`.
- Do not bypass Electron `contextIsolation` or expose unsafe Node APIs to the renderer.
- Do not require internet access for core local features (ISBN lookup should gracefully fall back to manual entry when offline).

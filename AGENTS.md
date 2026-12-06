# AGENTS.md — Library and Archives Studio (LA Studio)

## 1. Project Overview

- **Name**: Library and Archives Studio (`LA Studio`)
- **Description**: A local-first desktop companion toolkit designed to simplify daily technical workflows for librarians and archivists across schools, universities, government/private institutions, and communities.
- **Goal**: Reduce repetitive manual work (book cataloging, DDC call number & barcode label printing, SLiMS CSV export, archive listing, retention schedule calculation, box labeling, and bulk file renaming) in a clean, offline-ready desktop app.
- **Target Users**: Librarians (Perpustakaan Sekolah, Universitas, Instansi, Umum) and archivists / records staff (Unit Kearsipan Instansi, Kampus, Kantor, Organisasi).
- **UI Language**: Bahasa Indonesia (user-facing text), with codebase, comments, and identifiers in English.
- **Version**: `v1.0.0-mvp`
- **Status**: MVP v1.0 complete (ready for testing & iteration)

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

### Future Roadmap (v1.1+)
- [ ] Custom DDC / JRA dictionary CSV import
- [ ] Windows installer packaging & app icon (`npm run build:win`)
- [ ] Cloud sync & online plugin marketplace (v2.0)

---

## 9. Do Not

- If user intent is ambiguous, stop and ask before assuming.
- Do not install new npm packages without informing/confirming with the user.
- Do not delete or move existing user files without confirmation.
- Do not use TypeScript `any`.
- Do not bypass Electron `contextIsolation` or expose unsafe Node APIs to the renderer.
- Do not require internet access for core local features (ISBN lookup should gracefully fall back to manual entry when offline).

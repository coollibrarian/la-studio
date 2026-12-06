# DESIGN.md — LA Studio Design System (Impeccable Operate Mode)

## 1. Visual World & Surface Mode

- **Surface Mode**: `Operate` (precision desktop companion toolkit for librarians and archivists).
- **Visual World**: **Obsidian & Brushed Gold Studio** — directly harmonized with the LA Studio brand mark (matte obsidian `#0E0E0D` & brushed archival gold `#D6B46C` in Dark Mode; warm ivory parchment `#FAF8F3` & antique bronze-gold `#9A742B` in Light Mode).
- **Signature Move**: Catalog-index precision — hairline gold-tinted warm borders, tabular numerals (`tabular-nums`) for ISBNs, DDC call numbers, JRA years, subtle 3D depth feedback, and structured directory lists.

## 2. Semantic Color Tokens

Defined in `src/renderer/src/styles/globals.css` via CSS custom properties (`--la-*`):

| Token | Light Mode (Ivory & Bronze) | Dark Mode (Obsidian & Gold) | Role |
|---|---|---|---|
| `--la-canvas` | `#FAF8F3` | `#0E0E0D` | Main workspace background |
| `--la-surface` | `#FFFFFF` | `#171715` | Elevated tables, forms, panels |
| `--la-surface-subtle` | `#F3EFE4` | `#201F1C` | Secondary input / table header fills |
| `--la-sidebar` | `#EFEADD` | `#121210` | Distinct left navigation rail |
| `--la-border` | `#E2D9C5` | `#2C2922` | Structural hairline dividers |
| `--la-border-strong` | `#C8B896` | `#463F30` | Interactive hover / input borders |
| `--la-ink` | `#171614` | `#F7F4EC` | Primary text & headings |
| `--la-ink-secondary` | `#4A453B` | `#CFC8B8` | Secondary body & table metadata |
| `--la-ink-muted` | `#6E6656` | `#99917F` | Captions & helper text |
| `--la-accent` | `#9A742B` | `#D6B46C` | Brand gold focus, selection, active states |
| `--la-library` | `#9A742B` | `#D6B46C` | Pustakawan module semantic accent |
| `--la-archives` | `#2B6B59` | `#5BB99E` | Arsiparis module semantic accent |
| `--la-utility` | `#8B5A24` | `#E2A856` | Shared utility semantic accent |

## 3. Typography & Hierarchy

- **Sans**: `'Plus Jakarta Sans', 'Inter', 'Segoe UI', system-ui, sans-serif` (fixed rem scale, tight 1.15–1.2 steps).
- **Mono**: `'JetBrains Mono', 'Cascadia Code', 'Consolas', monospace` — used strictly for data (ISBN, DDC Call Numbers, Barcodes, Archive Codes, Filenames), never as decoration.
- **Numerals**: `font-variant-numeric: tabular-nums` on all tables, counters, years, and JRA schedules.

## 4. Interaction, Accessibility & Motion

- **Focus**: Visible 2px `--la-accent` focus ring via `:focus-visible` with `2px` offset on every interactive control.
- **Browser Surfaces**: Custom `::selection`, `caret-color`, `text-underline-offset: 3px`, and subtle palette-matched scrollbars.
- **Motion**: Fast, state-driven transitions (`150ms–200ms ease-out`) guarded by `@media (prefers-reduced-motion: reduce)`.
- **Loading States**: Skeleton rows inside tables rather than centered spinners.

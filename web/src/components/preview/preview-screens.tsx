'use client'

import { useState } from 'react'
import {
  AlertTriangle,
  Archive,
  BarChart3,
  BookOpen,
  BookUser,
  CheckCircle2,
  ClipboardCheck,
  Database,
  FileOutput,
  FileScan,
  FileStack,
  FolderSync,
  Lock,
  MapPin,
  Play,
  Plus,
  Printer,
  RotateCw,
  ShieldCheck,
  Sparkles,
  Upload
} from 'lucide-react'
import type { Lang } from '@/lib/i18n'
import {
  BARCODE_WIDTHS,
  OCR_SAMPLES,
  RENAME_PATTERNS,
  SAMPLE_ARCHIVES,
  SAMPLE_BOOKS,
  SAMPLE_DDC_STATS,
  SAMPLE_DEPOT_RACKS,
  type PreviewRouteId
} from '@/components/preview/preview-data'

type StickerPreset = 'A4' | 'TJ-103' | 'Thermal 50×30'
type PdfToolTab = 'ocr' | 'merge' | 'watermark'

interface PreviewScreensProps {
  route: PreviewRouteId
  lang: Lang
  searchQuery: string
  enabledModules: { library: boolean; archives: boolean; circulation: boolean }
  onToggleModule: (key: 'library' | 'archives' | 'circulation') => void
  onNavigate: (route: PreviewRouteId) => void
  onTriggerGate: (titleId: string, titleEn: string) => void
}

export function PreviewScreens({
  route,
  lang,
  searchQuery,
  enabledModules,
  onToggleModule,
  onNavigate,
  onTriggerGate
}: PreviewScreensProps) {
  const [selectedBookId, setSelectedBookId] = useState(SAMPLE_BOOKS[0].id)
  const [stickerPreset, setStickerPreset] = useState<StickerPreset>('TJ-103')
  const [selectedArchiveId, setSelectedArchiveId] = useState(SAMPLE_ARCHIVES[0].id)
  const [selectedRackId, setSelectedRackId] = useState(SAMPLE_DEPOT_RACKS[1].id)
  const [selectedPatternId, setSelectedPatternId] = useState(RENAME_PATTERNS[0].id)
  const [pdfTab, setPdfTab] = useState<PdfToolTab>('ocr')
  const [selectedOcrId, setSelectedOcrId] = useState(OCR_SAMPLES[0].id)
  const [syncTab, setSyncTab] = useState<'package' | 'lan' | 'audit'>('package')

  const q = searchQuery.trim().toLowerCase()
  const filteredBooks = SAMPLE_BOOKS.filter(
    (b) => !q || b.title.toLowerCase().includes(q) || b.ddc.toLowerCase().includes(q) || b.cutter.toLowerCase().includes(q)
  )
  const selectedBook =
    filteredBooks.find((b) => b.id === selectedBookId) ?? filteredBooks[0] ?? SAMPLE_BOOKS[0]

  const filteredArchives = SAMPLE_ARCHIVES.filter(
    (a) => !q || a.title.toLowerCase().includes(q) || a.code.toLowerCase().includes(q) || a.box.toLowerCase().includes(q)
  )
  const selectedArchive =
    filteredArchives.find((a) => a.id === selectedArchiveId) ?? filteredArchives[0] ?? SAMPLE_ARCHIVES[0]

  const selectedRack =
    SAMPLE_DEPOT_RACKS.find((r) => r.id === selectedRackId) ?? SAMPLE_DEPOT_RACKS[0]
  const selectedPattern =
    RENAME_PATTERNS.find((p) => p.id === selectedPatternId) ?? RENAME_PATTERNS[0]
  const selectedOcr =
    OCR_SAMPLES.find((o) => o.id === selectedOcrId) ?? OCR_SAMPLES[0]

  if (route === 'hub') {
    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold" style={{ color: 'var(--la-ink)' }}>
              Studio Hub
            </h3>
            <p className="text-xs" style={{ color: 'var(--la-ink-secondary)' }}>
              {lang === 'id'
                ? 'Ringkasan workspace lokal Anda. Klik kartu di bawah untuk membuka tiap fitur.'
                : 'Local workspace overview. Select any card below to open its screen.'}
            </p>
          </div>
          <span
            className="font-mono-data rounded-full px-2.5 py-1 text-[11px]"
            style={{ backgroundColor: 'var(--la-archives-soft)', color: 'var(--la-archives)' }}
          >
            {lang === 'id' ? '2 Arsip Jatuh Tempo JRA 2026' : '2 Archives Due for JRA 2026'}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { label: lang === 'id' ? 'Judul Buku' : 'Book Titles', val: '732', color: 'var(--la-library)', to: 'library-catalog' as PreviewRouteId },
            { label: lang === 'id' ? 'Daftar Arsip' : 'Archives', val: '418', color: 'var(--la-archives)', to: 'archives-list' as PreviewRouteId },
            { label: lang === 'id' ? 'Boks Depot' : 'Depot Boxes', val: '60', color: 'var(--la-archives)', to: 'archives-depot' as PreviewRouteId },
            { label: lang === 'id' ? 'Log Aktivitas' : 'Audit Logs', val: '124', color: 'var(--la-utility)', to: 'team-sync' as PreviewRouteId }
          ].map((stat) => (
            <button
              key={stat.label}
              type="button"
              onClick={() => onNavigate(stat.to)}
              className="rounded-xl border p-3.5 text-left transition-colors hover:border-[var(--la-border-gold)] cursor-pointer"
              style={{ borderColor: 'var(--la-border)', backgroundColor: 'var(--la-canvas)' }}
            >
              <div className="font-mono-data text-xl font-bold" style={{ color: stat.color }}>
                {stat.val}
              </div>
              <div className="mt-1 text-xs" style={{ color: 'var(--la-ink-secondary)' }}>
                {stat.label}
              </div>
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {[
            {
              title: lang === 'id' ? 'Katalog & Label DDC' : 'Catalog & DDC Labels',
              desc: lang === 'id' ? 'Scan ISBN, Smart DDC Assist, cetak stiker & barcode.' : 'ISBN scan, Smart DDC Assist, label & barcode print.',
              icon: BookOpen,
              color: 'var(--la-library)',
              to: 'library-catalog' as PreviewRouteId
            },
            {
              title: lang === 'id' ? 'Daftar Arsip & JRA' : 'Archives & JRA',
              desc: lang === 'id' ? 'Kalkulator retensi, ANRI PDF, SRIKANDI CSV & Peta Rak.' : 'Retention math, ANRI PDF, SRIKANDI CSV & Depot Map.',
              icon: Archive,
              color: 'var(--la-archives)',
              to: 'archives-list' as PreviewRouteId
            },
            {
              title: lang === 'id' ? 'OCR, PDF & Sync v2.0' : 'OCR, PDF & Sync v2.0',
              desc: lang === 'id' ? 'PDF Toolkit, OCR offline ID/EN, Batch Renamer & LAN Sync.' : 'PDF Toolkit, offline OCR, Batch Renamer & LAN Sync.',
              icon: FolderSync,
              color: 'var(--la-utility)',
              to: 'pdf-toolkit' as PreviewRouteId
            }
          ].map((card) => {
            const Icon = card.icon
            return (
              <button
                key={card.title}
                type="button"
                onClick={() => onNavigate(card.to)}
                className="flex flex-col justify-between rounded-xl border p-4 text-left transition-colors hover:border-[var(--la-border-gold)] cursor-pointer"
                style={{ borderColor: 'var(--la-border)', backgroundColor: 'var(--la-canvas)' }}
              >
                <Icon className="h-4 w-4" style={{ color: card.color }} />
                <div className="mt-3">
                  <div className="text-xs font-semibold" style={{ color: 'var(--la-ink)' }}>
                    {card.title}
                  </div>
                  <p className="mt-1 text-[11px] leading-relaxed" style={{ color: 'var(--la-ink-muted)' }}>
                    {card.desc}
                  </p>
                </div>
              </button>
            )
          })}
        </div>
      </div>
    )
  }

  if (route === 'library-catalog') {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold" style={{ color: 'var(--la-ink)' }}>
              {lang === 'id' ? 'Katalog Buku (ISBN & DDC)' : 'Book Catalog (ISBN & DDC)'}
            </h3>
            <p className="text-[11px]" style={{ color: 'var(--la-ink-muted)' }}>
              {lang === 'id' ? 'Klik baris buku untuk melihat detail bibliografi & Smart DDC.' : 'Click a book row to inspect bibliographic & DDC details.'}
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => onTriggerGate('Tambah Buku / Batch ISBN Scanner', 'Add Book / Batch ISBN Scanner')}
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold cursor-pointer"
              style={{ backgroundColor: 'var(--la-accent)', color: 'var(--la-accent-ink)' }}
            >
              <Plus className="h-3 w-3" />
              <span>{lang === 'id' ? 'Tambah / ISBN' : 'Add / ISBN'}</span>
            </button>
            <button
              type="button"
              onClick={() => onTriggerGate('Ekspor SLiMS / INLISLite / MARC21', 'Export SLiMS / INLISLite / MARC21')}
              className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium cursor-pointer hover:border-[var(--la-border-gold)]"
              style={{ borderColor: 'var(--la-border)', color: 'var(--la-ink-secondary)' }}
            >
              <FileOutput className="h-3 w-3" />
              <span>SLiMS / MARC21</span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto rounded-xl border text-xs" style={{ borderColor: 'var(--la-border)' }}>
          <div
            className="grid min-w-[440px] grid-cols-[96px_1fr_118px_56px] border-b px-3 py-2 font-medium"
            style={{ borderColor: 'var(--la-border)', backgroundColor: 'var(--la-surface-subtle)', color: 'var(--la-ink-muted)' }}
          >
            <span>DDC</span>
            <span>{lang === 'id' ? 'Judul & Pengarang' : 'Title & Author'}</span>
            <span>ISBN</span>
            <span className="text-right">{lang === 'id' ? 'Eks' : 'Qty'}</span>
          </div>
          {filteredBooks.map((row, idx) => (
            <button
              key={row.id}
              type="button"
              onClick={() => setSelectedBookId(row.id)}
              className="grid min-w-[440px] w-full grid-cols-[96px_1fr_118px_56px] items-center px-3 py-2.5 text-left transition-colors cursor-pointer hover:bg-[var(--la-surface-hover)]"
              style={{
                borderTop: idx > 0 ? '1px solid var(--la-border)' : undefined,
                backgroundColor: selectedBook.id === row.id ? 'var(--la-library-soft)' : 'transparent'
              }}
            >
              <span className="font-mono-data font-semibold" style={{ color: 'var(--la-library)' }}>
                {row.ddc} {row.cutter}
              </span>
              <div className="truncate pr-2">
                <div className="truncate font-medium" style={{ color: 'var(--la-ink)' }}>{row.title}</div>
                <div className="text-[10px]" style={{ color: 'var(--la-ink-muted)' }}>{row.author} · {row.year}</div>
              </div>
              <span className="font-mono-data text-[10px]" style={{ color: 'var(--la-ink-secondary)' }}>{row.isbn}</span>
              <span className="font-mono-data text-right" style={{ color: 'var(--la-ink-secondary)' }}>{row.copies}</span>
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-xs" style={{ borderColor: 'var(--la-border)', backgroundColor: 'var(--la-canvas)' }}>
          <span style={{ color: 'var(--la-ink-secondary)' }}>
            {lang === 'id' ? 'Dipilih:' : 'Selected:'}{' '}
            <strong style={{ color: 'var(--la-ink)' }}>{selectedBook.title}</strong> ({selectedBook.barcode})
          </span>
          <button
            type="button"
            onClick={() => onNavigate('library-labels')}
            className="font-mono-data text-[11px] font-semibold hover:underline cursor-pointer"
            style={{ color: 'var(--la-library)' }}
          >
            {lang === 'id' ? 'Buka di Cetak Label →' : 'Open in Label Printer →'}
          </button>
        </div>
      </div>
    )
  }

  if (route === 'library-labels') {
    return (
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.1fr_1fr]">
        <div className="space-y-2.5">
          <div className="text-sm font-semibold" style={{ color: 'var(--la-ink)' }}>
            {lang === 'id' ? 'Pilih Buku untuk Label Punggung' : 'Select Book for Spine Label'}
          </div>
          <div className="space-y-1.5">
            {SAMPLE_BOOKS.map((book) => (
              <button
                key={book.id}
                type="button"
                onClick={() => setSelectedBookId(book.id)}
                className="flex w-full items-center justify-between rounded-xl border px-3 py-2.5 text-left text-xs transition-colors cursor-pointer"
                style={{
                  borderColor: selectedBook.id === book.id ? 'var(--la-border-gold)' : 'var(--la-border)',
                  backgroundColor: selectedBook.id === book.id ? 'var(--la-library-soft)' : 'var(--la-canvas)'
                }}
              >
                <div className="truncate pr-2">
                  <div className="truncate font-medium" style={{ color: 'var(--la-ink)' }}>{book.title}</div>
                  <div className="font-mono-data text-[10px]" style={{ color: 'var(--la-ink-muted)' }}>{book.barcode}</div>
                </div>
                <span className="font-mono-data shrink-0 font-semibold" style={{ color: 'var(--la-library)' }}>
                  {book.ddc}
                </span>
              </button>
            ))}
          </div>
        </div>

        <div
          className="la-depth-2 flex flex-col justify-between rounded-xl border p-4 shadow-md"
          style={{ borderColor: 'var(--la-border-gold)', backgroundColor: 'var(--la-canvas)' }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <span className="font-semibold" style={{ color: 'var(--la-ink)' }}>
              {lang === 'id' ? 'Preset Kertas Stiker' : 'Sticker Preset'}
            </span>
            <div className="flex gap-1">
              {(['A4', 'TJ-103', 'Thermal 50×30'] as const).map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setStickerPreset(preset)}
                  className="font-mono-data rounded border px-1.5 py-0.5 text-[10px] cursor-pointer"
                  style={{
                    borderColor: stickerPreset === preset ? 'var(--la-library)' : 'var(--la-border)',
                    backgroundColor: stickerPreset === preset ? 'var(--la-library-soft)' : 'transparent',
                    color: stickerPreset === preset ? 'var(--la-library)' : 'var(--la-ink-muted)'
                  }}
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          <div className="my-4 rounded-lg border bg-[#ffffff] p-4 text-[#18181b]" style={{ borderColor: 'rgba(24,24,27,0.14)' }}>
            <div className="flex items-start justify-between border-b border-zinc-200 pb-2">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                PERPUSTAKAAN PUSAT · {stickerPreset}
              </span>
              <span className="rounded px-1.5 py-0.5 font-mono-data text-[9px] font-bold text-white" style={{ backgroundColor: selectedBook.ddcColor }}>
                {selectedBook.ddcGroup}
              </span>
            </div>
            <div className="mt-3 flex items-center justify-between gap-3">
              <div className="font-mono-data text-sm leading-tight font-bold">
                <div>{selectedBook.ddc}</div>
                <div>{selectedBook.cutter}</div>
                <div className="text-zinc-500">{selectedBook.initial}</div>
              </div>
              <div className="flex flex-col items-end">
                <svg viewBox="0 0 110 34" className="h-8 w-28" aria-label="Barcode preview" role="img">
                  {BARCODE_WIDTHS.reduce<{ x: number; els: React.ReactElement[] }>(
                    (acc, w, i) => {
                      if (i % 2 === 0) {
                        acc.els.push(<rect key={i} x={acc.x} y={0} width={w * 1.9} height={28} fill="#18181b" />)
                      }
                      acc.x += w * 2.1
                      return acc
                    },
                    { x: 2, els: [] }
                  ).els}
                </svg>
                <span className="font-mono-data text-[9px] text-zinc-500">{selectedBook.barcode}</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onTriggerGate(`Cetak Label PDF (${stickerPreset})`, `Print Label PDF (${stickerPreset})`)}
            className="flex w-full items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold cursor-pointer"
            style={{ backgroundColor: 'var(--la-accent)', color: 'var(--la-accent-ink)' }}
          >
            <Printer className="h-3.5 w-3.5" />
            <span>{lang === 'id' ? 'Cetak Label PDF' : 'Print Label PDF'}</span>
          </button>
        </div>
      </div>
    )
  }

  if (route === 'library-stock-opname') {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-semibold" style={{ color: 'var(--la-ink)' }}>
            <ClipboardCheck className="h-4 w-4" style={{ color: 'var(--la-library)' }} />
            <span>{lang === 'id' ? 'Stock Opname Koleksi 2026' : 'Collection Stock Opname 2026'}</span>
          </div>
          <button
            type="button"
            onClick={() => onTriggerGate('Cetak Berita Acara Stock Opname (PDF/CSV)', 'Export Stock Opname Report (PDF/CSV)')}
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer"
            style={{ backgroundColor: 'var(--la-accent)', color: 'var(--la-accent-ink)' }}
          >
            <Printer className="h-3.5 w-3.5" />
            <span>{lang === 'id' ? 'Berita Acara PDF' : 'Export Report PDF'}</span>
          </button>
        </div>

        <div className="grid grid-cols-3 gap-3 text-center text-xs">
          <div className="rounded-xl border p-3" style={{ borderColor: 'var(--la-border)', backgroundColor: 'var(--la-canvas)' }}>
            <div className="font-mono-data text-lg font-bold" style={{ color: 'var(--la-archives)' }}>694</div>
            <div style={{ color: 'var(--la-ink-muted)' }}>{lang === 'id' ? 'Ditemukan' : 'Found'}</div>
          </div>
          <div className="rounded-xl border p-3" style={{ borderColor: 'var(--la-border)', backgroundColor: 'var(--la-canvas)' }}>
            <div className="font-mono-data text-lg font-bold" style={{ color: 'var(--la-library)' }}>26</div>
            <div style={{ color: 'var(--la-ink-muted)' }}>{lang === 'id' ? 'Belum Dicek' : 'Pending'}</div>
          </div>
          <div className="rounded-xl border p-3" style={{ borderColor: 'var(--la-border)', backgroundColor: 'var(--la-canvas)' }}>
            <div className="font-mono-data text-lg font-bold text-rose-400">12</div>
            <div style={{ color: 'var(--la-ink-muted)' }}>{lang === 'id' ? 'Hilang / Rusak' : 'Missing'}</div>
          </div>
        </div>

        <div className="divide-y rounded-xl border text-xs" style={{ borderColor: 'var(--la-border)' }}>
          {SAMPLE_BOOKS.map((b) => (
            <div key={b.id} className="flex items-center justify-between px-3.5 py-2.5" style={{ borderColor: 'var(--la-border)' }}>
              <div className="truncate pr-3">
                <span className="font-mono-data mr-2" style={{ color: 'var(--la-ink-muted)' }}>{b.barcode}</span>
                <span style={{ color: 'var(--la-ink)' }}>{b.title}</span>
              </div>
              <span
                className="font-mono-data shrink-0 rounded-full px-2 py-0.5 text-[10px]"
                style={{
                  backgroundColor: b.opnameStatus === 'found' ? 'var(--la-archives-soft)' : 'var(--la-library-soft)',
                  color: b.opnameStatus === 'found' ? 'var(--la-archives)' : 'var(--la-library)'
                }}
              >
                {b.opnameStatus === 'found' ? (lang === 'id' ? 'Cocok' : 'Verified') : b.opnameStatus === 'pending' ? 'Pending' : (lang === 'id' ? 'Cek Ulang' : 'Check')}
              </span>
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (route === 'library-circulation') {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-semibold" style={{ color: 'var(--la-ink)' }}>
            <BookUser className="h-4 w-4" style={{ color: 'var(--la-library)' }} />
            <span>{lang === 'id' ? 'Sirkulasi Ringan & Kartu Anggota CR80' : 'Circulation & CR80 Member Cards'}</span>
          </div>
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => onTriggerGate('Catat Peminjaman / Pengembalian', 'Record Loan / Return')}
              className="rounded-lg px-2.5 py-1.5 text-[11px] font-semibold cursor-pointer"
              style={{ backgroundColor: 'var(--la-accent)', color: 'var(--la-accent-ink)' }}
            >
              {lang === 'id' ? '+ Pinjam Buku' : '+ New Loan'}
            </button>
            <button
              type="button"
              onClick={() => onTriggerGate('Cetak Kartu Anggota CR80 Barcode', 'Print CR80 Barcode Member Card')}
              className="rounded-lg border px-2.5 py-1.5 text-[11px] font-medium cursor-pointer"
              style={{ borderColor: 'var(--la-border)', color: 'var(--la-ink-secondary)' }}
            >
              {lang === 'id' ? 'Cetak Kartu CR80' : 'Print CR80 Card'}
            </button>
          </div>
        </div>

        <div className="divide-y rounded-xl border text-xs" style={{ borderColor: 'var(--la-border)' }}>
          {[
            { member: 'Nadia Putri (A-2026-014)', book: 'Pengantar Klasifikasi DDC Edisi 23', due: '16 Des 2026', fine: 'Rp 0' },
            { member: 'Rizky Pratama (A-2026-089)', book: 'Sejarah Nasional & Dokumentasi', due: '07 Des 2026', fine: 'Rp 3.000' }
          ].map((loan) => (
            <div key={loan.member} className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-3" style={{ borderColor: 'var(--la-border)' }}>
              <div>
                <div className="font-semibold" style={{ color: 'var(--la-ink)' }}>{loan.member}</div>
                <div className="text-[11px]" style={{ color: 'var(--la-ink-secondary)' }}>{loan.book}</div>
              </div>
              <div className="text-right font-mono-data text-[11px]">
                <div style={{ color: 'var(--la-ink-muted)' }}>{lang === 'id' ? 'Tempo:' : 'Due:'} {loan.due}</div>
                <div style={{ color: loan.fine === 'Rp 0' ? 'var(--la-archives)' : 'var(--la-library)' }}>{loan.fine}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (route === 'library-stats') {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-semibold" style={{ color: 'var(--la-ink)' }}>
            <BarChart3 className="h-4 w-4" style={{ color: 'var(--la-library)' }} />
            <span>{lang === 'id' ? 'Statistik & Laporan Akreditasi DDC (000–900)' : 'DDC 000–900 Accreditation Statistics'}</span>
          </div>
          <button
            type="button"
            onClick={() => onTriggerGate('Cetak Laporan Akreditasi DDC (PDF)', 'Export DDC Accreditation Report (PDF)')}
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer"
            style={{ backgroundColor: 'var(--la-accent)', color: 'var(--la-accent-ink)' }}
          >
            <Printer className="h-3.5 w-3.5" />
            <span>{lang === 'id' ? 'Laporan PDF' : 'Export PDF'}</span>
          </button>
        </div>

        <div className="space-y-2.5 rounded-xl border p-4" style={{ borderColor: 'var(--la-border)', backgroundColor: 'var(--la-canvas)' }}>
          {SAMPLE_DDC_STATS.map((row) => (
            <div key={row.cls} className="space-y-1 text-xs">
              <div className="flex items-center justify-between">
                <span style={{ color: 'var(--la-ink)' }}>
                  <span className="font-mono-data mr-2 font-bold" style={{ color: 'var(--la-library)' }}>{row.cls}</span>
                  {lang === 'id' ? row.labelId : row.labelEn}
                </span>
                <span className="font-mono-data" style={{ color: 'var(--la-ink-secondary)' }}>{row.count}</span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full" style={{ backgroundColor: 'var(--la-surface-subtle)' }}>
                <div className="h-full rounded-full" style={{ width: `${row.pct}%`, backgroundColor: 'var(--la-library)' }} />
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (route === 'archives-list') {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold" style={{ color: 'var(--la-ink)' }}>
              {lang === 'id' ? 'Daftar Arsip & Kalkulator Retensi (JRA)' : 'Archive List & JRA Retention'}
            </h3>
            <p className="text-[11px]" style={{ color: 'var(--la-ink-muted)' }}>
              {lang === 'id' ? 'Klik baris untuk melihat perhitungan JRA & lokasi boks.' : 'Click a row to inspect JRA math & box location.'}
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => onTriggerGate('Terbitkan Usul Musnah / Serah ANRI (PDF)', 'Generate ANRI Disposal / Transfer PDF')}
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold cursor-pointer"
              style={{ backgroundColor: 'var(--la-archives)', color: '#0a0a0b' }}
            >
              <Printer className="h-3 w-3" />
              <span>ANRI PDF</span>
            </button>
            <button
              type="button"
              onClick={() => onTriggerGate('Ekspor SRIKANDI CSV', 'Export SRIKANDI CSV')}
              className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium cursor-pointer"
              style={{ borderColor: 'var(--la-border)', color: 'var(--la-ink-secondary)' }}
            >
              <FileOutput className="h-3 w-3" />
              <span>SRIKANDI CSV</span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto rounded-xl border text-xs" style={{ borderColor: 'var(--la-border)' }}>
          <div
            className="grid min-w-[420px] grid-cols-[74px_1fr_130px_76px] border-b px-3 py-2 font-medium"
            style={{ borderColor: 'var(--la-border)', backgroundColor: 'var(--la-surface-subtle)', color: 'var(--la-ink-muted)' }}
          >
            <span>{lang === 'id' ? 'Kode' : 'Code'}</span>
            <span>{lang === 'id' ? 'Uraian Berkas' : 'Record Title'}</span>
            <span>{lang === 'id' ? 'Nasib Akhir' : 'Disposition'}</span>
            <span className="text-right">{lang === 'id' ? 'Boks' : 'Box'}</span>
          </div>
          {filteredArchives.map((row, idx) => (
            <button
              key={row.id}
              type="button"
              onClick={() => setSelectedArchiveId(row.id)}
              className="grid min-w-[420px] w-full grid-cols-[74px_1fr_130px_76px] items-center px-3 py-2.5 text-left transition-colors cursor-pointer hover:bg-[var(--la-surface-hover)]"
              style={{
                borderTop: idx > 0 ? '1px solid var(--la-border)' : undefined,
                backgroundColor: selectedArchive.id === row.id ? 'var(--la-archives-soft)' : 'transparent'
              }}
            >
              <span className="font-mono-data font-semibold" style={{ color: 'var(--la-archives)' }}>{row.code}</span>
              <span className="truncate pr-2 font-medium" style={{ color: 'var(--la-ink)' }}>{row.title}</span>
              <span className="font-mono-data truncate text-[10px]" style={{ color: 'var(--la-ink-secondary)' }}>
                {lang === 'id' ? row.fateId : row.fateEn}
              </span>
              <span className="font-mono-data text-right text-[11px]" style={{ color: 'var(--la-ink-secondary)' }}>{row.box}</span>
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-xs" style={{ borderColor: 'var(--la-border)', backgroundColor: 'var(--la-canvas)' }}>
          <span style={{ color: 'var(--la-ink-secondary)' }}>
            {selectedArchive.code} · Aktif {selectedArchive.activeYears} th · Inaktif {selectedArchive.inactiveYears} th · {selectedArchive.box} ({selectedArchive.rack})
          </span>
          <button
            type="button"
            onClick={() => onNavigate('archives-labels')}
            className="font-mono-data text-[11px] font-semibold hover:underline cursor-pointer"
            style={{ color: 'var(--la-archives)' }}
          >
            {lang === 'id' ? 'Buka Label Boks →' : 'Open Box Label →'}
          </button>
        </div>
      </div>
    )
  }

  if (route === 'archives-labels') {
    return (
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.1fr_1fr]">
        <div className="space-y-2">
          <div className="text-sm font-semibold" style={{ color: 'var(--la-ink)' }}>
            {lang === 'id' ? 'Pilih Boks / Berkas Arsip' : 'Select Archive Box / Folder'}
          </div>
          {SAMPLE_ARCHIVES.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setSelectedArchiveId(item.id)}
              className="flex w-full items-center justify-between rounded-xl border px-3 py-2.5 text-left text-xs cursor-pointer"
              style={{
                borderColor: selectedArchive.id === item.id ? 'var(--la-archives)' : 'var(--la-border)',
                backgroundColor: selectedArchive.id === item.id ? 'var(--la-archives-soft)' : 'var(--la-canvas)'
              }}
            >
              <div className="truncate pr-2">
                <div className="truncate font-medium" style={{ color: 'var(--la-ink)' }}>{item.title}</div>
                <div className="font-mono-data text-[10px]" style={{ color: 'var(--la-ink-muted)' }}>{item.code} · {item.rack}</div>
              </div>
              <span className="font-mono-data shrink-0 font-semibold" style={{ color: 'var(--la-archives)' }}>{item.box}</span>
            </button>
          ))}
        </div>

        <div className="la-depth-2 flex flex-col justify-between rounded-xl border p-4 shadow-md" style={{ borderColor: 'var(--la-border)', backgroundColor: 'var(--la-canvas)' }}>
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-semibold" style={{ color: 'var(--la-ink)' }}>
              {lang === 'id' ? 'Label Boks Arsip (QR Offline)' : 'Archive Box Label (Offline QR)'}
            </span>
            <span className="font-mono-data" style={{ color: 'var(--la-archives)' }}>{selectedArchive.box}</span>
          </div>
          <div className="my-4 flex items-center justify-between gap-3 rounded-lg border bg-[#ffffff] p-3.5 text-[#18181b]" style={{ borderColor: 'rgba(24,24,27,0.14)' }}>
            <div className="space-y-1">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">UNIT KEARSIPAN I</div>
              <div className="font-mono-data text-base font-bold text-[#2b6b59]">{selectedArchive.box} / {selectedArchive.rack}</div>
              <div className="text-[11px] text-zinc-600">{selectedArchive.code} — Kurun {selectedArchive.period}</div>
              <div className="font-mono-data text-[10px] text-zinc-500">{lang === 'id' ? selectedArchive.fateId : selectedArchive.fateEn}</div>
            </div>
            <svg viewBox="0 0 29 29" className="h-14 w-14 shrink-0" aria-label="QR preview" role="img">
              <rect width="29" height="29" fill="#ffffff" />
              <path fill="#18181b" d="M1 1h7v7H1zm1 1v5h5V2zm1 1h3v3H3zM21 1h7v7h-7zm1 1v5h5V2zm1 1h3v3h-3zM1 21h7v7H1zm1 1v5h5v-5zm1 1h3v3H3zM10 2h2v2h-2zm4 0h3v2h-3zm-4 4h2v2h-2zm3 1h2v3h-2zm3 1h3v2h-3zM2 10h3v2H2zm5 0h2v3H7zm4 1h3v2h-3zm5 0h2v2h-2zm4 0h4v2h-4zm5 0h3v3h-3zM2 14h2v4H2zm4 1h3v2H6zm5 0h2v4h-2zm4-1h3v3h-3zm5 1h2v3h-2zm4 1h4v2h-4zM10 21h3v2h-3zm5 0h2v4h-2zm4 0h3v2h-3zm5 0h4v2h-4zm-14 4h4v3h-4zm9 0h3v3h-3zm5 1h3v2h-3z" />
            </svg>
          </div>
          <button
            type="button"
            onClick={() => onTriggerGate(`Cetak Label ${selectedArchive.box} (PDF)`, `Print ${selectedArchive.box} Label (PDF)`)}
            className="flex w-full items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold cursor-pointer"
            style={{ backgroundColor: 'var(--la-archives)', color: '#0a0a0b' }}
          >
            <Printer className="h-3.5 w-3.5" />
            <span>{lang === 'id' ? 'Cetak Label Boks PDF' : 'Print Box Label PDF'}</span>
          </button>
        </div>
      </div>
    )
  }

  if (route === 'archives-loans') {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-semibold" style={{ color: 'var(--la-ink)' }}>
            <FileOutput className="h-4 w-4" style={{ color: 'var(--la-archives)' }} />
            <span>{lang === 'id' ? 'Bon Pinjam Arsip Fisik (Out-Card)' : 'Physical Archive Loans (Out-Card)'}</span>
          </div>
          <button
            type="button"
            onClick={() => onTriggerGate('Cetak Out-Card Bilingual (PDF)', 'Print Bilingual Out-Card (PDF)')}
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer"
            style={{ backgroundColor: 'var(--la-archives)', color: '#0a0a0b' }}
          >
            <Printer className="h-3.5 w-3.5" />
            <span>{lang === 'id' ? 'Cetak Out-Card PDF' : 'Print Out-Card PDF'}</span>
          </button>
        </div>

        <div className="divide-y rounded-xl border text-xs" style={{ borderColor: 'var(--la-border)' }}>
          {[
            { borrower: 'Bagian Hukum — Ibu Sinta', archive: 'HK.01.02 · SK Tim Akreditasi (BOKS 04)', statusId: 'Dipinjam · Kembali 15 Des', statusEn: 'On Loan · Due 15 Dec' },
            { borrower: 'Inspektorat Internal', archive: 'KU.03.01 · LPJ Pengadaan (BOKS 09)', statusId: 'Sudah Kembali', statusEn: 'Returned' }
          ].map((item) => (
            <div key={item.borrower} className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-3" style={{ borderColor: 'var(--la-border)' }}>
              <div>
                <div className="font-semibold" style={{ color: 'var(--la-ink)' }}>{item.borrower}</div>
                <div className="text-[11px]" style={{ color: 'var(--la-ink-secondary)' }}>{item.archive}</div>
              </div>
              <span className="font-mono-data rounded-full px-2.5 py-0.5 text-[10px]" style={{ backgroundColor: 'var(--la-archives-soft)', color: 'var(--la-archives)' }}>
                {lang === 'id' ? item.statusId : item.statusEn}
              </span>
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (route === 'archives-depot') {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-semibold" style={{ color: 'var(--la-ink)' }}>
            <MapPin className="h-4 w-4" style={{ color: 'var(--la-archives)' }} />
            <span>{lang === 'id' ? 'Peta Rak & Kapasitas Boks Depot' : 'Depot Rack & Box Capacity Map'}</span>
          </div>
          <button
            type="button"
            onClick={() => onTriggerGate('Kelola Rak & Tata Letak Depot', 'Manage Racks & Depot Layout')}
            className="rounded-lg border px-2.5 py-1.5 text-[11px] font-medium cursor-pointer"
            style={{ borderColor: 'var(--la-border)', color: 'var(--la-ink-secondary)' }}
          >
            {lang === 'id' ? '+ Tambah Rak' : '+ Add Rack'}
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {SAMPLE_DEPOT_RACKS.map((rack) => {
            const pct = Math.round((rack.used / rack.capacity) * 100)
            const isSelected = selectedRack.id === rack.id
            return (
              <button
                key={rack.id}
                type="button"
                onClick={() => setSelectedRackId(rack.id)}
                className="rounded-xl border p-3 text-left transition-colors cursor-pointer"
                style={{
                  borderColor: isSelected ? 'var(--la-archives)' : 'var(--la-border)',
                  backgroundColor: isSelected ? 'var(--la-archives-soft)' : 'var(--la-canvas)'
                }}
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono-data text-sm font-bold" style={{ color: 'var(--la-ink)' }}>{rack.id}</span>
                  <span className="font-mono-data text-[10px]" style={{ color: pct >= 90 ? '#fb7185' : 'var(--la-archives)' }}>{pct}%</span>
                </div>
                <div className="mt-1 text-[11px]" style={{ color: 'var(--la-ink-muted)' }}>{rack.zone} · {rack.used}/{rack.capacity} boks</div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full" style={{ backgroundColor: 'var(--la-surface-subtle)' }}>
                  <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: pct >= 90 ? '#fb7185' : 'var(--la-archives)' }} />
                </div>
              </button>
            )
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-xs" style={{ borderColor: 'var(--la-border)', backgroundColor: 'var(--la-canvas)' }}>
          <span style={{ color: 'var(--la-ink-secondary)' }}>
            {selectedRack.id} ({selectedRack.zone}): <strong className="font-mono-data" style={{ color: 'var(--la-ink)' }}>{selectedRack.boxes.join(', ')}</strong>
          </span>
          <span className="font-mono-data text-[11px]" style={{ color: 'var(--la-archives)' }}>
            {selectedRack.capacity - selectedRack.used} {lang === 'id' ? 'slot kosong' : 'free slots'}
          </span>
        </div>
      </div>
    )
  }

  if (route === 'renamer') {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-sm font-semibold" style={{ color: 'var(--la-ink)' }}>
            {lang === 'id' ? 'Batch File Renamer (Preset + Undo)' : 'Batch File Renamer (Presets + Undo)'}
          </div>
          <div className="flex gap-1.5">
            {RENAME_PATTERNS.map((p, idx) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setSelectedPatternId(p.id)}
                className="font-mono-data rounded-md border px-2 py-1 text-[10px] cursor-pointer"
                style={{
                  borderColor: selectedPattern.id === p.id ? 'var(--la-utility)' : 'var(--la-border)',
                  backgroundColor: selectedPattern.id === p.id ? 'var(--la-utility-soft)' : 'var(--la-canvas)',
                  color: selectedPattern.id === p.id ? 'var(--la-utility)' : 'var(--la-ink-muted)'
                }}
              >
                {lang === 'id' ? `Preset ${idx + 1}` : `Preset ${idx + 1}`}
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-xl border px-3.5 py-2.5 font-mono-data text-xs" style={{ borderColor: 'var(--la-border)', backgroundColor: 'var(--la-canvas)', color: 'var(--la-utility)' }}>
          {selectedPattern.pattern}
        </div>

        <div className="divide-y rounded-xl border font-mono-data text-xs" style={{ borderColor: 'var(--la-border)' }}>
          {['IMG_0841.pdf', 'IMG_0842.pdf', 'IMG_0843.pdf'].map((before, i) => (
            <div key={before} className="flex items-center justify-between gap-2 px-3.5 py-2.5" style={{ borderColor: 'var(--la-border)' }}>
              <span style={{ color: 'var(--la-ink-muted)' }}>{before}</span>
              <span style={{ color: 'var(--la-ink-muted)' }}>→</span>
              <span className="font-medium" style={{ color: 'var(--la-ink)' }}>{selectedPattern.outputs[i]}</span>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={() => onTriggerGate('Eksekusi Rename Massal di Folder Lokal', 'Execute Batch Rename on Local Folder')}
          className="inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold cursor-pointer"
          style={{ backgroundColor: 'var(--la-accent)', color: 'var(--la-accent-ink)' }}
        >
          <Play className="h-3.5 w-3.5" />
          <span>{lang === 'id' ? 'Jalankan Rename Massal' : 'Run Batch Rename'}</span>
        </button>
      </div>
    )
  }

  if (route === 'pdf-toolkit') {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-semibold" style={{ color: 'var(--la-ink)' }}>
            <FileStack className="h-4 w-4" style={{ color: 'var(--la-utility)' }} />
            <span>{lang === 'id' ? 'PDF Toolkit & OCR Offline' : 'Offline PDF Toolkit & OCR'}</span>
          </div>
          <div className="flex gap-1.5">
            {([
              { id: 'ocr', label: 'OCR Scan' },
              { id: 'merge', label: 'Merge / Split' },
              { id: 'watermark', label: 'Watermark & Page#' }
            ] as const).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setPdfTab(t.id)}
                className="rounded-md border px-2.5 py-1 text-[11px] font-medium cursor-pointer"
                style={{
                  borderColor: pdfTab === t.id ? 'var(--la-utility)' : 'var(--la-border)',
                  backgroundColor: pdfTab === t.id ? 'var(--la-utility-soft)' : 'var(--la-canvas)',
                  color: pdfTab === t.id ? 'var(--la-utility)' : 'var(--la-ink-muted)'
                }}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {pdfTab === 'ocr' && (
          <div className="space-y-3 rounded-xl border p-4" style={{ borderColor: 'var(--la-border)', backgroundColor: 'var(--la-canvas)' }}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex gap-1.5">
                {OCR_SAMPLES.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSelectedOcrId(s.id)}
                    className="font-mono-data rounded-md border px-2 py-1 text-[10px] cursor-pointer"
                    style={{
                      borderColor: selectedOcr.id === s.id ? 'var(--la-utility)' : 'var(--la-border)',
                      backgroundColor: selectedOcr.id === s.id ? 'var(--la-utility-soft)' : 'var(--la-surface)',
                      color: selectedOcr.id === s.id ? 'var(--la-utility)' : 'var(--la-ink-muted)'
                    }}
                  >
                    {s.file}
                  </button>
                ))}
              </div>
              <span className="font-mono-data text-[11px]" style={{ color: 'var(--la-utility)' }}>
                <Sparkles className="mr-1 inline h-3 w-3" />
                {selectedOcr.accuracy}
              </span>
            </div>
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between rounded-lg border px-3 py-2" style={{ borderColor: 'var(--la-border)', backgroundColor: 'var(--la-surface)' }}>
                <span style={{ color: 'var(--la-ink-muted)' }}>{lang === 'id' ? 'Nomor Surat' : 'Letter No.'}</span>
                <span className="font-mono-data" style={{ color: 'var(--la-ink)' }}>{selectedOcr.letterNo}</span>
              </div>
              <div className="flex justify-between rounded-lg border px-3 py-2" style={{ borderColor: 'var(--la-border)', backgroundColor: 'var(--la-surface)' }}>
                <span style={{ color: 'var(--la-ink-muted)' }}>{lang === 'id' ? 'Perihal' : 'Subject'}</span>
                <span className="truncate pl-4 text-right" style={{ color: 'var(--la-ink)' }}>{lang === 'id' ? selectedOcr.subjectId : selectedOcr.subjectEn}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onTriggerGate('Scan OCR Offline & Kirim Draft ke Arsip', 'Run Offline OCR & Send Draft to Archives')}
              className="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold cursor-pointer"
              style={{ backgroundColor: 'var(--la-accent)', color: 'var(--la-accent-ink)' }}
            >
              <FileScan className="h-3.5 w-3.5" />
              <span>{lang === 'id' ? 'Scan File PDF/Gambar Anda' : 'Scan Your PDF/Image'}</span>
            </button>
          </div>
        )}

        {pdfTab !== 'ocr' && (
          <div className="space-y-3 rounded-xl border p-5 text-center" style={{ borderColor: 'var(--la-border)', backgroundColor: 'var(--la-canvas)' }}>
            <RotateCw className="mx-auto h-6 w-6" style={{ color: 'var(--la-utility)' }} />
            <div className="text-xs font-medium" style={{ color: 'var(--la-ink)' }}>
              {pdfTab === 'merge'
                ? (lang === 'id' ? 'Gabung banyak PDF, pecah rentang halaman, atau konversi gambar ke A4/F4 secara offline.' : 'Merge PDFs, split page ranges, or convert images to A4/F4 offline.')
                : (lang === 'id' ? 'Tambahkan Watermark diagonal/stempel, Nomor Halaman otomatis, serta rotasi & hapus halaman.' : 'Stamp diagonal watermarks, automatic page numbers, and rotate or remove pages.')}
            </div>
            <button
              type="button"
              onClick={() => onTriggerGate('Proses PDF Offline di LA Studio', 'Process Offline PDF in LA Studio')}
              className="inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold cursor-pointer"
              style={{ backgroundColor: 'var(--la-accent)', color: 'var(--la-accent-ink)' }}
            >
              <Upload className="h-3.5 w-3.5" />
              <span>{lang === 'id' ? 'Pilih Berkas PDF' : 'Choose PDF Files'}</span>
            </button>
          </div>
        )}
      </div>
    )
  }

  if (route === 'team-sync') {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-semibold" style={{ color: 'var(--la-ink)' }}>
            <FolderSync className="h-4 w-4" style={{ color: 'var(--la-accent)' }} />
            <span>{lang === 'id' ? 'Sinkronisasi Tim v2.0 & Audit Log' : 'Team Sync v2.0 & Audit Log'}</span>
          </div>
          <div className="flex gap-1.5">
            {([
              { id: 'package', label: '.lastudio-sync' },
              { id: 'lan', label: 'LAN / Folder' },
              { id: 'audit', label: 'Audit Log' }
            ] as const).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSyncTab(t.id)}
                className="font-mono-data rounded-md border px-2 py-1 text-[10px] cursor-pointer"
                style={{
                  borderColor: syncTab === t.id ? 'var(--la-accent)' : 'var(--la-border)',
                  backgroundColor: syncTab === t.id ? 'var(--la-accent-soft)' : 'var(--la-canvas)',
                  color: syncTab === t.id ? 'var(--la-accent)' : 'var(--la-ink-muted)'
                }}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {syncTab === 'package' && (
          <div className="space-y-3 rounded-xl border p-4 text-xs" style={{ borderColor: 'var(--la-border-gold)', backgroundColor: 'var(--la-canvas)' }}>
            <div className="font-semibold" style={{ color: 'var(--la-ink)' }}>
              {lang === 'id' ? 'Paket Sinkronisasi Tim (.lastudio-sync)' : 'Team Sync Package (.lastudio-sync)'}
            </div>
            <p style={{ color: 'var(--la-ink-secondary)' }}>
              {lang === 'id' ? 'Gabungkan katalog & daftar arsip antar petugas dengan deteksi duplikat otomatis dan 3 strategi resolusi konflik.' : 'Merge books & archives across staff with automatic duplicate detection and 3 conflict resolution strategies.'}
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onTriggerGate('Ekspor Paket .lastudio-sync', 'Export .lastudio-sync Package')}
                className="rounded-lg px-3 py-1.5 font-semibold cursor-pointer"
                style={{ backgroundColor: 'var(--la-accent)', color: 'var(--la-accent-ink)' }}
              >
                {lang === 'id' ? 'Ekspor Paket Sync' : 'Export Sync Package'}
              </button>
              <button
                type="button"
                onClick={() => onTriggerGate('Impor & Gabung Paket .lastudio-sync', 'Import & Merge .lastudio-sync Package')}
                className="rounded-lg border px-3 py-1.5 font-medium cursor-pointer"
                style={{ borderColor: 'var(--la-border)', color: 'var(--la-ink)' }}
              >
                {lang === 'id' ? 'Impor & Merge' : 'Import & Merge'}
              </button>
            </div>
          </div>
        )}

        {syncTab === 'lan' && (
          <div className="space-y-3 rounded-xl border p-4 text-xs" style={{ borderColor: 'var(--la-border)', backgroundColor: 'var(--la-canvas)' }}>
            <div className="flex items-center justify-between">
              <span className="font-mono-data" style={{ color: 'var(--la-ink)' }}>\\NAS-KANTOR\LA-Studio-Shared</span>
              <span className="inline-flex items-center gap-1 font-mono-data text-[10px]" style={{ color: 'var(--la-archives)' }}>
                <Lock className="h-3 w-3" /> la-studio-sync.lock OK
              </span>
            </div>
            <button
              type="button"
              onClick={() => onTriggerGate('Hubungkan Shared Folder / LAN Sync', 'Connect Shared Folder / LAN Sync')}
              className="rounded-lg px-3.5 py-2 font-semibold cursor-pointer"
              style={{ backgroundColor: 'var(--la-accent)', color: 'var(--la-accent-ink)' }}
            >
              {lang === 'id' ? 'Push / Pull LAN Sync' : 'Push / Pull LAN Sync'}
            </button>
          </div>
        )}

        {syncTab === 'audit' && (
          <div className="divide-y rounded-xl border font-mono-data text-[11px]" style={{ borderColor: 'var(--la-border)' }}>
            {[
              ['10:14', 'SYNC_PULL', 'LAN/NAS · +18 data baru'],
              ['09:52', 'EXPORT_SRIKANDI', '42 arsip diekspor ke CSV'],
              ['09:30', 'IMPORT_CSV', '110 buku berhasil diimpor']
            ].map(([time, act, note]) => (
              <div key={time + act} className="flex items-center justify-between gap-2 px-3.5 py-2.5" style={{ borderColor: 'var(--la-border)' }}>
                <span style={{ color: 'var(--la-accent)' }}>{time} · {act}</span>
                <span style={{ color: 'var(--la-ink-secondary)' }}>{note}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    )
  }

  if (route === 'modules') {
    return (
      <div className="space-y-4">
        <div>
          <h3 className="text-sm font-semibold" style={{ color: 'var(--la-ink)' }}>
            {lang === 'id' ? 'Kelola Modul Aktif' : 'Manage Active Modules'}
          </h3>
          <p className="text-[11px]" style={{ color: 'var(--la-ink-muted)' }}>
            {lang === 'id'
              ? 'Aktifkan atau nonaktifkan modul di bawah untuk melihat perubahan sidebar secara langsung.'
              : 'Enable or disable modules below to see the preview sidebar update immediately.'}
          </p>
        </div>

        <div className="space-y-2.5 text-xs">
          {([
            { key: 'library', title: lang === 'id' ? 'Modul Pustakawan' : 'Librarian Module', desc: 'Katalog ISBN/DDC, Label & Barcode, Stock Opname, Akreditasi' },
            { key: 'circulation', title: lang === 'id' ? 'Sub-Modul Sirkulasi & Kartu Anggota' : 'Circulation & Member Cards', desc: 'Peminjaman ringan, denda keterlambatan, Kartu CR80' },
            { key: 'archives', title: lang === 'id' ? 'Modul Arsiparis' : 'Archivist Module', desc: 'Daftar Arsip, Kalkulator JRA, ANRI/SRIKANDI, Label Boks QR, Depot Map' }
          ] as const).map((m) => {
            const on = enabledModules[m.key]
            return (
              <div key={m.key} className="flex items-center justify-between gap-3 rounded-xl border p-3.5" style={{ borderColor: 'var(--la-border)', backgroundColor: 'var(--la-canvas)' }}>
                <div>
                  <div className="font-semibold" style={{ color: 'var(--la-ink)' }}>{m.title}</div>
                  <div className="mt-0.5 text-[11px]" style={{ color: 'var(--la-ink-muted)' }}>{m.desc}</div>
                </div>
                <button
                  type="button"
                  onClick={() => onToggleModule(m.key)}
                  className="font-mono-data shrink-0 rounded-full border px-3 py-1 text-[11px] font-semibold cursor-pointer"
                  style={{
                    borderColor: on ? 'var(--la-accent)' : 'var(--la-border)',
                    backgroundColor: on ? 'var(--la-accent-soft)' : 'transparent',
                    color: on ? 'var(--la-accent)' : 'var(--la-ink-muted)'
                  }}
                >
                  {on ? (lang === 'id' ? 'Aktif' : 'Enabled') : (lang === 'id' ? 'Nonaktif' : 'Off')}
                </button>
              </div>
            )
          })}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 text-sm font-semibold" style={{ color: 'var(--la-ink)' }}>
        <Database className="h-4 w-4" style={{ color: 'var(--la-accent)' }} />
        <span>{lang === 'id' ? 'Pengaturan Database & Kamus Kustom' : 'Database Settings & Custom Dictionaries'}</span>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
        <div className="rounded-xl border p-4" style={{ borderColor: 'var(--la-border)', backgroundColor: 'var(--la-canvas)' }}>
          <div className="flex items-center gap-1.5 font-semibold" style={{ color: 'var(--la-ink)' }}>
            <ShieldCheck className="h-4 w-4" style={{ color: 'var(--la-archives)' }} />
            <span>{lang === 'id' ? 'Backup & Restore 1-Klik' : '1-Click Backup & Restore'}</span>
          </div>
          <p className="mt-1.5 text-[11px]" style={{ color: 'var(--la-ink-secondary)' }}>
            {lang === 'id' ? 'Ekspor berkas .sqlite secara aman atau pulihkan dengan salinan pengaman .bak otomatis.' : 'Export .sqlite safely or restore with an automatic .bak safety copy.'}
          </p>
          <button
            type="button"
            onClick={() => onTriggerGate('Backup & Restore Database SQLite', 'SQLite Database Backup & Restore')}
            className="mt-3 rounded-lg px-3 py-1.5 font-semibold cursor-pointer"
            style={{ backgroundColor: 'var(--la-accent)', color: 'var(--la-accent-ink)' }}
          >
            {lang === 'id' ? 'Backup Sekarang' : 'Backup Now'}
          </button>
        </div>

        <div className="rounded-xl border p-4" style={{ borderColor: 'var(--la-border)', backgroundColor: 'var(--la-canvas)' }}>
          <div className="flex items-center gap-1.5 font-semibold" style={{ color: 'var(--la-ink)' }}>
            <AlertTriangle className="h-4 w-4" style={{ color: 'var(--la-library)' }} />
            <span>{lang === 'id' ? 'Kamus DDC & JRA Kustom' : 'Custom DDC & JRA Dictionaries'}</span>
          </div>
          <p className="mt-1.5 text-[11px]" style={{ color: 'var(--la-ink-secondary)' }}>
            {lang === 'id' ? 'Impor CSV kamus klasifikasi DDC & jadwal retensi JRA instansi Anda untuk autocomplete.' : 'Import your institutional DDC & JRA CSV dictionaries for instant autocomplete.'}
          </p>
          <button
            type="button"
            onClick={() => onTriggerGate('Impor Kamus DDC & JRA Kustom', 'Import Custom DDC & JRA Dictionaries')}
            className="mt-3 rounded-lg border px-3 py-1.5 font-medium cursor-pointer"
            style={{ borderColor: 'var(--la-border)', color: 'var(--la-ink)' }}
          >
            {lang === 'id' ? 'Kelola Kamus' : 'Manage Dictionaries'}
          </button>
        </div>
      </div>
      <div className="flex items-center gap-1.5 font-mono-data text-[11px]" style={{ color: 'var(--la-ink-muted)' }}>
        <CheckCircle2 className="h-3.5 w-3.5" style={{ color: 'var(--la-archives)' }} />
        <span>SQLite WASM · Zero external server · Multi-Workspace ready</span>
      </div>
    </div>
  )
}

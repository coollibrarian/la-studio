'use client'

import { CheckCircle2, FileText, GitMerge, Lock, Printer, ShieldCheck } from 'lucide-react'
import type { Lang, ModuleKey } from '@/lib/i18n'
import { Tilt3D } from '@/components/tilt-3d'

interface ModuleVisualProps {
  moduleKey: ModuleKey
  lang: Lang
}

export function ModuleVisual({ moduleKey, lang }: ModuleVisualProps) {
  if (moduleKey === 'librarian') {
    return (
      <Tilt3D maxTilt={7} className="rounded-2xl">
      <div
        className="animate-stage-reveal rounded-2xl border p-6"
        style={{
          borderColor: 'var(--la-border-gold)',
          backgroundColor: 'var(--la-surface)',
          boxShadow: 'var(--la-shadow-card)',
          transformStyle: 'preserve-3d'
        }}
      >
        <div className="mb-4 flex items-center justify-between border-b pb-3" style={{ borderColor: 'var(--la-border)' }}>
          <span className="inline-flex items-center gap-2 text-xs font-semibold" style={{ color: 'var(--la-library)' }}>
            <Printer className="h-4 w-4" />
            {lang === 'id' ? 'Smart DDC & Preset Stiker' : 'Smart DDC & Sticker Presets'}
          </span>
          <span className="font-mono-data text-[11px]" style={{ color: 'var(--la-ink-muted)' }}>
            13.412 DDC (000–999)
          </span>
        </div>

        <div className="space-y-3">
          {[
            { code: '025.3', label: lang === 'id' ? 'Analisis & Pengolahan Bibliografi' : 'Bibliographic Analysis & Control', match: '96%' },
            { code: '025.431', label: lang === 'id' ? 'Klasifikasi Desimal Dewey (DDC)' : 'Dewey Decimal Classification', match: '92%' },
            { code: '027.7', label: lang === 'id' ? 'Perpustakaan Perguruan Tinggi' : 'College & University Libraries', match: '84%' }
          ].map((item, i) => (
            <div
              key={item.code}
              className="flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs"
              style={{
                borderColor: i === 0 ? 'var(--la-border-gold)' : 'var(--la-border)',
                backgroundColor: i === 0 ? 'var(--la-library-soft)' : 'var(--la-canvas)'
              }}
            >
              <div className="flex items-center gap-3">
                <span className="font-mono-data font-bold" style={{ color: 'var(--la-library)' }}>
                  {item.code}
                </span>
                <span style={{ color: 'var(--la-ink)' }}>{item.label}</span>
              </div>
              <span className="font-mono-data text-[11px]" style={{ color: 'var(--la-ink-muted)' }}>
                {item.match}
              </span>
            </div>
          ))}
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          {[
            'A4 Grid',
            'Tom & Jerry 103/121',
            'Thermal 50×30mm',
            lang === 'id' ? 'Label Peta QR' : 'Map QR Labels',
            'SLiMS CSV',
            'MARC21 034/255/650'
          ].map(
            (chip) => (
              <span
                key={chip}
                className="font-mono-data rounded-md border px-2.5 py-1 text-[11px]"
                style={{ borderColor: 'var(--la-border)', color: 'var(--la-ink-secondary)' }}
              >
                {chip}
              </span>
            )
          )}
        </div>
      </div>
      </Tilt3D>
    )
  }

  if (moduleKey === 'archivist') {
    return (
      <Tilt3D maxTilt={7} className="rounded-2xl">
      <div
        className="animate-stage-reveal rounded-2xl border p-6"
        style={{
          borderColor: 'var(--la-border)',
          backgroundColor: 'var(--la-surface)',
          boxShadow: 'var(--la-shadow-card)',
          transformStyle: 'preserve-3d'
        }}
      >
        <div className="mb-4 flex items-center justify-between border-b pb-3" style={{ borderColor: 'var(--la-border)' }}>
          <span className="text-xs font-semibold" style={{ color: 'var(--la-archives)' }}>
            {lang === 'id' ? 'Simulasi Kalkulator Retensi JRA' : 'JRA Retention Schedule Timeline'}
          </span>
          <span className="font-mono-data text-[11px]" style={{ color: 'var(--la-ink-muted)' }}>
            HK.01.02
          </span>
        </div>

        <div className="grid grid-cols-3 gap-3 text-center">
          {[
            { year: '2024', stage: lang === 'id' ? 'Tahun Arsip' : 'Created', note: lang === 'id' ? 'Aktif 2 th' : '2y Active' },
            { year: '2026', stage: lang === 'id' ? 'Pindah Inaktif' : 'Inactive', note: lang === 'id' ? 'Inaktif 3 th' : '3y Inactive' },
            { year: '2029', stage: lang === 'id' ? 'Usul Serah' : 'Transfer', note: lang === 'id' ? 'Permanen ANRI' : 'Permanent' }
          ].map((step, i) => (
            <div
              key={step.year}
              className="rounded-xl border p-3"
              style={{
                borderColor: i === 2 ? 'var(--la-archives)' : 'var(--la-border)',
                backgroundColor: i === 2 ? 'var(--la-archives-soft)' : 'var(--la-canvas)'
              }}
            >
              <div className="font-mono-data text-lg font-bold" style={{ color: i === 2 ? 'var(--la-archives)' : 'var(--la-ink)' }}>
                {step.year}
              </div>
              <div className="mt-1 text-xs font-medium" style={{ color: 'var(--la-ink)' }}>
                {step.stage}
              </div>
              <div className="mt-0.5 text-[11px]" style={{ color: 'var(--la-ink-muted)' }}>
                {step.note}
              </div>
            </div>
          ))}
        </div>

        <div
          className="mt-5 flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs"
          style={{ borderColor: 'var(--la-border)', backgroundColor: 'var(--la-canvas)' }}
        >
          <span style={{ color: 'var(--la-ink-secondary)' }}>
            {lang === 'id' ? 'Format Ekspor Siap Cetak' : 'Ready-to-Print Exports'}
          </span>
          <span className="font-mono-data font-medium" style={{ color: 'var(--la-archives)' }}>
            ANRI PDF · SRIKANDI CSV · Out-Card
          </span>
        </div>
      </div>
      </Tilt3D>
    )
  }

  if (moduleKey === 'utilities') {
    return (
      <Tilt3D maxTilt={7} className="rounded-2xl">
      <div
        className="animate-stage-reveal rounded-2xl border p-6"
        style={{
          borderColor: 'var(--la-border)',
          backgroundColor: 'var(--la-surface)',
          boxShadow: 'var(--la-shadow-card)',
          transformStyle: 'preserve-3d'
        }}
      >
        <div className="mb-4 flex items-center justify-between border-b pb-3" style={{ borderColor: 'var(--la-border)' }}>
          <span className="inline-flex items-center gap-2 text-xs font-semibold" style={{ color: 'var(--la-utility)' }}>
            <FileText className="h-4 w-4" />
            {lang === 'id' ? 'Alur Dokumen Offline Terpadu' : 'Unified Offline Document Pipeline'}
          </span>
          <span className="font-mono-data text-[11px]" style={{ color: 'var(--la-ink-muted)' }}>
            Zero Cloud Upload
          </span>
        </div>

        <div className="space-y-2.5 text-xs">
          {[
            {
              step: 'PDF Toolkit',
              desc: lang === 'id' ? 'Merge, Split, Gambar → PDF, Watermark, Nomor Halaman' : 'Merge, Split, Image → PDF, Watermark, Page Numbers'
            },
            {
              step: 'OCR Scan',
              desc: lang === 'id' ? 'Ekstrak teks ID/EN & deteksi Nomor Surat → Draft Arsip' : 'Extract ID/EN text & detect Letter No. → Archive Draft'
            },
            {
              step: 'Batch Renamer',
              desc: lang === 'id' ? 'Pola {YYYY}-{KodeKlasifikasi}-{SEQ3} + Preset + Undo' : 'Pattern {YYYY}-{KodeKlasifikasi}-{SEQ3} + Presets + Undo'
            }
          ].map((item) => (
            <div
              key={item.step}
              className="rounded-xl border p-3.5"
              style={{ borderColor: 'var(--la-border)', backgroundColor: 'var(--la-canvas)' }}
            >
              <div className="font-mono-data text-[11px] font-semibold" style={{ color: 'var(--la-utility)' }}>
                {item.step}
              </div>
              <div className="mt-1" style={{ color: 'var(--la-ink-secondary)' }}>
                {item.desc}
              </div>
            </div>
          ))}
        </div>
      </div>
      </Tilt3D>
    )
  }

  return (
    <Tilt3D maxTilt={7} className="rounded-2xl">
    <div
      className="animate-stage-reveal rounded-2xl border p-6"
      style={{
        borderColor: 'var(--la-border-gold)',
        backgroundColor: 'var(--la-surface)',
        boxShadow: 'var(--la-shadow-card)',
        transformStyle: 'preserve-3d'
      }}
    >
      <div className="mb-4 flex items-center justify-between border-b pb-3" style={{ borderColor: 'var(--la-border)' }}>
        <span className="inline-flex items-center gap-2 text-xs font-semibold" style={{ color: 'var(--la-accent)' }}>
          <GitMerge className="h-4 w-4" />
          {lang === 'id' ? 'Sinkronisasi Tim v2.0 & Audit Log' : 'Team Sync v2.0 & Audit Log'}
        </span>
        <span className="inline-flex items-center gap-1 font-mono-data text-[11px]" style={{ color: 'var(--la-archives)' }}>
          <Lock className="h-3 w-3" />
          lockfile-safe
        </span>
      </div>

      <div className="space-y-2.5 text-xs">
        <div
          className="flex items-center justify-between rounded-xl border px-3.5 py-3"
          style={{ borderColor: 'var(--la-border-gold)', backgroundColor: 'var(--la-accent-soft)' }}
        >
          <div>
            <div className="font-mono-data font-semibold" style={{ color: 'var(--la-ink)' }}>
              {lang === 'id' ? 'tim-kearsipan-2026.lastudio-sync' : 'archive-team-2026.lastudio-sync'}
            </div>
            <div className="mt-0.5 text-[11px]" style={{ color: 'var(--la-ink-secondary)' }}>
              {lang === 'id' ? '+128 baris baru · 4 konflik terdeteksi · 1 transaksi aman' : '+128 new rows · 4 conflicts detected · 1 atomic transaction'}
            </div>
          </div>
          <CheckCircle2 className="h-4 w-4 shrink-0" style={{ color: 'var(--la-accent)' }} />
        </div>

        <div
          className="rounded-xl border p-3.5"
          style={{ borderColor: 'var(--la-border)', backgroundColor: 'var(--la-canvas)' }}
        >
          <div className="mb-2 flex items-center gap-1.5 font-medium" style={{ color: 'var(--la-ink)' }}>
            <ShieldCheck className="h-3.5 w-3.5" style={{ color: 'var(--la-archives)' }} />
            <span>{lang === 'id' ? 'Contoh Log Aktivitas (Audit CSV)' : 'Recent Audit Trail (CSV)'}</span>
          </div>
          <div className="space-y-1.5 font-mono-data text-[11px]" style={{ color: 'var(--la-ink-muted)' }}>
            <div className="flex justify-between">
              <span>10:14 · SYNC_PULL</span>
              <span style={{ color: 'var(--la-archives)' }}>OK (LAN/NAS)</span>
            </div>
            <div className="flex justify-between">
              <span>09:52 · EXPORT_SRIKANDI</span>
              <span style={{ color: 'var(--la-ink-secondary)' }}>
                {lang === 'id' ? '42 arsip' : '42 records'}
              </span>
            </div>
            <div className="flex justify-between">
              <span>09:30 · IMPORT_CSV</span>
              <span style={{ color: 'var(--la-ink-secondary)' }}>
                {lang === 'id' ? '110 buku' : '110 books'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
    </Tilt3D>
  )
}

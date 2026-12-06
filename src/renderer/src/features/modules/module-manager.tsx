import { CheckCircle2 } from 'lucide-react'
import type { ModuleId } from '../../../../shared/types'
import {
  IconArchiveFolder,
  IconBatchRename,
  IconCatalogBook
} from '../../components/ui/studio-icons'
import { useAppStore } from '../../stores/use-app-store'
import { cn } from '../../utils/cn'
import { TiltSurface } from '../../components/ui/tilt-surface'

interface ModuleDescriptor {
  id: ModuleId
  name: string
  subtitle: string
  description: string
  tools: string[]
}

const MODULES: ModuleDescriptor[] = [
  {
    id: 'library',
    name: 'Modul Pustakawan',
    subtitle: 'Sekolah, Universitas, Instansi & Umum',
    description:
      'Kumpulan alat bantu untuk mempercepat pengolahan koleksi buku perpustakaan dan menyiapkan data impor ke SLiMS.',
    tools: [
      'Katalog Cepat (ISBN Lookup, Manual & Metadata Kustom)',
      'Ekspor CSV format SLiMS 9 & Excel',
      'Panduan 100 Divisi DDC & Cetak Label Punggung + Barcode'
    ]
  },
  {
    id: 'archives',
    name: 'Modul Arsiparis',
    subtitle: 'Instansi, Kampus, Kantor & Organisasi',
    description:
      'Kumpulan alat bantu untuk pemberkasan dokumen, pemantauan Jadwal Retensi Arsip (JRA), dan pelabelan fisik.',
    tools: [
      'Pemberkasan & Daftar Arsip Terstruktur',
      'Kalkulator Retensi Otomatis (Aktif / Inaktif / Usul Musnah)',
      'Cetak Label Boks & Map Arsip (PDF) + Ekspor Excel/PDF'
    ]
  }
]

export function ModuleManager(): React.JSX.Element {
  const { settings, toggleModule } = useAppStore()

  return (
    <div className="space-y-5">
      <div className="grid gap-4 md:grid-cols-2">
        {MODULES.map((mod) => {
          const enabled = settings.enabledModules.includes(mod.id)
          const isLibrary = mod.id === 'library'
          return (
            <TiltSurface key={mod.id} maxTiltDeg={3.5} className="rounded-xl">
              <div
                className={cn(
                  'la-panel flex h-full flex-col justify-between rounded-xl p-5 transition-opacity',
                  !enabled && 'opacity-80'
                )}
              >
              <div>
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div
                      className={cn(
                        'flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--la-border)] bg-[var(--la-surface-subtle)]',
                        isLibrary ? 'text-[var(--la-library)]' : 'text-[var(--la-archives)]'
                      )}
                    >
                      {isLibrary ? (
                        <IconCatalogBook className="h-5 w-5" />
                      ) : (
                        <IconArchiveFolder className="h-5 w-5" />
                      )}
                    </div>
                    <div>
                      <h2 className="text-[15px] font-semibold tracking-[-0.01em] text-[var(--la-ink)]">
                        {mod.name}
                      </h2>
                      <p className="text-xs text-[var(--la-ink-muted)]">{mod.subtitle}</p>
                    </div>
                  </div>

                  <span
                    className={cn(
                      'rounded-md px-2 py-0.5 text-xs font-medium',
                      enabled
                        ? 'bg-[var(--la-archives-soft)] text-[var(--la-archives)]'
                        : 'bg-[var(--la-surface-subtle)] text-[var(--la-ink-muted)]'
                    )}
                  >
                    {enabled ? 'Aktif' : 'Nonaktif'}
                  </span>
                </div>

                <p className="mt-3 text-xs leading-relaxed text-[var(--la-ink-secondary)]">
                  {mod.description}
                </p>

                <ul className="mt-4 space-y-1.5 border-t border-[var(--la-border)] pt-3 text-xs text-[var(--la-ink-secondary)]">
                  {mod.tools.map((tool) => (
                    <li key={tool} className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--la-archives)]" />
                      <span>{tool}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-[var(--la-border)] pt-4">
                <span className="text-[11px] text-[var(--la-ink-muted)]">
                  Tersedia offline (paket lokal)
                </span>
                <button
                  type="button"
                  onClick={() => void toggleModule(mod.id)}
                  className={cn(
                    'la-btn-3d rounded-lg px-3.5 py-1.5 text-xs font-semibold',
                    enabled
                      ? 'border border-[var(--la-border)] bg-[var(--la-surface-subtle)] text-[var(--la-ink-secondary)] hover:border-[var(--la-border-strong)] hover:text-[var(--la-ink)]'
                      : 'bg-[var(--la-ink)] text-[var(--la-surface)]'
                  )}
                >
                  {enabled ? 'Nonaktifkan Modul' : 'Aktifkan Modul'}
                </button>
              </div>
              </div>
            </TiltSurface>
          )
        })}
      </div>

      {/* Core utility row */}
      <div className="la-panel flex items-center justify-between rounded-xl px-5 py-4">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--la-border)] bg-[var(--la-surface-subtle)] text-[var(--la-utility)]">
            <IconBatchRename className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-[var(--la-ink)]">
              Utilitas Inti: Batch File Renamer
            </h3>
            <p className="text-xs text-[var(--la-ink-muted)]">
              Selalu aktif sebagai alat bantu bersama untuk merapikan file scan dan e-book.
            </p>
          </div>
        </div>
        <span className="rounded-md border border-[var(--la-border)] bg-[var(--la-surface-subtle)] px-2.5 py-0.5 text-xs font-medium text-[var(--la-ink-secondary)]">
          Bawaan
        </span>
      </div>
    </div>
  )
}

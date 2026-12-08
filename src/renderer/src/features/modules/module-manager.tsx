import { useState } from 'react'
import { AlertCircle, BookUser, CheckCircle2, CloudDownload, Loader2, Trash2 } from 'lucide-react'
import type { ModuleId } from '../../../../shared/types'
import {
  IconArchiveFolder,
  IconBatchRename,
  IconCatalogBook
} from '../../components/ui/studio-icons'
import { TiltSurface } from '../../components/ui/tilt-surface'
import { useAppStore } from '../../stores/use-app-store'
import { cn } from '../../utils/cn'
import { useI18n, useLang } from '../../utils/i18n'

interface ModuleDescriptor {
  id: ModuleId
  name: string
  subtitle: string
  description: string
  tools: string[]
}

export function ModuleManager(): React.JSX.Element {
  const { settings, downloadModule, uninstallModule, toggleModule, toggleCirculation } =
    useAppStore()
  const t = useI18n()
  const { tr } = useLang()
  const [busyModule, setBusyModule] = useState<ModuleId | null>(null)
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const modules: ModuleDescriptor[] = [
    {
      id: 'library',
      name: tr('Modul Pustakawan', 'Librarian Module'),
      subtitle: tr('Sekolah, Universitas, Instansi & Umum', 'Schools, Universities, Agencies & Public'),
      description: tr(
        'Kumpulan alat bantu untuk mempercepat pengolahan koleksi buku perpustakaan dan menyiapkan data impor ke SLiMS / INLISLite.',
        'Toolkit to accelerate book cataloging, barcode label printing, stock opname, and SLiMS / INLISLite / MARC21 exports.'
      ),
      tools: [
        tr(
          'Katalog Cepat (ISBN Lookup, Batch Scanner & Metadata Kustom)',
          'Quick Catalog (ISBN Lookup, Batch Scanner & Custom Metadata)'
        ),
        tr(
          'Ekspor CSV format SLiMS 9, INLISLite, MARC21 & Excel',
          'Export to SLiMS 9, INLISLite, MARC21 (.mrk) & Excel CSV'
        ),
        tr(
          'Panduan DDC, Cetak Label Punggung + Barcode & Stock Opname',
          'DDC Directory, Spine + Barcode Labels & Stock Opname'
        )
      ]
    },
    {
      id: 'archives',
      name: tr('Modul Arsiparis', 'Archivist Module'),
      subtitle: tr('Instansi, Kampus, Kantor & Organisasi', 'Agencies, Campuses, Offices & Organizations'),
      description: tr(
        'Kumpulan alat bantu untuk pemberkasan dokumen, pemantauan Jadwal Retensi Arsip (JRA), dan pelabelan fisik.',
        'Toolkit for records filing, automated Records Retention Schedule (JRA) tracking, disposal reports, and box labeling.'
      ),
      tools: [
        tr('Pemberkasan, Daftar Arsip & Lampiran Digital', 'Structured Archive Register & Digital Attachments'),
        tr(
          'Kalkulator Retensi Otomatis & Daftar Usul Musnah/Serah (ANRI)',
          'Automated Retention Tracker & Disposal / Transfer Lists (ANRI)'
        ),
        tr(
          'Cetak Label Boks & Map Arsip + QR Code Offline (PDF)',
          'Box & Folder Label Printer with Offline QR Code (PDF)'
        )
      ]
    }
  ]

  const handleDownload = async (moduleId: ModuleId): Promise<void> => {
    setBusyModule(moduleId)
    setNotice(null)
    const result = await downloadModule(moduleId)
    setBusyModule(null)
    setNotice({ type: result.success ? 'success' : 'error', text: result.message })
  }

  const handleUninstall = async (mod: ModuleDescriptor): Promise<void> => {
    const confirmed = window.confirm(
      tr(
        `Hapus ${mod.name} dari perangkat? Data katalog/arsip yang sudah kamu simpan tetap aman dan kamu bisa mengunduh ulang modul ini kapan saja.`,
        `Remove ${mod.name} from this device? Your saved catalog/archive data remains safe and you can reinstall this module anytime.`
      )
    )
    if (!confirmed) return

    setBusyModule(mod.id)
    setNotice(null)
    const result = await uninstallModule(mod.id)
    setBusyModule(null)
    setNotice({ type: result.success ? 'success' : 'error', text: result.message })
  }

  return (
    <div className="space-y-5">
      {notice && (
        <div
          className={cn(
            'flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-medium',
            notice.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-300'
              : 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-300'
          )}
        >
          {notice.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0" />
          )}
          <span>{notice.text}</span>
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {modules.map((mod) => {
          const installed = settings.installedModules.includes(mod.id)
          const enabled = installed && settings.enabledModules.includes(mod.id)
          const isLibrary = mod.id === 'library'
          const isBusy = busyModule === mod.id

          return (
            <TiltSurface key={mod.id} maxTiltDeg={3.5} className="rounded-xl">
              <div
                className={cn(
                  'la-panel flex h-full flex-col justify-between rounded-xl p-5 transition-opacity',
                  !enabled && 'opacity-85'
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
                        'shrink-0 rounded-md px-2 py-0.5 text-xs font-medium',
                        enabled
                          ? 'bg-[var(--la-archives-soft)] text-[var(--la-archives)]'
                          : installed
                            ? 'bg-[var(--la-surface-subtle)] text-[var(--la-ink-secondary)]'
                            : 'border border-dashed border-[var(--la-border-strong)] text-[var(--la-ink-muted)]'
                      )}
                    >
                      {enabled
                        ? tr('Terpasang · Aktif', 'Installed · Active')
                        : installed
                          ? tr('Terpasang · Nonaktif', 'Installed · Inactive')
                          : tr('Belum Diunduh', 'Not Installed')}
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

                <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--la-border)] pt-4">
                  <span className="text-[11px] text-[var(--la-ink-muted)]">
                    {installed
                      ? t.modules.offlineNote
                      : tr('Unduh manual secara online', 'Download manually online')}
                  </span>

                  {!installed ? (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleDownload(mod.id)}
                      className="la-btn-3d inline-flex items-center gap-1.5 rounded-lg bg-[var(--la-ink)] px-3.5 py-1.5 text-xs font-semibold text-[var(--la-surface)] disabled:opacity-60"
                    >
                      {isBusy ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <CloudDownload className="h-3.5 w-3.5" />
                      )}
                      {isBusy
                        ? tr('Mengunduh...', 'Downloading...')
                        : tr('Unduh Modul (Online)', 'Download Module (Online)')}
                    </button>
                  ) : (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleUninstall(mod)}
                        title={tr('Hapus paket modul dari perangkat', 'Remove module package from device')}
                        className="la-press-3d inline-flex items-center gap-1 rounded-lg border border-[var(--la-border)] bg-[var(--la-surface-subtle)] px-2.5 py-1.5 text-xs font-medium text-[var(--la-ink-muted)] hover:border-rose-300 hover:text-rose-600 disabled:opacity-60"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        {tr('Hapus', 'Remove')}
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void toggleModule(mod.id)}
                        className={cn(
                          'la-btn-3d rounded-lg px-3.5 py-1.5 text-xs font-semibold disabled:opacity-60',
                          enabled
                            ? 'border border-[var(--la-border)] bg-[var(--la-surface-subtle)] text-[var(--la-ink-secondary)] hover:border-[var(--la-border-strong)] hover:text-[var(--la-ink)]'
                            : 'bg-[var(--la-ink)] text-[var(--la-surface)]'
                        )}
                      >
                        {enabled ? t.modules.deactivate : t.modules.activate}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </TiltSurface>
          )
        })}
      </div>

      {/* Optional Sub-Module: Light Circulation & Member Cards */}
      {settings.enabledModules.includes('library') && (
        <div className="la-panel flex flex-wrap items-center justify-between gap-4 rounded-xl px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--la-border)] bg-[var(--la-library-soft)] text-[var(--la-library)]">
              <BookUser className="h-4 w-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold text-[var(--la-ink)]">
                  {tr(
                    'Sub-Modul Opsional: Sirkulasi Ringan & Kartu Anggota',
                    'Optional Sub-Module: Light Circulation & Member Cards'
                  )}
                </h3>
                <span
                  className={cn(
                    'rounded px-1.5 py-0.5 text-[10px] font-semibold',
                    settings.circulationEnabled
                      ? 'bg-[var(--la-archives-soft)] text-[var(--la-archives)]'
                      : 'bg-[var(--la-surface-subtle)] text-[var(--la-ink-muted)]'
                  )}
                >
                  {settings.circulationEnabled ? t.modules.active : t.modules.inactive}
                </span>
              </div>
              <p className="text-xs text-[var(--la-ink-muted)]">
                {tr(
                  'Aktifkan untuk sekolah/komunitas yang belum memakai SLiMS/INLISLite: peminjaman, pengembalian, denda otomatis & cetak kartu anggota.',
                  'Enable for schools/communities not using SLiMS/INLISLite: book loans, returns, auto-fines & printable member ID cards.'
                )}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void toggleCirculation()}
            className={cn(
              'la-btn-3d rounded-lg px-3.5 py-1.5 text-xs font-semibold',
              settings.circulationEnabled
                ? 'border border-[var(--la-border)] bg-[var(--la-surface-subtle)] text-[var(--la-ink-secondary)] hover:border-[var(--la-border-strong)] hover:text-[var(--la-ink)]'
                : 'bg-[var(--la-ink)] text-[var(--la-surface)]'
            )}
          >
            {settings.circulationEnabled ? t.modules.deactivate : t.modules.activate}
          </button>
        </div>
      )}

      {/* Core utility row */}
      <div className="la-panel flex items-center justify-between rounded-xl px-5 py-4">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--la-border)] bg-[var(--la-surface-subtle)] text-[var(--la-utility)]">
            <IconBatchRename className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-[var(--la-ink)]">
              {t.modules.coreTitle} & {t.nav.pdfToolkit}
            </h3>
            <p className="text-xs text-[var(--la-ink-muted)]">{t.modules.coreDesc}</p>
          </div>
        </div>
        <span className="rounded-md border border-[var(--la-border)] bg-[var(--la-surface-subtle)] px-2.5 py-0.5 text-xs font-medium text-[var(--la-ink-secondary)]">
          {t.modules.builtIn}
        </span>
      </div>
    </div>
  )
}

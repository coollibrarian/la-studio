import type { ArchiveFinalAction } from '../../../shared/types'

export type JraStatusKind = 'aktif' | 'inaktif' | 'tindak-lanjut'

export interface JraCalculation {
  status: JraStatusKind
  badgeLabel: string
  detailText: string
  activeUntilYear: number
  inactiveUntilYear: number
}

export interface OfficeJraPreset {
  code: string
  name: string
  retentionActive: number
  retentionInactive: number
  finalAction: ArchiveFinalAction
  examples: string
}

export const OFFICE_JRA_PRESETS: OfficeJraPreset[] = [
  {
    code: 'KU',
    name: 'KU — Keuangan (SPJ, Kwitansi, Laporan Kas)',
    retentionActive: 2,
    retentionInactive: 8,
    finalAction: 'Musnah',
    examples: 'Bukti kas, SPJ kegiatan, tagihan, pajak (umumnya 10 thn total)'
  },
  {
    code: 'KP',
    name: 'KP — Kepegawaian (SK, Cuti, Absensi)',
    retentionActive: 2,
    retentionInactive: 3,
    finalAction: 'Dinilai Kembali',
    examples: 'Berkas cuti, surat tugas, daftar hadir, penilaian kinerja'
  },
  {
    code: 'HK',
    name: 'HK — Hukum & Kebijakan (SK Pimpinan, MoU)',
    retentionActive: 2,
    retentionInactive: 5,
    finalAction: 'Permanen',
    examples: 'Surat Keputusan penting, perjanjian kerja sama (MoU), SOP resmi'
  },
  {
    code: 'TU',
    name: 'TU — Tata Usaha & Surat Menyurat Rutin',
    retentionActive: 1,
    retentionInactive: 2,
    finalAction: 'Musnah',
    examples: 'Surat undangan, pengumuman, surat pengantar, notulen rutin'
  },
  {
    code: 'PL',
    name: 'PL — Perlengkapan, Inventaris & Aset',
    retentionActive: 2,
    retentionInactive: 5,
    finalAction: 'Dinilai Kembali',
    examples: 'Berita acara serah terima barang, daftar inventaris, pemeliharaan'
  },
  {
    code: 'PR',
    name: 'PR — Perencanaan & Program Kerja',
    retentionActive: 2,
    retentionInactive: 3,
    finalAction: 'Permanen',
    examples: 'Rencana kerja tahunan, laporan tahunan, evaluasi program'
  },
  {
    code: 'OT',
    name: 'OT — Organisasi & Tata Laksana',
    retentionActive: 2,
    retentionInactive: 3,
    finalAction: 'Permanen',
    examples: 'Struktur organisasi, uraian tugas, pedoman kerja'
  },
  {
    code: 'UM',
    name: 'UM — Umum & Kerumahtanggaan',
    retentionActive: 1,
    retentionInactive: 2,
    finalAction: 'Musnah',
    examples: 'Peminjaman ruang, konsumsi rapat, surat izin kegiatan umum'
  }
]

export function calculateJra(
  year: number,
  retentionActive: number,
  retentionInactive: number,
  finalAction: ArchiveFinalAction,
  referenceYear = new Date().getFullYear()
): JraCalculation {
  const safeYear = Number.isFinite(year) ? Math.floor(year) : referenceYear
  const safeActive = Math.max(0, Math.floor(retentionActive || 0))
  const safeInactive = Math.max(0, Math.floor(retentionInactive || 0))

  const activeUntilYear = safeYear + safeActive
  const inactiveUntilYear = activeUntilYear + safeInactive

  if (referenceYear <= activeUntilYear) {
    return {
      status: 'aktif',
      badgeLabel: 'Aktif',
      detailText: `Masa aktif s.d. ${activeUntilYear}, inaktif s.d. ${inactiveUntilYear}`,
      activeUntilYear,
      inactiveUntilYear
    }
  }

  if (referenceYear <= inactiveUntilYear) {
    return {
      status: 'inaktif',
      badgeLabel: 'Inaktif',
      detailText: `Masa inaktif s.d. ${inactiveUntilYear} (${finalAction})`,
      activeUntilYear,
      inactiveUntilYear
    }
  }

  const actionLabel =
    finalAction === 'Permanen'
      ? 'Permanen (Usul Serah)'
      : finalAction === 'Dinilai Kembali'
        ? 'Perlu Dinilai Kembali'
        : 'Siap Usul Musnah'

  return {
    status: 'tindak-lanjut',
    badgeLabel: actionLabel,
    detailText: `Melewati masa retensi (${inactiveUntilYear})`,
    activeUntilYear,
    inactiveUntilYear
  }
}

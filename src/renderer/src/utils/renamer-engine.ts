import type { RenamerFileEntry } from '../../../shared/types'

export type CaseTransform = 'keep' | 'lower' | 'upper' | 'title'
export type SpaceTransform = 'keep' | 'underscore' | 'hyphen' | 'remove'

export interface RenamerConfig {
  pattern: string
  customCode: string
  startNumber: number
  padDigits: number
  findText: string
  replaceText: string
  caseTransform: CaseTransform
  spaceTransform: SpaceTransform
  preserveExtension: boolean
}

export interface PreviewRow {
  entry: RenamerFileEntry
  newName: string
  newFullPath: string
  status: 'ready' | 'unchanged' | 'conflict' | 'invalid'
  reason: string
}

export interface PatternPreset {
  label: string
  pattern: string
  exampleCode: string
  description: string
}

export const RENAMER_PRESETS: PatternPreset[] = [
  {
    label: 'Arsip Instansi / Umum',
    pattern: '{year}_{code}_{num}_{name}',
    exampleCode: 'KU',
    description: 'Contoh: 2026_KU_001_LaporanKas.pdf'
  },
  {
    label: 'Scan Surat Urut',
    pattern: 'SCAN_{year}_{code}_{num}',
    exampleCode: 'TU',
    description: 'Contoh: SCAN_2026_TU_001.pdf'
  },
  {
    label: 'E-Book Perpustakaan',
    pattern: '{code}_{name}',
    exampleCode: '813',
    description: 'Contoh: 813_Laskar_Pelangi.pdf'
  },
  {
    label: 'Tanggal + Nomor Urut',
    pattern: '{date}_{num}_{name}',
    exampleCode: '',
    description: 'Contoh: 2026-12-05_001_Dokumen.pdf'
  },
  {
    label: 'Rapikan Nama Asli',
    pattern: '{name}',
    exampleCode: '',
    description: 'Hanya gunakan Cari/Ganti, spasi, dan kapitalisasi'
  }
]

export const PATTERN_TOKENS: Array<{ token: string; label: string }> = [
  { token: '{name}', label: 'Nama Asli' },
  { token: '{code}', label: 'Kode Klasifikasi' },
  { token: '{YYYY}', label: 'Tahun (4 digit)' },
  { token: '{MM}', label: 'Bulan (01-12)' },
  { token: '{DD}', label: 'Hari (01-31)' },
  { token: '{SEQ3}', label: 'Urut 3 digit' },
  { token: '{SEQ4}', label: 'Urut 4 digit' },
  { token: '{date}', label: 'YYYY-MM-DD' }
]

const INVALID_CHARS = /[<>:"/\\|?*]/

function toTitleCase(input: string): string {
  return input.replace(/\w\S*/g, (word) => {
    const first = word.charAt(0).toUpperCase()
    const rest = word.slice(1).toLowerCase()
    return `${first}${rest}`
  })
}

function applyTransforms(rawBase: string, config: RenamerConfig): string {
  let result = rawBase

  if (config.findText) {
    result = result.split(config.findText).join(config.replaceText)
  }

  if (config.caseTransform === 'lower') {
    result = result.toLowerCase()
  } else if (config.caseTransform === 'upper') {
    result = result.toUpperCase()
  } else if (config.caseTransform === 'title') {
    result = toTitleCase(result)
  }

  if (config.spaceTransform === 'underscore') {
    result = result.replace(/\s+/g, '_')
  } else if (config.spaceTransform === 'hyphen') {
    result = result.replace(/\s+/g, '-')
  } else if (config.spaceTransform === 'remove') {
    result = result.replace(/\s+/g, '')
  }

  // Collapse repeated separators cleanly if a token like {code} was left empty
  result = result.replace(/_{2,}/g, '_').replace(/^[_-]+|[_-]+$/g, '')

  return result
}

export function buildRenamePreview(
  files: RenamerFileEntry[],
  selectedPaths: Set<string>,
  config: RenamerConfig
): PreviewRow[] {
  const now = new Date()
  const yearStr = String(now.getFullYear())
  const monthStr = String(now.getMonth() + 1).padStart(2, '0')
  const dayStr = String(now.getDate()).padStart(2, '0')
  const dateStr = `${yearStr}-${monthStr}-${dayStr}`
  const padWidth = Math.max(1, Math.min(6, Math.floor(config.padDigits || 3)))
  const startNum = Math.max(0, Math.floor(config.startNumber || 1))

  let activeIndex = 0

  const draftRows: PreviewRow[] = files.map((entry) => {
    if (!selectedPaths.has(entry.fullPath)) {
      return {
        entry,
        newName: entry.originalName,
        newFullPath: entry.fullPath,
        status: 'unchanged',
        reason: 'Tidak dicentang'
      }
    }

    const currentNumber = startNum + activeIndex
    const seqNumber = String(currentNumber).padStart(padWidth, '0')
    const seq3 = String(currentNumber).padStart(3, '0')
    const seq4 = String(currentNumber).padStart(4, '0')
    activeIndex += 1

    const rawPattern = config.pattern.trim() || '{name}'
    const filled = rawPattern
      .replace(/\{name\}/gi, entry.baseName)
      .replace(/\{num\}|\{NoUrut\}/gi, seqNumber)
      .replace(/\{SEQ3\}/gi, seq3)
      .replace(/\{SEQ4\}/gi, seq4)
      .replace(/\{YYYY\}|\{year\}|\{Tahun\}/gi, yearStr)
      .replace(/\{MM\}/gi, monthStr)
      .replace(/\{DD\}/gi, dayStr)
      .replace(/\{date\}/gi, dateStr)
      .replace(/\{code\}|\{KodeKlasifikasi\}/gi, config.customCode.trim())

    const transformedBase = applyTransforms(filled, config)
    const ext = config.preserveExtension ? entry.extension : ''
    const newName = `${transformedBase}${ext}`
    const separator = entry.directory.includes('\\') ? '\\' : '/'
    const newFullPath = `${entry.directory}${separator}${newName}`

    if (!transformedBase.trim() || INVALID_CHARS.test(newName)) {
      return {
        entry,
        newName,
        newFullPath,
        status: 'invalid',
        reason: 'Nama kosong atau mengandung karakter terlarang (\\ / : * ? " < > |)'
      }
    }

    if (newName === entry.originalName) {
      return {
        entry,
        newName,
        newFullPath,
        status: 'unchanged',
        reason: 'Sama dengan nama asli'
      }
    }

    return {
      entry,
      newName,
      newFullPath,
      status: 'ready',
      reason: 'Siap diubah'
    }
  })

  // Detect duplicate target paths within the same folder
  const targetCounts = new Map<string, number>()
  for (const row of draftRows) {
    const key = row.newFullPath.toLowerCase()
    targetCounts.set(key, (targetCounts.get(key) ?? 0) + 1)
  }

  return draftRows.map((row) => {
    if (row.status === 'ready') {
      const count = targetCounts.get(row.newFullPath.toLowerCase()) ?? 0
      if (count > 1) {
        return {
          ...row,
          status: 'conflict',
          reason: 'Bentrok: nama file tujuan duplikat (tambahkan token {num})'
        }
      }
    }
    return row
  })
}

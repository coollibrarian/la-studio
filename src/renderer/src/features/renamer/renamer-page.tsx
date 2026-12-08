import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle,
  ArrowRight,
  BookmarkPlus,
  CheckCircle2,
  FilePlus2,
  FolderOpen,
  Play,
  RotateCcw,
  Trash2,
  X
} from 'lucide-react'
import type { RenamePair, RenamePresetRecord, RenamerFileEntry } from '../../../../shared/types'
import { IconBatchRename } from '../../components/ui/studio-icons'
import { useAppStore } from '../../stores/use-app-store'
import { cn } from '../../utils/cn'
import {
  buildRenamePreview,
  PATTERN_TOKENS,
  RENAMER_PRESETS,
  type CaseTransform,
  type RenamerConfig,
  type SpaceTransform
} from '../../utils/renamer-engine'

export function RenamerPage(): React.JSX.Element {
  const consumePendingRenamerFiles = useAppStore((s) => s.consumePendingRenamerFiles)
  const [files, setFiles] = useState<RenamerFileEntry[]>([])
  const [selectedPaths, setSelectedPaths] = useState<Set<string>>(new Set())
  const [savedPatterns, setSavedPatterns] = useState<RenamePresetRecord[]>([])
  const [newPatternName, setNewPatternName] = useState('')
  const [showSavePattern, setShowSavePattern] = useState(false)

  const loadPresets = useCallback(async () => {
    const res = await window.laStudio.renamer.listPresets()
    if (res.success && res.data) {
      setSavedPatterns(res.data)
    }
  }, [])

  useEffect(() => {
    void loadPresets()
  }, [loadPresets])

  useEffect(() => {
    const incoming = consumePendingRenamerFiles()
    if (incoming.length > 0) {
      setFiles(incoming)
      setSelectedPaths(new Set(incoming.map((f) => f.fullPath)))
      setNotice({
        type: 'success',
        text: `${incoming.length} file dari PDF Toolkit siap diubah namanya.`
      })
    }
  }, [consumePendingRenamerFiles])

  const [config, setConfig] = useState<RenamerConfig>({
    pattern: '{year}_{code}_{num}_{name}',
    customCode: 'ARS',
    startNumber: 1,
    padDigits: 3,
    findText: '',
    replaceText: '',
    caseTransform: 'keep',
    spaceTransform: 'underscore',
    preserveExtension: true
  })

  const [lastUndoPairs, setLastUndoPairs] = useState<RenamePair[]>([])
  const [executing, setExecuting] = useState(false)
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const showNotice = useCallback((type: 'success' | 'error', text: string) => {
    setNotice({ type, text })
    window.setTimeout(() => setNotice(null), 5000)
  }, [])

  const mergePickedFiles = (incoming: RenamerFileEntry[]): void => {
    setFiles((prev) => {
      const existingMap = new Map(prev.map((item) => [item.fullPath.toLowerCase(), item]))
      for (const item of incoming) {
        existingMap.set(item.fullPath.toLowerCase(), item)
      }
      const merged = Array.from(existingMap.values()).sort((a, b) =>
        a.originalName.localeCompare(b.originalName, 'id', { numeric: true })
      )
      setSelectedPaths(new Set(merged.map((m) => m.fullPath)))
      return merged
    })
  }

  const handlePickFiles = async (): Promise<void> => {
    const res = await window.laStudio.renamer.pickFiles()
    if (res.success && res.data) {
      mergePickedFiles(res.data)
      showNotice('success', res.message)
    } else if (res.message !== 'Pemilihan file dibatalkan.') {
      showNotice('error', res.message)
    }
  }

  const handlePickFolder = async (): Promise<void> => {
    const res = await window.laStudio.renamer.pickFolder()
    if (res.success && res.data) {
      setFiles(res.data)
      setSelectedPaths(new Set(res.data.map((item) => item.fullPath)))
      setLastUndoPairs([])
      showNotice('success', res.message)
    } else if (res.message !== 'Pemilihan folder dibatalkan.') {
      showNotice('error', res.message)
    }
  }

  const handleInsertToken = (token: string): void => {
    setConfig((prev) => {
      const trimmed = prev.pattern
      const needsSep = trimmed.length > 0 && !/[_\-\s]$/.test(trimmed)
      return {
        ...prev,
        pattern: needsSep ? `${trimmed}_${token}` : `${trimmed}${token}`
      }
    })
  }

  const handleSaveCustomPattern = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    const label = newPatternName.trim()
    const pattern = config.pattern.trim()
    if (!label || !pattern) return

    const res = await window.laStudio.renamer.upsertPreset(label, pattern, config.customCode)
    if (res.success) {
      setNewPatternName('')
      setShowSavePattern(false)
      await loadPresets()
      showNotice('success', res.message)
    } else {
      showNotice('error', res.message)
    }
  }

  const handleDeleteSavedPattern = async (id: number): Promise<void> => {
    const res = await window.laStudio.renamer.deletePreset(id)
    if (res.success) {
      await loadPresets()
    } else {
      showNotice('error', res.message)
    }
  }

  const previewRows = useMemo(
    () => buildRenamePreview(files, selectedPaths, config),
    [files, selectedPaths, config]
  )

  const summary = useMemo(() => {
    let ready = 0
    let conflicts = 0
    let invalid = 0
    for (const row of previewRows) {
      if (row.status === 'ready') ready += 1
      else if (row.status === 'conflict') conflicts += 1
      else if (row.status === 'invalid') invalid += 1
    }
    return { ready, conflicts, invalid }
  }, [previewRows])

  const handleExecuteRename = async (): Promise<void> => {
    if (summary.conflicts > 0 || summary.invalid > 0) {
      showNotice('error', 'Perbaiki dulu nama file yang bentrok atau tidak valid sebelum rename.')
      return
    }

    const pairs: RenamePair[] = previewRows
      .filter((r) => r.status === 'ready')
      .map((r) => ({ oldPath: r.entry.fullPath, newPath: r.newFullPath }))

    if (pairs.length === 0) {
      showNotice('error', 'Tidak ada file yang berubah namanya.')
      return
    }

    const confirmed = window.confirm(
      `Terapkan perubahan nama pada ${pairs.length} file sekarang?\n\nKamu tetap bisa menggunakan tombol "Undo Rename Terakhir" jika ingin mengembalikan nama sebelumnya.`
    )
    if (!confirmed) return

    setExecuting(true)
    const res = await window.laStudio.renamer.execute(pairs)
    setExecuting(false)

    if (res.success && res.data) {
      const renamedMap = new Map(res.data.renamedPairs.map((p) => [p.oldPath, p.newPath]))
      setFiles((prev) =>
        prev.map((entry) => {
          const updatedPath = renamedMap.get(entry.fullPath)
          if (!updatedPath) return entry
          const slashIdx = Math.max(updatedPath.lastIndexOf('\\'), updatedPath.lastIndexOf('/'))
          const newOriginalName = slashIdx >= 0 ? updatedPath.slice(slashIdx + 1) : updatedPath
          const dotIdx = newOriginalName.lastIndexOf('.')
          const ext = dotIdx > 0 ? newOriginalName.slice(dotIdx) : ''
          const base = dotIdx > 0 ? newOriginalName.slice(0, dotIdx) : newOriginalName
          return {
            ...entry,
            fullPath: updatedPath,
            originalName: newOriginalName,
            baseName: base,
            extension: ext
          }
        })
      )
      setSelectedPaths((prev) => {
        const next = new Set<string>()
        for (const p of prev) {
          next.add(renamedMap.get(p) ?? p)
        }
        return next
      })
      setLastUndoPairs(
        res.data.renamedPairs.map((p) => ({ oldPath: p.newPath, newPath: p.oldPath }))
      )
      showNotice('success', res.message)
    } else {
      showNotice('error', res.message)
    }
  }

  const handleUndoLast = async (): Promise<void> => {
    if (lastUndoPairs.length === 0) return
    setExecuting(true)
    const res = await window.laStudio.renamer.execute(lastUndoPairs)
    setExecuting(false)

    if (res.success && res.data) {
      const restoredMap = new Map(res.data.renamedPairs.map((p) => [p.oldPath, p.newPath]))
      setFiles((prev) =>
        prev.map((entry) => {
          const restoredPath = restoredMap.get(entry.fullPath)
          if (!restoredPath) return entry
          const slashIdx = Math.max(restoredPath.lastIndexOf('\\'), restoredPath.lastIndexOf('/'))
          const name = slashIdx >= 0 ? restoredPath.slice(slashIdx + 1) : restoredPath
          const dotIdx = name.lastIndexOf('.')
          return {
            ...entry,
            fullPath: restoredPath,
            originalName: name,
            baseName: dotIdx > 0 ? name.slice(0, dotIdx) : name,
            extension: dotIdx > 0 ? name.slice(dotIdx) : ''
          }
        })
      )
      setSelectedPaths((prev) => {
        const next = new Set<string>()
        for (const p of prev) {
          next.add(restoredMap.get(p) ?? p)
        }
        return next
      })
      setLastUndoPairs([])
      showNotice('success', `Berhasil membatalkan rename untuk ${res.data.count} file.`)
    } else {
      showNotice('error', res.message)
    }
  }

  return (
    <div className="space-y-5">
      {/* Feedback banner */}
      {notice && (
        <div
          className={
            notice.type === 'success'
              ? 'flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-300'
              : 'flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-800 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-300'
          }
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span className="break-all">{notice.text}</span>
        </div>
      )}

      {/* Top toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void handlePickFolder()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400"
          >
            <FolderOpen className="h-3.5 w-3.5" />
            Pilih Folder
          </button>

          <button
            type="button"
            onClick={() => void handlePickFiles()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <FilePlus2 className="h-3.5 w-3.5" />
            Tambah File
          </button>

          {files.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setFiles([])
                setSelectedPaths(new Set())
                setLastUndoPairs([])
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-rose-50 hover:text-rose-600 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Bersihkan
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {lastUndoPairs.length > 0 && (
            <button
              type="button"
              disabled={executing}
              onClick={() => void handleUndoLast()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-300"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Undo Rename Terakhir ({lastUndoPairs.length})
            </button>
          )}

          <button
            type="button"
            disabled={
              executing || summary.ready === 0 || summary.conflicts > 0 || summary.invalid > 0
            }
            onClick={() => void handleExecuteRename()}
            className="la-btn-3d inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
          >
            <Play className="h-3.5 w-3.5" />
            {executing ? 'Memproses...' : `Terapkan Rename (${summary.ready} File)`}
          </button>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        {/* Left: Custom Pattern & Rules */}
        <div className="space-y-4 lg:col-span-5">
          <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Format Penamaan Kustom
              </h2>
              <button
                type="button"
                onClick={() => setShowSavePattern((v) => !v)}
                className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400"
              >
                <BookmarkPlus className="h-3.5 w-3.5" />
                Simpan Format Ini
              </button>
            </div>

            {/* Save custom pattern inline form */}
            {showSavePattern && (
              <form
                onSubmit={(e) => void handleSaveCustomPattern(e)}
                className="mt-2.5 flex gap-2 rounded-lg border border-indigo-200 bg-indigo-50/50 p-2 dark:border-indigo-900 dark:bg-indigo-950/30"
              >
                <input
                  type="text"
                  value={newPatternName}
                  onChange={(e) => setNewPatternName(e.target.value)}
                  placeholder="Nama format (mis. Scan SK Instansi)"
                  className="min-w-0 flex-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
                <button
                  type="submit"
                  className="rounded-md bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500"
                >
                  Simpan
                </button>
              </form>
            )}

            {/* Quick Preset Dropdown */}
            <div className="mt-3">
              <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                Pilih Preset Pola Cepat
              </label>
              <select
                value=""
                onChange={(e) => {
                  const val = e.target.value
                  if (!val) return
                  const [kind, key] = val.split('::')
                  if (kind === 'saved') {
                    const found = savedPatterns.find((p) => String(p.id) === key)
                    if (found) {
                      setConfig((p) => ({
                        ...p,
                        pattern: found.pattern,
                        customCode: found.customCode || p.customCode
                      }))
                    }
                  } else {
                    const found = RENAMER_PRESETS.find((p) => p.label === key)
                    if (found) {
                      setConfig((p) => ({
                        ...p,
                        pattern: found.pattern,
                        customCode: found.exampleCode || p.customCode
                      }))
                    }
                  }
                }}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs text-slate-900 focus:border-amber-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                <option value="">-- Pilih preset pola tersimpan / bawaan --</option>
                {savedPatterns.length > 0 && (
                  <optgroup label="Preset Tersimpan (SQLite)">
                    {savedPatterns.map((p) => (
                      <option key={`saved-${p.id}`} value={`saved::${p.id}`}>
                        {p.label} — {p.pattern}
                      </option>
                    ))}
                  </optgroup>
                )}
                <optgroup label="Preset Bawaan">
                  {RENAMER_PRESETS.map((p) => (
                    <option key={`builtin-${p.label}`} value={`builtin::${p.label}`}>
                      {p.label} — {p.pattern}
                    </option>
                  ))}
                </optgroup>
              </select>
            </div>

            {/* Custom pattern text input */}
            <div className="mt-3">
              <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                Pola Nama File (ketik bebas atau klik token di bawah)
              </label>
              <input
                type="text"
                value={config.pattern}
                onChange={(e) => setConfig((p) => ({ ...p, pattern: e.target.value }))}
                placeholder="Contoh: {year}_{code}_{num}_{name}"
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-900 focus:border-amber-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            {/* Clickable token chips */}
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {PATTERN_TOKENS.map((t) => (
                <button
                  key={t.token}
                  type="button"
                  onClick={() => handleInsertToken(t.token)}
                  className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 font-mono text-[11px] text-slate-700 hover:border-amber-400 hover:bg-amber-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-amber-500"
                >
                  + {t.token} <span className="font-sans text-[10px] text-slate-400">({t.label})</span>
                </button>
              ))}
            </div>

            {/* Built-in + User Saved Presets */}
            <div className="mt-4 border-t border-slate-100 pt-3 dark:border-slate-800">
              <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                Preset Cepat & Format Tersimpan
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {RENAMER_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    title={preset.description}
                    onClick={() =>
                      setConfig((p) => ({
                        ...p,
                        pattern: preset.pattern,
                        customCode: preset.exampleCode || p.customCode
                      }))
                    }
                    className="rounded-md bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                  >
                    {preset.label}
                  </button>
                ))}
                {savedPatterns.map((preset) => (
                  <span
                    key={preset.id}
                    className="inline-flex items-center gap-1 rounded-md bg-indigo-50 px-2 py-1 text-[11px] font-medium text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300"
                  >
                    <button
                      type="button"
                      title={preset.pattern}
                      onClick={() =>
                        setConfig((p) => ({
                          ...p,
                          pattern: preset.pattern,
                          customCode: preset.customCode || p.customCode
                        }))
                      }
                    >
                      {preset.label}
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteSavedPattern(preset.id)}
                      title="Hapus format tersimpan"
                      className="text-indigo-400 hover:text-rose-600"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            </div>

            {/* Parameters: Code, Start Number, Digits */}
            <div className="mt-4 grid grid-cols-3 gap-2.5 border-t border-slate-100 pt-3 dark:border-slate-800">
              <div>
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                  Isi {'{code}'}
                </label>
                <input
                  type="text"
                  value={config.customCode}
                  onChange={(e) => setConfig((p) => ({ ...p, customCode: e.target.value }))}
                  placeholder="KU / SK / 813"
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-mono text-xs text-slate-900 focus:border-amber-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                  Mulai {'{num}'}
                </label>
                <input
                  type="number"
                  min={0}
                  value={config.startNumber}
                  onChange={(e) =>
                    setConfig((p) => ({ ...p, startNumber: Math.max(0, Number(e.target.value) || 0) }))
                  }
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-900 focus:border-amber-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                  Digit {'{num}'}
                </label>
                <select
                  value={config.padDigits}
                  onChange={(e) => setConfig((p) => ({ ...p, padDigits: Number(e.target.value) }))}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5 text-xs text-slate-900 focus:border-amber-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  <option value={2}>2 digit (01)</option>
                  <option value={3}>3 digit (001)</option>
                  <option value={4}>4 digit (0001)</option>
                </select>
              </div>
            </div>

            {/* Find & Replace + Formatting */}
            <div className="mt-4 grid grid-cols-2 gap-2.5 border-t border-slate-100 pt-3 dark:border-slate-800">
              <div>
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                  Cari Teks (Opsional)
                </label>
                <input
                  type="text"
                  value={config.findText}
                  onChange={(e) => setConfig((p) => ({ ...p, findText: e.target.value }))}
                  placeholder="Contoh: IMG_"
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-900 focus:border-amber-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                  Ganti Dengan
                </label>
                <input
                  type="text"
                  value={config.replaceText}
                  onChange={(e) => setConfig((p) => ({ ...p, replaceText: e.target.value }))}
                  placeholder="Kosongkan untuk hapus"
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-900 focus:border-amber-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                  Spasi
                </label>
                <select
                  value={config.spaceTransform}
                  onChange={(e) =>
                    setConfig((p) => ({ ...p, spaceTransform: e.target.value as SpaceTransform }))
                  }
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-900 focus:border-amber-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  <option value="keep">Biarkan spasi</option>
                  <option value="underscore">Ganti dengan _ (underscore)</option>
                  <option value="hyphen">Ganti dengan - (strip)</option>
                  <option value="remove">Hapus semua spasi</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                  Kapitalisasi
                </label>
                <select
                  value={config.caseTransform}
                  onChange={(e) =>
                    setConfig((p) => ({ ...p, caseTransform: e.target.value as CaseTransform }))
                  }
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-900 focus:border-amber-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  <option value="keep">Biarkan asli</option>
                  <option value="upper">HURUF BESAR SEMUA</option>
                  <option value="lower">huruf kecil semua</option>
                  <option value="title">Title Case</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Real-time Before -> After Preview Table */}
        <div className="rounded-xl border border-slate-200 bg-white lg:col-span-7 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-3 dark:border-slate-800">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Preview Perubahan ({files.length} file)
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                File asli tidak akan berubah sebelum kamu menekan tombol Terapkan Rename.
              </p>
            </div>
            {(summary.conflicts > 0 || summary.invalid > 0) && (
              <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-1 text-[11px] font-semibold text-rose-700 dark:bg-rose-950/70 dark:text-rose-300">
                <AlertTriangle className="h-3.5 w-3.5" />
                {summary.conflicts + summary.invalid} bermasalah
              </span>
            )}
          </div>

          {files.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-[var(--la-border)] bg-[var(--la-surface-subtle)] text-[var(--la-utility)]">
                <IconBatchRename className="h-6 w-6" />
              </div>
              <h3 className="mt-3 text-sm font-semibold text-slate-900 dark:text-white">
                Belum ada file yang dipilih
              </h3>
              <p className="mt-1 max-w-sm text-xs text-slate-500 dark:text-slate-400">
                Klik <strong>Pilih Folder</strong> atau <strong>Tambah File</strong> di atas untuk
                mulai menyusun pola penamaan massal secara aman.
              </p>
            </div>
          ) : (
            <div className="max-h-[480px] overflow-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead className="sticky top-0 bg-slate-50 dark:bg-slate-950">
                  <tr className="border-b border-slate-200 text-[11px] font-semibold text-slate-500 uppercase dark:border-slate-800 dark:text-slate-400">
                    <th className="w-8 px-3 py-2.5 text-center">
                      <input
                        type="checkbox"
                        checked={selectedPaths.size === files.length && files.length > 0}
                        onChange={() =>
                          setSelectedPaths((prev) =>
                            prev.size === files.length
                              ? new Set()
                              : new Set(files.map((f) => f.fullPath))
                          )
                        }
                        className="h-3.5 w-3.5 rounded accent-amber-600"
                      />
                    </th>
                    <th className="px-3 py-2.5">Nama Asli</th>
                    <th className="w-6 px-1 py-2.5" />
                    <th className="px-3 py-2.5">Preview Nama Baru</th>
                    <th className="px-3 py-2.5 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {previewRows.map((row) => {
                    const checked = selectedPaths.has(row.entry.fullPath)
                    return (
                      <tr
                        key={row.entry.fullPath}
                        className={cn(
                          'transition-colors',
                          !checked && 'opacity-50',
                          (row.status === 'conflict' || row.status === 'invalid') &&
                            'bg-rose-50/50 dark:bg-rose-950/20'
                        )}
                      >
                        <td className="px-3 py-2.5 text-center">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setSelectedPaths((prev) => {
                                const next = new Set(prev)
                                if (next.has(row.entry.fullPath)) next.delete(row.entry.fullPath)
                                else next.add(row.entry.fullPath)
                                return next
                              })
                            }
                            className="h-3.5 w-3.5 rounded accent-amber-600"
                          />
                        </td>
                        <td className="max-w-[180px] truncate px-3 py-2.5 font-mono text-[11px] text-slate-600 dark:text-slate-400">
                          {row.entry.originalName}
                        </td>
                        <td className="px-1 py-2.5 text-slate-400">
                          <ArrowRight className="h-3.5 w-3.5" />
                        </td>
                        <td className="max-w-[220px] truncate px-3 py-2.5 font-mono text-[11px] font-semibold text-slate-900 dark:text-white">
                          {row.newName}
                        </td>
                        <td className="px-3 py-2.5 text-right whitespace-nowrap">
                          <span
                            title={row.reason}
                            className={cn(
                              'inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold',
                              row.status === 'ready' &&
                                'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300',
                              row.status === 'unchanged' &&
                                'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400',
                              (row.status === 'conflict' || row.status === 'invalid') &&
                                'bg-rose-100 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300'
                            )}
                          >
                            {row.status === 'ready'
                              ? 'Siap'
                              : row.status === 'unchanged'
                                ? 'Tetap'
                                : row.status === 'conflict'
                                  ? 'Bentrok'
                                  : 'Tidak Valid'}
                          </span>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

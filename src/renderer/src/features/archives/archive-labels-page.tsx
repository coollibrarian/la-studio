import { useCallback, useEffect, useMemo, useState } from 'react'
import { CheckCircle2, Plus, Printer, QrCode, Trash2 } from 'lucide-react'
import type { ArchiveRecord } from '../../../../shared/types'
import { IconArchiveBox, IconArchiveFolder } from '../../components/ui/studio-icons'
import { useAppStore } from '../../stores/use-app-store'
import { cn } from '../../utils/cn'
import { useLang } from '../../utils/i18n'
import { buildQrCodeSvgString } from '../../utils/qr-svg'
import {
  buildBoxLabelsPdfHtml,
  buildBoxQrPayload,
  buildFolderLabelsPdfHtml,
  buildFolderQrPayload,
  type PrintableBoxLabel,
  type PrintableFolderLabel
} from './archive-label-template'

type LabelTab = 'box' | 'folder'

export function ArchiveLabelsPage(): React.JSX.Element {
  const { settings } = useAppStore()
  const { lang, tr } = useLang()
  const [activeTab, setActiveTab] = useState<LabelTab>('box')
  const [archives, setArchives] = useState<ArchiveRecord[]>([])

  // Box label state
  const [selectedBoxIds, setSelectedBoxIds] = useState<string[]>([])
  const [customBoxes, setCustomBoxes] = useState<PrintableBoxLabel[]>([])
  const [customBoxNumber, setCustomBoxNumber] = useState('')
  const [customRack, setCustomRack] = useState('R-01')
  const [customYearRange, setCustomYearRange] = useState(String(new Date().getFullYear()))
  const [customClassCode, setCustomClassCode] = useState('TU / KU')
  const [customNote, setCustomNote] = useState('')

  // Folder label state
  const [selectedFolderIds, setSelectedFolderIds] = useState<number[]>([])
  const [includeQrCode, setIncludeQrCode] = useState(true)

  const [exporting, setExporting] = useState(false)
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const showNotice = useCallback((type: 'success' | 'error', text: string) => {
    setNotice({ type, text })
    window.setTimeout(() => setNotice(null), 4000)
  }, [])

  useEffect(() => {
    const load = async (): Promise<void> => {
      const res = await window.laStudio.archives.list()
      if (res.success && res.data) {
        setArchives(res.data)
      }
    }
    void load()
  }, [])

  // Group SQLite archive items automatically by Box Number + Rack
  const groupedBoxes: PrintableBoxLabel[] = useMemo(() => {
    const map = new Map<string, ArchiveRecord[]>()
    for (const item of archives) {
      const boxKey = (item.boxNumber || (lang === 'en' ? 'NO-BOX' : 'TANPA-BOKS'))
        .trim()
        .toUpperCase()
      const list = map.get(boxKey) ?? []
      list.push(item)
      map.set(boxKey, list)
    }

    const result: PrintableBoxLabel[] = []
    for (const [boxNo, items] of map.entries()) {
      const years = items.map((i) => i.year).sort((a, b) => a - b)
      const yearRange =
        years.length > 0
          ? years[0] === years[years.length - 1]
            ? String(years[0])
            : `${years[0]} – ${years[years.length - 1]}`
          : '—'

      const codes = Array.from(
        new Set(items.map((i) => i.classificationCode.trim()).filter(Boolean))
      ).join(', ')

      const archiveCodes = items.map((i) => i.archiveCode.trim()).filter(Boolean)
      const archiveRange =
        archiveCodes.length === 0
          ? '—'
          : archiveCodes.length === 1
            ? archiveCodes[0]
            : `${archiveCodes[archiveCodes.length - 1]} ${lang === 'en' ? 'to' : 's.d.'} ${archiveCodes[0]}`

      const racks = Array.from(new Set(items.map((i) => i.rackLocation.trim()).filter(Boolean)))
      const totalItems = items.reduce((sum, i) => sum + i.itemCount, 0)

      result.push({
        id: `auto-box-${boxNo}`,
        boxNumber: boxNo,
        rackLocation: racks.join(', ') || '—',
        unitName: lang === 'en' ? 'ARCHIVE BOX CONTENTS' : 'DAFTAR ISI BOKS ARSIP',
        yearRange,
        classificationCodes: codes || '—',
        archiveRange,
        itemCount: totalItems,
        summaryNote: items
          .slice(0, 3)
          .map((i) => i.description)
          .join('; ')
      })
    }

    return result.sort((a, b) => a.boxNumber.localeCompare(b.boxNumber))
  }, [archives, lang])

  const selectedBoxLabels = useMemo(
    () => [...groupedBoxes.filter((b) => selectedBoxIds.includes(b.id)), ...customBoxes],
    [groupedBoxes, selectedBoxIds, customBoxes]
  )

  const selectedFolderLabels: PrintableFolderLabel[] = useMemo(
    () =>
      archives
        .filter((a) => selectedFolderIds.includes(a.id))
        .map((a) => ({
          id: `folder-${a.id}`,
          archiveCode: a.archiveCode,
          classificationCode: a.classificationCode,
          description: a.description,
          year: a.year,
          location: [
            a.rackLocation ? `${lang === 'en' ? 'Rack' : 'Rak'} ${a.rackLocation}` : '',
            a.boxNumber ? `${lang === 'en' ? 'Box' : 'Boks'} ${a.boxNumber}` : '',
            a.folderNumber ? `${lang === 'en' ? 'Folder' : 'Map'} ${a.folderNumber}` : ''
          ]
            .filter(Boolean)
            .join(' / '),
          finalAction: a.finalAction
        })),
    [archives, selectedFolderIds, lang]
  )

  const handleAddCustomBox = (e: React.FormEvent): void => {
    e.preventDefault()
    if (!customBoxNumber.trim()) {
      showNotice('error', tr('Nomor Boks wajib diisi.', 'Box Number is required.'))
      return
    }
    const newBox: PrintableBoxLabel = {
      id: `custom-box-${Date.now()}`,
      boxNumber: customBoxNumber.trim().toUpperCase(),
      rackLocation: customRack.trim() || '—',
      unitName: tr('UNIT KEARSIPAN', 'RECORDS UNIT'),
      yearRange: customYearRange.trim() || String(new Date().getFullYear()),
      classificationCodes: customClassCode.trim() || '—',
      archiveRange: 'Manual',
      itemCount: 1,
      summaryNote: customNote.trim()
    }
    setCustomBoxes((prev) => [...prev, newBox])
    setCustomBoxNumber('')
    setCustomNote('')
    showNotice(
      'success',
      tr(
        `Label Boks ${newBox.boxNumber} ditambahkan ke antrean cetak.`,
        `Box Label ${newBox.boxNumber} added to print queue.`
      )
    )
  }

  const handleExportBoxPdf = async (): Promise<void> => {
    if (selectedBoxLabels.length === 0) {
      showNotice(
        'error',
        tr(
          'Pilih minimal 1 boks atau buat label boks kustom terlebih dahulu.',
          'Select at least 1 box or create a custom box label first.'
        )
      )
      return
    }
    setExporting(true)
    const html = buildBoxLabelsPdfHtml(
      selectedBoxLabels,
      settings.institutionName,
      includeQrCode,
      settings.language
    )
    const dateStamp = new Date().toISOString().slice(0, 10)
    const res = await window.laStudio.system.exportPdf({
      html,
      defaultFileName: `la-studio-${tr('label-boks', 'box-labels')}-${dateStamp}.pdf`,
      landscape: false
    })
    setExporting(false)
    if (res.success) showNotice('success', res.message)
    else if (res.message !== 'Ekspor PDF dibatalkan.') showNotice('error', res.message)
  }

  const handleExportFolderPdf = async (): Promise<void> => {
    if (selectedFolderLabels.length === 0) {
      showNotice(
        'error',
        tr(
          'Pilih minimal 1 berkas arsip untuk dicetak label mapnya.',
          'Select at least 1 archive record to print folder labels.'
        )
      )
      return
    }
    setExporting(true)
    const html = buildFolderLabelsPdfHtml(
      selectedFolderLabels,
      settings.institutionName,
      includeQrCode,
      settings.language
    )
    const dateStamp = new Date().toISOString().slice(0, 10)
    const res = await window.laStudio.system.exportPdf({
      html,
      defaultFileName: `la-studio-${tr('label-map', 'folder-labels')}-${dateStamp}.pdf`,
      landscape: false
    })
    setExporting(false)
    if (res.success) showNotice('success', res.message)
    else if (res.message !== 'Ekspor PDF dibatalkan.') showNotice('error', res.message)
  }

  return (
    <div className="space-y-5">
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

      {/* Mode Tabs + QR Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
          <button
            type="button"
            onClick={() => setActiveTab('box')}
            className={cn(
              'inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors',
              activeTab === 'box'
                ? 'bg-emerald-600 text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
            )}
          >
            <IconArchiveBox className="h-4 w-4" />
            {tr('Label Boks Arsip (Kardus)', 'Box Label (Archive Box)')}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('folder')}
            className={cn(
              'inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors',
              activeTab === 'folder'
                ? 'bg-emerald-600 text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
            )}
          >
            <IconArchiveFolder className="h-4 w-4" />
            {tr('Label Map / Folder Arsip', 'Folder Label')}
          </button>
        </div>

        <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200">
          <input
            type="checkbox"
            checked={includeQrCode}
            onChange={(e) => setIncludeQrCode(e.target.checked)}
            className="h-3.5 w-3.5 rounded accent-emerald-600"
          />
          <QrCode className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
          <span>{tr('Sertakan QR Code (Offline SVG)', 'Include QR Code (Offline SVG)')}</span>
        </label>
      </div>

      {/* TAB 1: LABEL BOKS ARSIP */}
      {activeTab === 'box' && (
        <div className="grid gap-5 lg:grid-cols-12">
          {/* Left: Auto-grouped boxes + quick custom box form */}
          <div className="space-y-4 lg:col-span-5">
            <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                    {tr('Boks dari Daftar Arsip', 'Boxes from Archive Register')} (
                    {groupedBoxes.length})
                  </h2>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {tr(
                      'Otomatis dikelompokkan berdasarkan Nomor Boks.',
                      'Automatically grouped by Box Number.'
                    )}
                  </p>
                </div>
                {groupedBoxes.length > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedBoxIds((prev) =>
                        prev.length === groupedBoxes.length ? [] : groupedBoxes.map((b) => b.id)
                      )
                    }
                    className="text-xs font-medium text-emerald-600 hover:underline dark:text-emerald-400"
                  >
                    {selectedBoxIds.length === groupedBoxes.length
                      ? tr('Batal Semua', 'Deselect All')
                      : tr('Pilih Semua', 'Select All')}
                  </button>
                )}
              </div>

              {groupedBoxes.length === 0 ? (
                <p className="mt-3 rounded-lg bg-slate-50 p-4 text-center text-xs text-slate-500 dark:bg-slate-950 dark:text-slate-400">
                  {tr(
                    'Belum ada data boks di Daftar Arsip. Kamu tetap bisa membuat label boks cepat di formulir bawah ini.',
                    'No boxes found in the Archive Register yet. You can still create quick box labels using the form below.'
                  )}
                </p>
              ) : (
                <div className="mt-3 max-h-56 space-y-1.5 overflow-y-auto pr-1">
                  {groupedBoxes.map((box) => {
                    const checked = selectedBoxIds.includes(box.id)
                    return (
                      <label
                        key={box.id}
                        className={cn(
                          'flex cursor-pointer items-center gap-2.5 rounded-lg border p-2.5 text-xs transition-colors',
                          checked
                            ? 'border-emerald-500 bg-emerald-50/50 dark:border-emerald-400 dark:bg-emerald-950/40'
                            : 'border-slate-100 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/40'
                        )}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setSelectedBoxIds((prev) =>
                              prev.includes(box.id)
                                ? prev.filter((id) => id !== box.id)
                                : [...prev, box.id]
                            )
                          }
                          className="h-3.5 w-3.5 rounded accent-emerald-600"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-slate-900 dark:text-white">
                              {tr('Boks', 'Box')} {box.boxNumber}
                            </span>
                            <span className="text-[11px] text-slate-400">
                              • {tr('Rak', 'Rack')} {box.rackLocation}
                            </span>
                          </div>
                          <div className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                            {box.yearRange} • {box.classificationCodes} ({box.itemCount}{' '}
                            {tr('berkas', box.itemCount === 1 ? 'file' : 'files')})
                          </div>
                        </div>
                      </label>
                    )
                  })}
                </div>
              )}
            </div>

            {/* Quick Custom Box Form */}
            <form
              onSubmit={handleAddCustomBox}
              className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
            >
              <h3 className="text-xs font-semibold text-slate-900 dark:text-white">
                {tr('Buat Label Boks Cepat (Manual)', 'Quick Box Label (Manual)')}
              </h3>
              <div className="mt-3 grid grid-cols-2 gap-2.5">
                <input
                  type="text"
                  value={customBoxNumber}
                  onChange={(e) => setCustomBoxNumber(e.target.value)}
                  placeholder={tr('No. Boks (mis. B-05)', 'Box No. (e.g. B-05)')}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
                <input
                  type="text"
                  value={customRack}
                  onChange={(e) => setCustomRack(e.target.value)}
                  placeholder={tr('Rak (mis. R-02)', 'Rack (e.g. R-02)')}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
                <input
                  type="text"
                  value={customYearRange}
                  onChange={(e) => setCustomYearRange(e.target.value)}
                  placeholder={tr('Kurun Waktu (2023-2025)', 'Time Span (2023-2025)')}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
                <input
                  type="text"
                  value={customClassCode}
                  onChange={(e) => setCustomClassCode(e.target.value)}
                  placeholder={tr('Kode (KU / TU)', 'Code (KU / TU)')}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
                <input
                  type="text"
                  value={customNote}
                  onChange={(e) => setCustomNote(e.target.value)}
                  placeholder={tr(
                    'Ringkasan isi boks (opsional)',
                    'Box contents summary (optional)'
                  )}
                  className="col-span-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
              <button
                type="submit"
                className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <Plus className="h-3.5 w-3.5" />
                {tr('Tambahkan ke Antrean Cetak', 'Add to Print Queue')}
              </button>
            </form>
          </div>

          {/* Right: Live Box Label Preview & Export PDF */}
          <div className="rounded-xl border border-slate-200 bg-white p-4 lg:col-span-7 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                  {tr('Preview Label Boks', 'Box Label Preview')} ({selectedBoxLabels.length})
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {tr(
                    'Format siap tempel pada sisi depan kardus boks arsip (A4 Portrait).',
                    'Ready-to-paste front label format for archive boxes (A4 Portrait).'
                  )}
                </p>
              </div>
              <button
                type="button"
                disabled={exporting || selectedBoxLabels.length === 0}
                onClick={() => void handleExportBoxPdf()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
              >
                <Printer className="h-3.5 w-3.5" />
                {exporting
                  ? tr('Membuat PDF...', 'Generating PDF...')
                  : tr('Simpan PDF Label Boks', 'Save Box Labels PDF')}
              </button>
            </div>

            <div className="mt-4 min-h-[340px] space-y-4 rounded-xl border border-dashed border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/60">
              {selectedBoxLabels.length === 0 ? (
                <div className="flex h-64 flex-col items-center justify-center text-center">
                  <IconArchiveBox className="h-9 w-9 text-[var(--la-ink-muted)]" />
                  <p className="mt-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                    {tr('Belum ada label boks yang dipilih', 'No box labels selected yet')}
                  </p>
                </div>
              ) : (
                selectedBoxLabels.map((box) => (
                  <div
                    key={box.id}
                    className="relative overflow-hidden rounded-md border-2 border-slate-900 bg-white text-slate-900 shadow-xs"
                  >
                    {box.id.startsWith('custom-box-') && (
                      <button
                        type="button"
                        onClick={() =>
                          setCustomBoxes((prev) => prev.filter((item) => item.id !== box.id))
                        }
                        title={tr('Hapus dari antrean', 'Remove from queue')}
                        className="absolute top-2 right-2 rounded bg-white/20 p-1 text-white hover:bg-rose-500"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                    <div className="flex items-center justify-between bg-slate-900 px-3.5 py-2 text-white">
                      <span className="text-xs font-bold tracking-wide uppercase">
                        {settings.institutionName || tr('UNIT KEARSIPAN', 'RECORDS UNIT')}
                      </span>
                      <span className="pr-6 text-[10px] font-semibold uppercase opacity-80">
                        {box.unitName}
                      </span>
                    </div>
                    <div className="flex">
                      <div className="flex w-1/3 flex-col items-center justify-center border-r-2 border-slate-900 bg-slate-50 p-3 text-center">
                        <span className="text-[9px] font-bold tracking-wider text-slate-500 uppercase">
                          {tr('Nomor Boks', 'Box Number')}
                        </span>
                        <span className="my-1 font-mono text-2xl font-black">{box.boxNumber}</span>
                        <span className="rounded border border-slate-400 bg-white px-2 py-0.5 text-[10px] font-bold">
                          {tr('RAK', 'RACK')}: {box.rackLocation}
                        </span>
                      </div>
                      <div className="flex-1 space-y-1.5 p-3 text-xs">
                        <div className="flex justify-between border-b border-dashed border-slate-200 pb-1">
                          <span className="text-slate-500">{tr('Kurun Waktu', 'Time Span')}</span>
                          <span className="font-bold">{box.yearRange}</span>
                        </div>
                        <div className="flex justify-between border-b border-dashed border-slate-200 pb-1">
                          <span className="text-slate-500">
                            {tr('Kode Klasifikasi', 'Classification Code')}
                          </span>
                          <span className="font-mono font-bold">{box.classificationCodes}</span>
                        </div>
                        <div className="flex justify-between border-b border-dashed border-slate-200 pb-1">
                          <span className="text-slate-500">
                            {tr('Nomor Berkas', 'File Number')}
                          </span>
                          <span className="font-mono font-bold">{box.archiveRange}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">
                            {tr('Jumlah Isi', 'Total Contents')}
                          </span>
                          <span className="font-bold">
                            {box.itemCount} {tr('berkas', box.itemCount === 1 ? 'file' : 'files')}
                          </span>
                        </div>
                        {box.summaryNote && (
                          <div className="rounded bg-slate-100 px-2 py-1 text-[10px] text-slate-600">
                            {box.summaryNote}
                          </div>
                        )}
                      </div>
                      {includeQrCode && (
                        <div className="flex w-24 shrink-0 flex-col items-center justify-center border-l border-dashed border-slate-300 bg-white p-2">
                          <div
                            dangerouslySetInnerHTML={{
                              __html: buildQrCodeSvgString(buildBoxQrPayload(box, lang), 70)
                            }}
                          />
                          <span className="mt-1 text-[8px] font-bold tracking-wider text-slate-500">
                            SCAN QR
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: LABEL MAP / FOLDER ARSIP */}
      {activeTab === 'folder' && (
        <div className="grid gap-5 lg:grid-cols-12">
          <div className="rounded-xl border border-slate-200 bg-white p-4 lg:col-span-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                  {tr('Pilih Berkas untuk Label Map', 'Select Records for Folder Labels')} (
                  {archives.length})
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {tr(
                    'Centang berkas yang ingin dibuatkan stiker map/folder.',
                    'Check the records you want to generate folder labels for.'
                  )}
                </p>
              </div>
              {archives.length > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    setSelectedFolderIds((prev) =>
                      prev.length === archives.length ? [] : archives.map((a) => a.id)
                    )
                  }
                  className="text-xs font-medium text-emerald-600 hover:underline dark:text-emerald-400"
                >
                  {selectedFolderIds.length === archives.length
                    ? tr('Batal Semua', 'Deselect All')
                    : tr('Pilih Semua', 'Select All')}
                </button>
              )}
            </div>

            {archives.length === 0 ? (
              <p className="mt-4 rounded-lg bg-slate-50 p-4 text-center text-xs text-slate-500 dark:bg-slate-950 dark:text-slate-400">
                {tr(
                  'Belum ada berkas di Daftar Arsip. Silakan tambahkan berkas terlebih dahulu di menu Daftar Arsip & JRA.',
                  'No records in the Archive Register yet. Please add records first in the Archives & JRA menu.'
                )}
              </p>
            ) : (
              <div className="mt-3 max-h-96 space-y-1.5 overflow-y-auto pr-1">
                {archives.map((item) => {
                  const checked = selectedFolderIds.includes(item.id)
                  return (
                    <label
                      key={item.id}
                      className={cn(
                        'flex cursor-pointer items-center gap-2.5 rounded-lg border p-2.5 text-xs transition-colors',
                        checked
                          ? 'border-emerald-500 bg-emerald-50/50 dark:border-emerald-400 dark:bg-emerald-950/40'
                          : 'border-slate-100 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/40'
                      )}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setSelectedFolderIds((prev) =>
                            prev.includes(item.id)
                              ? prev.filter((id) => id !== item.id)
                              : [...prev, item.id]
                          )
                        }
                        className="h-3.5 w-3.5 rounded accent-emerald-600"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="truncate font-semibold text-slate-900 dark:text-white">
                          {item.description}
                        </div>
                        <div className="font-mono text-[11px] text-slate-500">
                          {item.classificationCode || '—'} • {item.archiveCode || '—'} • {item.year}
                        </div>
                      </div>
                    </label>
                  )
                })}
              </div>
            )}
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 lg:col-span-7 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                  {tr('Preview Label Map / Folder', 'Folder Label Preview')} (
                  {selectedFolderLabels.length})
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {tr(
                    'Tata letak 2 kolom siap potong & tempel pada map gantung / ordner.',
                    '2-column cut-and-paste layout for hanging folders and binders.'
                  )}
                </p>
              </div>
              <button
                type="button"
                disabled={exporting || selectedFolderLabels.length === 0}
                onClick={() => void handleExportFolderPdf()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
              >
                <Printer className="h-3.5 w-3.5" />
                {exporting
                  ? tr('Membuat PDF...', 'Generating PDF...')
                  : tr('Simpan PDF Label Map', 'Save Folder Labels PDF')}
              </button>
            </div>

            <div className="mt-4 min-h-[340px] rounded-xl border border-dashed border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/60">
              {selectedFolderLabels.length === 0 ? (
                <div className="flex h-64 flex-col items-center justify-center text-center">
                  <IconArchiveFolder className="h-9 w-9 text-[var(--la-ink-muted)]" />
                  <p className="mt-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                    {tr(
                      'Centang berkas arsip di sebelah kiri untuk melihat preview label map.',
                      'Check archive records on the left to preview folder labels.'
                    )}
                  </p>
                </div>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  {selectedFolderLabels.map((folder) => (
                    <div
                      key={folder.id}
                      className="flex min-h-[88px] items-center gap-2 rounded border border-dashed border-slate-500 bg-white p-2.5 text-slate-900 shadow-2xs"
                    >
                      <div className="flex min-w-0 flex-1 flex-col justify-between">
                        <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-1">
                          <span className="rounded bg-slate-900 px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
                            {folder.classificationCode || tr('UMUM', 'GENERAL')}
                          </span>
                          <span className="flex-1 truncate font-mono text-[10px] font-semibold text-slate-600">
                            {folder.archiveCode}
                          </span>
                          <span className="text-[10px] font-bold">{folder.year}</span>
                        </div>
                        <div className="my-1.5 line-clamp-2 text-xs font-bold leading-snug">
                          {folder.description}
                        </div>
                        <div className="flex justify-between border-t border-dotted border-slate-300 pt-1 text-[9px] text-slate-500">
                          <span className="truncate">
                            {settings.institutionName || tr('UNIT KEARSIPAN', 'RECORDS UNIT')}
                          </span>
                          <span className="shrink-0">{folder.location || '—'}</span>
                        </div>
                      </div>
                      {includeQrCode && (
                        <div className="shrink-0 border-l border-dashed border-slate-300 pl-2">
                          <div
                            dangerouslySetInnerHTML={{
                              __html: buildQrCodeSvgString(buildFolderQrPayload(folder, lang), 52)
                            }}
                          />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

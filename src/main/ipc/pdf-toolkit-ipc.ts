import { dialog, ipcMain } from 'electron'
import { readFileSync, statSync, writeFileSync } from 'fs'
import { basename, dirname, extname, join } from 'path'
import { PDFDocument } from 'pdf-lib'
import type {
  ImageFileEntry,
  IpcResponse,
  PdfFileEntry,
  PdfOperationResult,
  PdfOrientation,
  PdfPageSizePreset,
  RenamerFileEntry
} from '../../shared/types'

function toRenamerEntry(fullPath: string): RenamerFileEntry {
  const stat = statSync(fullPath)
  const originalName = basename(fullPath)
  const extension = extname(originalName)
  const baseName = extension ? originalName.slice(0, -extension.length) : originalName
  return {
    fullPath,
    directory: dirname(fullPath),
    originalName,
    baseName,
    extension,
    sizeBytes: stat.size
  }
}

function parsePageRanges(raw: string, maxPages: number): number[][] {
  const parts = raw
    .split(/[,;]+/)
    .map((p) => p.trim())
    .filter(Boolean)

  const groups: number[][] = []

  for (const part of parts) {
    const rangeMatch = part.match(/^(\d+)\s*-\s*(\d+)$/)
    if (rangeMatch) {
      const start = Number.parseInt(rangeMatch[1], 10)
      const end = Number.parseInt(rangeMatch[2], 10)
      if (start < 1 || end < start || end > maxPages) {
        throw new Error(`Rentang halaman "${part}" tidak valid (total halaman: ${maxPages}).`)
      }
      const indices: number[] = []
      for (let p = start; p <= end; p += 1) indices.push(p - 1)
      groups.push(indices)
      continue
    }

    const singleMatch = part.match(/^(\d+)$/)
    if (singleMatch) {
      const page = Number.parseInt(singleMatch[1], 10)
      if (page < 1 || page > maxPages) {
        throw new Error(`Nomor halaman "${part}" di luar batas (1–${maxPages}).`)
      }
      groups.push([page - 1])
      continue
    }

    throw new Error(`Format rentang tidak dikenali: "${part}". Gunakan format seperti 1-5, 6-10.`)
  }

  if (groups.length === 0) {
    throw new Error('Masukkan minimal satu rentang halaman (contoh: 1-5, 6-12).')
  }

  return groups
}

function getPageDimensionsPt(
  preset: PdfPageSizePreset,
  orientation: PdfOrientation,
  imgWidth: number,
  imgHeight: number
): { width: number; height: number; margin: number } {
  if (preset === 'original') {
    return { width: imgWidth, height: imgHeight, margin: 0 }
  }
  // A4: 210x297mm (595.28 x 841.89 pt), F4 Indonesia: 215x330mm (609.45 x 935.43 pt)
  const baseW = preset === 'f4' ? 609.45 : 595.28
  const baseH = preset === 'f4' ? 935.43 : 841.89
  return orientation === 'landscape'
    ? { width: baseH, height: baseW, margin: 20 }
    : { width: baseW, height: baseH, margin: 20 }
}

export function registerPdfToolkitIpc(): void {
  ipcMain.handle(
    'pdf-toolkit:pick-pdfs',
    async (_event, multi = true): Promise<IpcResponse<PdfFileEntry[]>> => {
      try {
        const res = await dialog.showOpenDialog({
          title: multi ? 'Pilih File PDF' : 'Pilih Satu File PDF',
          properties: multi ? ['openFile', 'multiSelections'] : ['openFile'],
          filters: [{ name: 'PDF Document', extensions: ['pdf'] }]
        })
        if (res.canceled || res.filePaths.length === 0) {
          return { success: false, data: null, message: 'Pemilihan file dibatalkan.' }
        }

        const entries: PdfFileEntry[] = []
        for (const fp of res.filePaths) {
          const bytes = readFileSync(fp)
          const doc = await PDFDocument.load(bytes, { ignoreEncryption: true })
          entries.push({
            filePath: fp,
            fileName: basename(fp),
            sizeBytes: bytes.length,
            pageCount: doc.getPageCount()
          })
        }

        return {
          success: true,
          data: entries,
          message: `${entries.length} file PDF dimuat.`
        }
      } catch (error) {
        return {
          success: false,
          data: null,
          message: error instanceof Error ? error.message : 'Gagal membaca file PDF.'
        }
      }
    }
  )

  ipcMain.handle('pdf-toolkit:pick-images', async (): Promise<IpcResponse<ImageFileEntry[]>> => {
    try {
      const res = await dialog.showOpenDialog({
        title: 'Pilih Gambar Hasil Scan (JPG / PNG)',
        properties: ['openFile', 'multiSelections'],
        filters: [{ name: 'Gambar (JPG / PNG)', extensions: ['jpg', 'jpeg', 'png'] }]
      })
      if (res.canceled || res.filePaths.length === 0) {
        return { success: false, data: null, message: 'Pemilihan gambar dibatalkan.' }
      }

      const entries: ImageFileEntry[] = res.filePaths.map((fp) => ({
        filePath: fp,
        fileName: basename(fp),
        sizeBytes: statSync(fp).size,
        extension: extname(fp).toLowerCase()
      }))

      return {
        success: true,
        data: entries,
        message: `${entries.length} gambar siap dikonversi.`
      }
    } catch (error) {
      return {
        success: false,
        data: null,
        message: error instanceof Error ? error.message : 'Gagal memilih gambar.'
      }
    }
  })

  ipcMain.handle(
    'pdf-toolkit:merge',
    async (_event, filePaths: string[]): Promise<IpcResponse<PdfOperationResult>> => {
      try {
        if (!Array.isArray(filePaths) || filePaths.length < 2) {
          return { success: false, data: null, message: 'Pilih minimal 2 file PDF untuk digabung.' }
        }

        const dateStamp = new Date().toISOString().slice(0, 10)
        const saveRes = await dialog.showSaveDialog({
          title: 'Simpan PDF Hasil Gabungan',
          defaultPath: `la-studio-gabungan-${dateStamp}.pdf`,
          filters: [{ name: 'PDF Document', extensions: ['pdf'] }]
        })
        if (saveRes.canceled || !saveRes.filePath) {
          return { success: false, data: null, message: 'Penggabungan dibatalkan.' }
        }

        const merged = await PDFDocument.create()
        for (const fp of filePaths) {
          const bytes = readFileSync(fp)
          const src = await PDFDocument.load(bytes, { ignoreEncryption: true })
          const copied = await merged.copyPages(src, src.getPageIndices())
          for (const page of copied) merged.addPage(page)
        }

        const outBytes = await merged.save({ useObjectStreams: true })
        writeFileSync(saveRes.filePath, Buffer.from(outBytes))
        const outEntry = toRenamerEntry(saveRes.filePath)

        return {
          success: true,
          data: {
            outputPaths: [saveRes.filePath],
            outputFiles: [outEntry],
            totalPages: merged.getPageCount(),
            outputBytes: outBytes.length
          },
          message: `Berhasil menggabungkan ${filePaths.length} file (${merged.getPageCount()} halaman).`
        }
      } catch (error) {
        return {
          success: false,
          data: null,
          message: error instanceof Error ? error.message : 'Gagal menggabungkan file PDF.'
        }
      }
    }
  )

  ipcMain.handle(
    'pdf-toolkit:split',
    async (
      _event,
      payload: { filePath: string; mode: 'ranges' | 'every-page'; rangesText?: string }
    ): Promise<IpcResponse<PdfOperationResult>> => {
      try {
        const srcBytes = readFileSync(payload.filePath)
        const srcDoc = await PDFDocument.load(srcBytes, { ignoreEncryption: true })
        const totalPages = srcDoc.getPageCount()

        const pageGroups: number[][] =
          payload.mode === 'every-page'
            ? Array.from({ length: totalPages }, (_, idx) => [idx])
            : parsePageRanges(payload.rangesText ?? '', totalPages)

        const dirRes = await dialog.showOpenDialog({
          title: 'Pilih Folder Tujuan Hasil Pisah PDF',
          properties: ['openDirectory', 'createDirectory']
        })
        if (dirRes.canceled || dirRes.filePaths.length === 0) {
          return { success: false, data: null, message: 'Pemisahan PDF dibatalkan.' }
        }

        const outDir = dirRes.filePaths[0]
        const baseName = basename(payload.filePath, extname(payload.filePath))
        const outputPaths: string[] = []
        const outputFiles: RenamerFileEntry[] = []

        for (let i = 0; i < pageGroups.length; i += 1) {
          const group = pageGroups[i]
          const partDoc = await PDFDocument.create()
          const copied = await partDoc.copyPages(srcDoc, group)
          for (const page of copied) partDoc.addPage(page)

          const startPage = group[0] + 1
          const endPage = group[group.length - 1] + 1
          const suffix =
            payload.mode === 'every-page'
              ? `hal-${String(startPage).padStart(3, '0')}`
              : `bagian-${String(i + 1).padStart(2, '0')}_hal-${startPage}${
                  endPage !== startPage ? `-${endPage}` : ''
                }`

          const outPath = join(outDir, `${baseName}_${suffix}.pdf`)
          const outBytes = await partDoc.save({ useObjectStreams: true })
          writeFileSync(outPath, Buffer.from(outBytes))
          outputPaths.push(outPath)
          outputFiles.push(toRenamerEntry(outPath))
        }

        return {
          success: true,
          data: {
            outputPaths,
            outputFiles,
            totalPages
          },
          message: `Berhasil memecah PDF menjadi ${outputPaths.length} file di folder tujuan.`
        }
      } catch (error) {
        return {
          success: false,
          data: null,
          message: error instanceof Error ? error.message : 'Gagal memecah file PDF.'
        }
      }
    }
  )

  ipcMain.handle(
    'pdf-toolkit:images-to-pdf',
    async (
      _event,
      payload: { filePaths: string[]; pageSize: PdfPageSizePreset; orientation: PdfOrientation }
    ): Promise<IpcResponse<PdfOperationResult>> => {
      try {
        if (!Array.isArray(payload.filePaths) || payload.filePaths.length === 0) {
          return { success: false, data: null, message: 'Pilih minimal 1 gambar JPG/PNG.' }
        }

        const dateStamp = new Date().toISOString().slice(0, 10)
        const saveRes = await dialog.showSaveDialog({
          title: 'Simpan PDF dari Gambar',
          defaultPath: `la-studio-scan-${dateStamp}.pdf`,
          filters: [{ name: 'PDF Document', extensions: ['pdf'] }]
        })
        if (saveRes.canceled || !saveRes.filePath) {
          return { success: false, data: null, message: 'Konversi dibatalkan.' }
        }

        const pdfDoc = await PDFDocument.create()
        for (const fp of payload.filePaths) {
          const imgBytes = readFileSync(fp)
          const ext = extname(fp).toLowerCase()
          const embedded =
            ext === '.png' ? await pdfDoc.embedPng(imgBytes) : await pdfDoc.embedJpg(imgBytes)

          const { width, height, margin } = getPageDimensionsPt(
            payload.pageSize,
            payload.orientation,
            embedded.width,
            embedded.height
          )
          const page = pdfDoc.addPage([width, height])

          const maxW = Math.max(1, width - margin * 2)
          const maxH = Math.max(1, height - margin * 2)
          const scale = Math.min(maxW / embedded.width, maxH / embedded.height)
          const drawW = embedded.width * scale
          const drawH = embedded.height * scale
          const x = (width - drawW) / 2
          const y = (height - drawH) / 2

          page.drawImage(embedded, { x, y, width: drawW, height: drawH })
        }

        const outBytes = await pdfDoc.save({ useObjectStreams: true })
        writeFileSync(saveRes.filePath, Buffer.from(outBytes))
        const outEntry = toRenamerEntry(saveRes.filePath)

        return {
          success: true,
          data: {
            outputPaths: [saveRes.filePath],
            outputFiles: [outEntry],
            totalPages: pdfDoc.getPageCount(),
            outputBytes: outBytes.length
          },
          message: `Berhasil mengonversi ${payload.filePaths.length} gambar menjadi 1 PDF.`
        }
      } catch (error) {
        return {
          success: false,
          data: null,
          message: error instanceof Error ? error.message : 'Gagal mengonversi gambar ke PDF.'
        }
      }
    }
  )

  ipcMain.handle(
    'pdf-toolkit:compress',
    async (_event, filePath: string): Promise<IpcResponse<PdfOperationResult>> => {
      try {
        const srcBytes = readFileSync(filePath)
        const baseName = basename(filePath, extname(filePath))

        const saveRes = await dialog.showSaveDialog({
          title: 'Simpan PDF Hasil Kompresi Ringan',
          defaultPath: `${baseName}-kompres.pdf`,
          filters: [{ name: 'PDF Document', extensions: ['pdf'] }]
        })
        if (saveRes.canceled || !saveRes.filePath) {
          return { success: false, data: null, message: 'Kompresi dibatalkan.' }
        }

        // Rebuild cleanly into a new PDFDocument to drop incremental history, unused objects & bloat
        const srcDoc = await PDFDocument.load(srcBytes, { ignoreEncryption: true })
        const cleanDoc = await PDFDocument.create()
        const copied = await cleanDoc.copyPages(srcDoc, srcDoc.getPageIndices())
        for (const page of copied) cleanDoc.addPage(page)

        const outBytes = await cleanDoc.save({
          useObjectStreams: true,
          addDefaultPage: false,
          objectsPerTick: 50
        })
        writeFileSync(saveRes.filePath, Buffer.from(outBytes))
        const outEntry = toRenamerEntry(saveRes.filePath)

        const savedPct =
          srcBytes.length > 0
            ? Math.max(0, Math.round(((srcBytes.length - outBytes.length) / srcBytes.length) * 100))
            : 0

        return {
          success: true,
          data: {
            outputPaths: [saveRes.filePath],
            outputFiles: [outEntry],
            totalPages: cleanDoc.getPageCount(),
            originalBytes: srcBytes.length,
            outputBytes: outBytes.length
          },
          message: `Optimasi PDF selesai (hemat ~${savedPct}%). Tersimpan di: ${saveRes.filePath}`
        }
      } catch (error) {
        return {
          success: false,
          data: null,
          message: error instanceof Error ? error.message : 'Gagal mengompres file PDF.'
        }
      }
    }
  )
}

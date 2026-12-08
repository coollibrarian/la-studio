import { app, dialog, ipcMain } from 'electron'
import { existsSync, mkdirSync, statSync, writeFileSync } from 'fs'
import { basename, extname, join } from 'path'
import { createWorker } from 'tesseract.js'
import type {
  ImageFileEntry,
  IpcResponse,
  OcrExtractedFields,
  OcrLanguage,
  OcrRecognizeResult
} from '../../shared/types'

function extractArchivalFields(rawText: string): OcrExtractedFields {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0)

  let documentNumber = ''
  let subject = ''
  let year: number | null = null

  // 1. Document Number (Nomor / No / Ref)
  for (const line of lines) {
    const numMatch = line.match(
      /(?:nomor|no\.?\s*surat|no\.?\s*sk|no\.|ref\.?)\s*[:=-]?\s*([A-Za-z0-9./_-]{3,45})/i
    )
    if (numMatch && numMatch[1]) {
      documentNumber = numMatch[1].trim()
      break
    }
  }

  // 2. Subject / Perihal / Tentang / Hal
  for (const line of lines) {
    const subjMatch = line.match(
      /(?:perihal|hal|tentang|subject|regarding|re)\s*[:=-]\s*(.{4,160})/i
    )
    if (subjMatch && subjMatch[1]) {
      subject = subjMatch[1].trim()
      break
    }
  }

  // Fallback subject: pick first meaningful non-header line
  if (!subject) {
    const candidate = lines.find(
      (l) =>
        l.length >= 12 &&
        !/^(pemerintah|kementerian|jalan|jl\.|telp|fax|email|website|http)/i.test(l)
    )
    if (candidate) {
      subject = candidate.slice(0, 140)
    } else if (lines[0]) {
      subject = lines[0].slice(0, 140)
    }
  }

  // 3. Year (1950 - 2035), prioritizing lines containing tanggal/date/tahun or Indonesian months
  const currentYear = new Date().getFullYear()
  const yearRegex = /\b(19[5-9]\d|20[0-3]\d)\b/g
  for (const line of lines) {
    if (
      /(?:tanggal|tgl|tahun|date|januari|februari|maret|april|mei|juni|juli|agustus|september|oktober|november|desember|january|february|march|may|june|july|august|october|december)/i.test(
        line
      )
    ) {
      const m = line.match(/\b(19[5-9]\d|20[0-3]\d)\b/)
      if (m) {
        year = Number.parseInt(m[1], 10)
        break
      }
    }
  }
  if (year === null) {
    const allYears = Array.from(rawText.matchAll(yearRegex)).map((m) => Number.parseInt(m[1], 10))
    const sensible = allYears.find((y) => y >= 1970 && y <= currentYear + 1)
    if (sensible) year = sensible
  }

  return {
    documentNumber,
    year,
    subject
  }
}

export function registerOcrIpc(): void {
  ipcMain.handle('ocr:pick-image', async (): Promise<IpcResponse<ImageFileEntry>> => {
    try {
      const res = await dialog.showOpenDialog({
        title: 'Pilih Gambar Hasil Scan untuk OCR (JPG / PNG / BMP / WEBP)',
        properties: ['openFile'],
        filters: [
          {
            name: 'Scan Image',
            extensions: ['jpg', 'jpeg', 'png', 'bmp', 'webp']
          }
        ]
      })
      if (res.canceled || res.filePaths.length === 0) {
        return { success: false, data: null, message: 'Pemilihan gambar dibatalkan.' }
      }
      const fp = res.filePaths[0]
      return {
        success: true,
        data: {
          filePath: fp,
          fileName: basename(fp),
          sizeBytes: statSync(fp).size,
          extension: extname(fp).toLowerCase()
        },
        message: 'Gambar siap dipindai OCR.'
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
    'ocr:recognize',
    async (
      event,
      payload: { filePath: string; language: OcrLanguage }
    ): Promise<IpcResponse<OcrRecognizeResult>> => {
      let worker: Awaited<ReturnType<typeof createWorker>> | null = null
      try {
        if (!payload.filePath || !existsSync(payload.filePath)) {
          return { success: false, data: null, message: 'File gambar tidak ditemukan.' }
        }

        const cacheDir = join(app.getPath('userData'), 'ocr-cache')
        if (!existsSync(cacheDir)) {
          mkdirSync(cacheDir, { recursive: true })
        }

        const lang = payload.language || 'ind'
        worker = await createWorker(lang, 1, {
          cachePath: cacheDir,
          logger: (m: { status?: string; progress?: number }) => {
            if (!event.sender.isDestroyed()) {
              event.sender.send('ocr:progress', {
                status: m.status ?? 'recognizing',
                progress: typeof m.progress === 'number' ? Math.round(m.progress * 100) : 0
              })
            }
          }
        })

        const ret = await worker.recognize(payload.filePath)
        const text = (ret.data.text ?? '').trim()
        const confidence = Math.round(ret.data.confidence ?? 0)
        const extractedFields = extractArchivalFields(text)
        const stat = statSync(payload.filePath)

        return {
          success: true,
          data: {
            filePath: payload.filePath,
            fileName: basename(payload.filePath),
            sizeBytes: stat.size,
            language: lang,
            text,
            confidence,
            extractedFields
          },
          message: `OCR selesai (${confidence}% akurasi).`
        }
      } catch (error) {
        return {
          success: false,
          data: null,
          message:
            error instanceof Error
              ? error.message
              : 'Gagal menjalankan OCR. Pastikan koneksi tersedia pada pemakaian pertama untuk mengunduh data bahasa ke cache lokal.'
        }
      } finally {
        if (worker) {
          try {
            await worker.terminate()
          } catch {
            // ignore cleanup errors
          }
        }
      }
    }
  )

  ipcMain.handle(
    'ocr:save-text',
    async (
      _event,
      payload: { text: string; defaultFileName: string }
    ): Promise<IpcResponse<{ filePath: string }>> => {
      try {
        const saveRes = await dialog.showSaveDialog({
          title: 'Simpan Hasil Teks OCR (.txt)',
          defaultPath: payload.defaultFileName || 'hasil-ocr.txt',
          filters: [{ name: 'Text File', extensions: ['txt'] }]
        })
        if (saveRes.canceled || !saveRes.filePath) {
          return { success: false, data: null, message: 'Penyimpanan dibatalkan.' }
        }
        writeFileSync(saveRes.filePath, payload.text, 'utf-8')
        return {
          success: true,
          data: { filePath: saveRes.filePath },
          message: `Teks OCR disimpan ke: ${saveRes.filePath}`
        }
      } catch (error) {
        return {
          success: false,
          data: null,
          message: error instanceof Error ? error.message : 'Gagal menyimpan teks OCR.'
        }
      }
    }
  )
}

import { app, BrowserWindow, dialog, ipcMain } from 'electron'
import { existsSync, unlinkSync, writeFileSync } from 'fs'
import { join } from 'path'
import type { IpcResponse, PdfExportPayload, PdfExportResult } from '../../shared/types'

export function registerPrintIpc(): void {
  ipcMain.handle(
    'system:export-pdf',
    async (_event, payload: PdfExportPayload): Promise<IpcResponse<PdfExportResult>> => {
      let printWindow: BrowserWindow | null = null
      let tempHtmlPath = ''
      try {
        const saveResult = await dialog.showSaveDialog({
          title: 'Simpan Dokumen PDF Siap Cetak',
          defaultPath: payload.defaultFileName || 'la-studio-cetak.pdf',
          filters: [{ name: 'PDF Document', extensions: ['pdf'] }]
        })

        if (saveResult.canceled || !saveResult.filePath) {
          return { success: false, data: null, message: 'Ekspor PDF dibatalkan.' }
        }

        // Write HTML to a temp file to avoid Chromium's ~2MB data: URL length limit
        tempHtmlPath = join(
          app.getPath('temp'),
          `la-studio-print-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.html`
        )
        writeFileSync(tempHtmlPath, payload.html, 'utf-8')

        printWindow = new BrowserWindow({
          show: false,
          width: 794,
          height: 1123,
          webPreferences: {
            sandbox: true,
            contextIsolation: true,
            nodeIntegration: false
          }
        })

        await printWindow.loadFile(tempHtmlPath)

        const pdfBuffer = await printWindow.webContents.printToPDF({
          printBackground: true,
          preferCSSPageSize: Boolean(payload.preferCssPageSize),
          pageSize: 'A4',
          landscape: Boolean(payload.landscape),
          margins: payload.zeroMargins
            ? { top: 0, bottom: 0, left: 0, right: 0 }
            : {
                top: 0.35,
                bottom: 0.35,
                left: 0.35,
                right: 0.35
              }
        })

        writeFileSync(saveResult.filePath, pdfBuffer)

        return {
          success: true,
          data: { filePath: saveResult.filePath },
          message: `PDF siap cetak berhasil disimpan di: ${saveResult.filePath}`
        }
      } catch (error) {
        return {
          success: false,
          data: null,
          message: error instanceof Error ? error.message : 'Gagal membuat file PDF.'
        }
      } finally {
        if (printWindow && !printWindow.isDestroyed()) {
          printWindow.close()
        }
        if (tempHtmlPath && existsSync(tempHtmlPath)) {
          try {
            unlinkSync(tempHtmlPath)
          } catch {
            // ignore temp cleanup failure
          }
        }
      }
    }
  )
}

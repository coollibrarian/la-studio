import { dialog, ipcMain } from 'electron'
import { writeFileSync } from 'fs'
import type {
  BatchBookSaveResult,
  BatchDuplicateMode,
  BatchIsbnLookupItem,
  BatchIsbnProgress,
  BookExportFormat,
  BookInput,
  BookRecord,
  BulkImportResult,
  ExportResult,
  IpcResponse,
  IsbnLookupResult
} from '../../shared/types'
import {
  bulkCreateBooks,
  bulkSaveBatchBooks,
  createBook,
  deleteBook,
  getExistingIsbnSet,
  listBooks,
  updateBook
} from '../db/books-repo'

function escapeCsvCell(value: string | number): string {
  const str = String(value ?? '')
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`
  }
  return str
}

function findMetaValue(
  fields: BookRecord['customMetadata'],
  aliases: string[]
): string {
  const lowerAliases = aliases.map((a) => a.toLowerCase())
  const found = fields.find((f) => lowerAliases.includes(f.key.toLowerCase()))
  return found ? found.value : ''
}

function buildSlimsCsv(books: BookRecord[]): string {
  // Compatible with SLiMS 9 Bulian Bibliography CSV import columns
  const headers = [
    'title',
    'gmd_name',
    'edition',
    'isbn_issn',
    'publisher_name',
    'publish_year',
    'collation',
    'series_title',
    'call_number',
    'language_name',
    'place_name',
    'classification',
    'notes',
    'image',
    'file_att',
    'authors',
    'subjects',
    'item_code'
  ]

  const mappedAliases = new Set([
    'edisi',
    'edition',
    'kolasi',
    'halaman',
    'jumlah halaman',
    'collation',
    'judul seri',
    'seri',
    'series',
    'bahasa',
    'language',
    'tempat terbit',
    'kota terbit',
    'kota',
    'place',
    'subjek',
    'topik',
    'subjects'
  ])

  const rows = books.map((book) => {
    const edition = findMetaValue(book.customMetadata, ['edisi', 'edition'])
    const collation = findMetaValue(book.customMetadata, [
      'kolasi',
      'halaman',
      'jumlah halaman',
      'collation'
    ])
    const seriesTitle = findMetaValue(book.customMetadata, ['judul seri', 'seri', 'series'])
    const language = findMetaValue(book.customMetadata, ['bahasa', 'language']) || 'Indonesia'
    const placeName = findMetaValue(book.customMetadata, [
      'tempat terbit',
      'kota terbit',
      'kota',
      'place'
    ])
    const subjects =
      book.subjects?.trim() || findMetaValue(book.customMetadata, ['subjek', 'topik', 'subjects'])

    const cartoParts: string[] = []
    if (book.gmd === 'Cartographic Material' && book.cartographicMeta) {
      if (book.cartographicMeta.sheetNumber) cartoParts.push(`NLP: ${book.cartographicMeta.sheetNumber}`)
      if (book.cartographicMeta.scale) cartoParts.push(`Skala: ${book.cartographicMeta.scale}`)
      if (book.cartographicMeta.projection) cartoParts.push(`Proyeksi: ${book.cartographicMeta.projection}`)
      if (book.cartographicMeta.region) cartoParts.push(`Wilayah: ${book.cartographicMeta.region}`)
      if (book.cartographicMeta.storageLocation)
        cartoParts.push(`Lokasi Peta: ${book.cartographicMeta.storageLocation}`)
    }

    const extraNotes = book.customMetadata
      .filter((f) => !mappedAliases.has(f.key.toLowerCase()) && f.value)
      .map((f) => `${f.key}: ${f.value}`)
      .join(' | ')

    const accessNote =
      book.accessStatus && book.accessStatus !== 'Umum' ? `Akses: ${book.accessStatus}` : ''

    const combinedNotes = [book.notes, cartoParts.join(' | '), accessNote, extraNotes]
      .filter(Boolean)
      .join(' — ')

    return [
      book.title,
      book.gmd || 'Text',
      edition,
      book.isbn,
      book.publisher,
      book.publishYear,
      collation,
      seriesTitle,
      book.callNumber,
      language,
      placeName,
      book.ddcClass,
      combinedNotes,
      '',
      '',
      book.author,
      subjects,
      book.barcode
    ]
      .map(escapeCsvCell)
      .join(',')
  })

  return [headers.join(','), ...rows].join('\r\n')
}

function buildExcelCsv(books: BookRecord[]): string {
  // Collect all unique custom metadata keys across books as dynamic extra columns
  const extraKeys: string[] = []
  const seenKeys = new Set<string>()
  for (const book of books) {
    for (const field of book.customMetadata) {
      const normalized = field.key.trim()
      if (normalized && !seenKeys.has(normalized.toLowerCase())) {
        seenKeys.add(normalized.toLowerCase())
        extraKeys.push(normalized)
      }
    }
  }

  const headers = [
    'No',
    'ISBN',
    'Judul Buku',
    'Pengarang',
    'Penerbit',
    'Tahun Terbit',
    'Klasifikasi DDC',
    'Nomor Panggil',
    'Kode Barcode',
    'Jumlah Eksemplar',
    'Catatan',
    ...extraKeys
  ]

  const rows = books.map((book, index) => {
    const extraValues = extraKeys.map((key) => {
      const match = book.customMetadata.find((f) => f.key.toLowerCase() === key.toLowerCase())
      return match ? match.value : ''
    })

    return [
      index + 1,
      book.isbn,
      book.title,
      book.author,
      book.publisher,
      book.publishYear,
      book.ddcClass,
      book.callNumber,
      book.barcode,
      book.copies,
      book.notes,
      ...extraValues
    ]
      .map(escapeCsvCell)
      .join(',')
  })

  // Add UTF-8 BOM so Microsoft Excel opens Indonesian characters cleanly
  return '\uFEFF' + [headers.join(','), ...rows].join('\r\n')
}

function buildInlisLiteCsv(books: BookRecord[]): string {
  // Compatible with INLISLite v3 Excel/CSV Bibliography & Item import
  const headers = [
    'Nomor Induk',
    'Barcode',
    'Judul',
    'Pengarang',
    'Penerbit',
    'Tempat Terbit',
    'Tahun Terbit',
    'Edisi',
    'Deskripsi Fisik',
    'ISBN',
    'Nomor Klasifikasi',
    'Nomor Panggil',
    'Subjek',
    'Bahasa',
    'Jumlah Eksemplar',
    'Catatan'
  ]

  const rows = books.map((book, idx) => {
    const place = findMetaValue(book.customMetadata, ['tempat terbit', 'kota terbit', 'kota', 'place'])
    const edition = findMetaValue(book.customMetadata, ['edisi', 'edition'])
    const collation = findMetaValue(book.customMetadata, ['kolasi', 'halaman', 'collation'])
    const subject = findMetaValue(book.customMetadata, ['subjek', 'topik', 'subjects'])
    const language = findMetaValue(book.customMetadata, ['bahasa', 'language']) || 'ind'
    const barcode = book.barcode || `B${String(idx + 1).padStart(5, '0')}`

    return [
      barcode,
      barcode,
      book.title,
      book.author,
      book.publisher,
      place,
      book.publishYear,
      edition,
      collation,
      book.isbn,
      book.ddcClass,
      book.callNumber,
      subject,
      language,
      book.copies,
      book.notes
    ]
      .map(escapeCsvCell)
      .join(',')
  })

  return '\uFEFF' + [headers.join(','), ...rows].join('\r\n')
}

function buildMarc21Mrk(books: BookRecord[]): string {
  // Standard MARC21 mnemonic text (.mrk) compatible with MarcEdit, Koha & INLISLite
  return books
    .map((book) => {
      const place =
        findMetaValue(book.customMetadata, ['tempat terbit', 'kota terbit', 'kota', 'place']) ||
        '[S.l.]'
      const edition = findMetaValue(book.customMetadata, ['edisi', 'edition'])
      const collation = findMetaValue(book.customMetadata, ['kolasi', 'halaman', 'collation'])
      const subjectRaw =
        book.subjects?.trim() || findMetaValue(book.customMetadata, ['subjek', 'topik', 'subjects'])
      const subjectList = subjectRaw
        .split(/[;,]/)
        .map((s) => s.trim())
        .filter(Boolean)

      const isCarto = book.gmd === 'Cartographic Material'
      const lines: string[] = [
        isCarto ? '=LDR  00000nem a2200000 a 4500' : '=LDR  00000nam a2200000 a 4500'
      ]
      if (book.isbn) lines.push(`=020  \\\\$a${book.isbn}`)
      if (isCarto && book.cartographicMeta?.scale) {
        const cleanScale = book.cartographicMeta.scale.replace(/^1\s*:\s*/i, '').replace(/[.,\s]/g, '')
        if (cleanScale) lines.push(`=034  1\\$aa$b${cleanScale}`)
      }
      if (book.ddcClass) lines.push(`=082  04$a${book.ddcClass}$223`)
      if (book.callNumber) lines.push(`=090  \\\\$a${book.callNumber}`)
      if (book.author) lines.push(`=100  1\\$a${book.author}.`)
      lines.push(
        `=245  10$a${book.title}${isCarto ? ' $h[cartographic material]' : ''}${book.author ? ` /$c${book.author}.` : '.'}`
      )
      if (edition) lines.push(`=250  \\\\$a${edition}.`)
      if (isCarto && book.cartographicMeta) {
        const { scale, projection, region, sheetNumber } = book.cartographicMeta
        const m255 = [
          scale ? `$aSkala ${scale}` : '',
          projection ? `$b${projection}` : '',
          region ? `$c(${region})` : ''
        ]
          .filter(Boolean)
          .join(' ; ')
        if (m255) lines.push(`=255  \\\\${m255}.`)
        if (sheetNumber) lines.push(`=500  \\\\$aNomor Lembar Peta (NLP): ${sheetNumber}.`)
      }
      if (book.publisher || book.publishYear) {
        lines.push(
          `=264  \\1$a${place} :$b${book.publisher || '[s.n.]'},$c${book.publishYear || '[n.d.]'}.`
        )
      }
      if (collation) lines.push(`=300  \\\\$a${collation}`)
      if (book.notes) lines.push(`=500  \\\\$a${book.notes}`)
      if (book.accessStatus && book.accessStatus !== 'Umum') {
        lines.push(`=506  \\\\$aStatus akses koleksi: ${book.accessStatus}.`)
      }
      for (const subj of subjectList) {
        lines.push(`=650  \\0$a${subj}.`)
      }
      if (book.barcode) {
        lines.push(`=952  \\\\$p${book.barcode}$o${book.callNumber || book.ddcClass}$t${book.copies}`)
      }
      return lines.join('\r\n')
    })
    .join('\r\n\r\n')
}

interface GoogleBooksResponse {
  items?: Array<{
    volumeInfo?: {
      title?: string
      authors?: string[]
      publisher?: string
      publishedDate?: string
    }
  }>
}

interface OpenLibraryBookEntry {
  title?: string
  authors?: Array<{ name?: string }>
  publishers?: Array<{ name?: string }>
  publish_date?: string
}

function extractYear(rawDate?: string): string {
  if (!rawDate) return ''
  const match = rawDate.match(/\b(19|20)\d{2}\b/)
  return match ? match[0] : ''
}

async function fetchWithTimeout(url: string, timeoutMs = 8000): Promise<Response> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    return await fetch(url, { signal: controller.signal })
  } finally {
    clearTimeout(timer)
  }
}

async function lookupIsbnOnline(rawIsbn: string): Promise<IsbnLookupResult | null> {
  const cleanIsbn = rawIsbn.replace(/[^0-9Xx]/g, '').toUpperCase()
  if (cleanIsbn.length !== 10 && cleanIsbn.length !== 13) {
    throw new Error('Format ISBN harus 10 atau 13 digit angka.')
  }

  // 1. Try Google Books first (stronger coverage for Indonesian books)
  try {
    const gbRes = await fetchWithTimeout(
      `https://www.googleapis.com/books/v1/volumes?q=isbn:${encodeURIComponent(cleanIsbn)}`
    )
    if (gbRes.ok) {
      const gbData = (await gbRes.json()) as GoogleBooksResponse
      const info = gbData.items?.[0]?.volumeInfo
      if (info?.title) {
        return {
          isbn: cleanIsbn,
          title: info.title,
          author: (info.authors ?? []).join('; '),
          publisher: info.publisher ?? '',
          publishYear: extractYear(info.publishedDate),
          source: 'Google Books'
        }
      }
    }
  } catch {
    // Fall through to OpenLibrary
  }

  // 2. Fallback to OpenLibrary Books API
  const olRes = await fetchWithTimeout(
    `https://openlibrary.org/api/books?bibkeys=ISBN:${encodeURIComponent(cleanIsbn)}&format=json&jscmd=data`
  )
  if (olRes.ok) {
    const olData = (await olRes.json()) as Record<string, OpenLibraryBookEntry>
    const entry = olData[`ISBN:${cleanIsbn}`]
    if (entry?.title) {
      return {
        isbn: cleanIsbn,
        title: entry.title,
        author: (entry.authors ?? [])
          .map((a) => a.name)
          .filter((n): n is string => Boolean(n))
          .join('; '),
        publisher: entry.publishers?.[0]?.name ?? '',
        publishYear: extractYear(entry.publish_date),
        source: 'OpenLibrary'
      }
    }
  }

  return null
}

export function registerLibraryIpc(): void {
  ipcMain.handle(
    'library:books:list',
    async (_event, searchQuery?: string): Promise<IpcResponse<BookRecord[]>> => {
      try {
        const books = listBooks(searchQuery ?? '')
        return { success: true, data: books, message: 'Daftar buku berhasil dimuat.' }
      } catch (error) {
        return {
          success: false,
          data: null,
          message: error instanceof Error ? error.message : 'Gagal memuat daftar buku.'
        }
      }
    }
  )

  ipcMain.handle(
    'library:books:create',
    async (_event, input: BookInput): Promise<IpcResponse<BookRecord>> => {
      try {
        if (!input.title.trim()) {
          return { success: false, data: null, message: 'Judul buku wajib diisi.' }
        }
        const created = createBook(input)
        return { success: true, data: created, message: 'Buku berhasil ditambahkan ke katalog.' }
      } catch (error) {
        return {
          success: false,
          data: null,
          message: error instanceof Error ? error.message : 'Gagal menyimpan buku.'
        }
      }
    }
  )

  ipcMain.handle(
    'library:books:update',
    async (_event, id: number, input: BookInput): Promise<IpcResponse<BookRecord>> => {
      try {
        if (!input.title.trim()) {
          return { success: false, data: null, message: 'Judul buku wajib diisi.' }
        }
        const updated = updateBook(id, input)
        return { success: true, data: updated, message: 'Data buku berhasil diperbarui.' }
      } catch (error) {
        return {
          success: false,
          data: null,
          message: error instanceof Error ? error.message : 'Gagal memperbarui buku.'
        }
      }
    }
  )

  ipcMain.handle(
    'library:books:delete',
    async (_event, id: number): Promise<IpcResponse<null>> => {
      try {
        deleteBook(id)
        return { success: true, data: null, message: 'Buku berhasil dihapus.' }
      } catch (error) {
        return {
          success: false,
          data: null,
          message: error instanceof Error ? error.message : 'Gagal menghapus buku.'
        }
      }
    }
  )

  ipcMain.handle(
    'library:books:lookup-isbn',
    async (_event, rawIsbn: string): Promise<IpcResponse<IsbnLookupResult>> => {
      try {
        const result = await lookupIsbnOnline(rawIsbn)
        if (!result) {
          return {
            success: false,
            data: null,
            message: 'Data buku untuk ISBN tersebut tidak ditemukan. Silakan isi manual.'
          }
        }
        return {
          success: true,
          data: result,
          message: `Data buku ditemukan dari ${result.source}.`
        }
      } catch (error) {
        const msg =
          error instanceof Error && error.message.includes('Format ISBN')
            ? error.message
            : 'Tidak dapat terhubung ke layanan ISBN (sedang offline). Silakan isi data secara manual.'
        return {
          success: false,
          data: null,
          message: msg
        }
      }
    }
  )

  ipcMain.handle(
    'library:books:export',
    async (_event, format: BookExportFormat): Promise<IpcResponse<ExportResult>> => {
      try {
        const books = listBooks()
        if (books.length === 0) {
          return {
            success: false,
            data: null,
            message: 'Belum ada data buku di katalog untuk diekspor.'
          }
        }

        const dateStamp = new Date().toISOString().slice(0, 10)
        const isMarc = format === 'marc21-mrk'
        const defaultName =
          format === 'slims-csv'
            ? `la-studio-slims-import-${dateStamp}.csv`
            : format === 'inlislite-csv'
              ? `la-studio-inlislite-import-${dateStamp}.csv`
              : format === 'marc21-mrk'
                ? `la-studio-marc21-${dateStamp}.mrk`
                : `la-studio-katalog-excel-${dateStamp}.csv`

        const dialogTitle =
          format === 'slims-csv'
            ? 'Simpan CSV Format SLiMS'
            : format === 'inlislite-csv'
              ? 'Simpan CSV Format INLISLite'
              : format === 'marc21-mrk'
                ? 'Simpan Format MARC21 (.mrk)'
                : 'Simpan Daftar Katalog (Excel CSV)'

        const saveResult = await dialog.showSaveDialog({
          title: dialogTitle,
          defaultPath: defaultName,
          filters: isMarc
            ? [{ name: 'MARC21 Mnemonic (.mrk)', extensions: ['mrk', 'txt'] }]
            : [{ name: 'CSV File', extensions: ['csv'] }]
        })

        if (saveResult.canceled || !saveResult.filePath) {
          return { success: false, data: null, message: 'Ekspor dibatalkan.' }
        }

        const content =
          format === 'slims-csv'
            ? buildSlimsCsv(books)
            : format === 'inlislite-csv'
              ? buildInlisLiteCsv(books)
              : format === 'marc21-mrk'
                ? buildMarc21Mrk(books)
                : buildExcelCsv(books)
        writeFileSync(saveResult.filePath, content, 'utf-8')

        return {
          success: true,
          data: { filePath: saveResult.filePath, rowCount: books.length },
          message: `Berhasil mengekspor ${books.length} data buku.`
        }
      } catch (error) {
        return {
          success: false,
          data: null,
          message: error instanceof Error ? error.message : 'Gagal mengekspor data buku.'
        }
      }
    }
  )

  ipcMain.handle(
    'library:books:bulk-import',
    async (
      _event,
      payload: { items: BookInput[]; skipDuplicates: boolean }
    ): Promise<IpcResponse<BulkImportResult>> => {
      try {
        if (!Array.isArray(payload.items) || payload.items.length === 0) {
          return {
            success: false,
            data: null,
            message: 'Tidak ada baris buku valid untuk diimpor.'
          }
        }
        const result = bulkCreateBooks(payload.items, payload.skipDuplicates)
        const parts = [`Berhasil mengimpor ${result.importedCount} buku.`]
        if (result.skippedDuplicates > 0) {
          parts.push(`${result.skippedDuplicates} duplikat ISBN dilewati.`)
        }
        if (result.invalidCount > 0) {
          parts.push(`${result.invalidCount} baris tanpa judul dilewati.`)
        }
        return {
          success: true,
          data: result,
          message: parts.join(' ')
        }
      } catch (error) {
        return {
          success: false,
          data: null,
          message: error instanceof Error ? error.message : 'Gagal mengimpor data buku.'
        }
      }
    }
  )

  ipcMain.handle(
    'library:books:download-template',
    async (): Promise<IpcResponse<ExportResult>> => {
      try {
        const saveResult = await dialog.showSaveDialog({
          title: 'Simpan Template CSV Katalog Buku',
          defaultPath: 'template-impor-katalog-buku.csv',
          filters: [{ name: 'CSV File', extensions: ['csv'] }]
        })

        if (saveResult.canceled || !saveResult.filePath) {
          return { success: false, data: null, message: 'Unduh template dibatalkan.' }
        }

        const headers = [
          'ISBN',
          'Judul Buku',
          'Pengarang',
          'Penerbit',
          'Tahun Terbit',
          'Klasifikasi DDC',
          'Nomor Panggil',
          'Kode Barcode',
          'Jumlah Eksemplar',
          'Catatan'
        ]
        const sampleRows = [
          [
            '9786022916628',
            'Laskar Pelangi',
            'Andrea Hirata',
            'Bentang Pustaka',
            '2005',
            '813',
            '813 HIR l',
            'B00001',
            '2',
            'Contoh baris — silakan ganti dengan data koleksi'
          ],
          [
            '9789792248616',
            'Pengantar Ilmu Perpustakaan',
            'Sulistyo Basuki',
            'Gramedia Pustaka Utama',
            '1991',
            '020',
            '020 BAS p',
            'B00002',
            '1',
            'Referensi perpustakaan'
          ]
        ]

        const csvContent =
          '\uFEFF' +
          [
            headers.map(escapeCsvCell).join(','),
            ...sampleRows.map((r) => r.map(escapeCsvCell).join(','))
          ].join('\r\n')

        writeFileSync(saveResult.filePath, csvContent, 'utf-8')
        return {
          success: true,
          data: { filePath: saveResult.filePath, rowCount: sampleRows.length },
          message: 'Template CSV Katalog Buku berhasil disimpan.'
        }
      } catch (error) {
        return {
          success: false,
          data: null,
          message: error instanceof Error ? error.message : 'Gagal menyimpan template CSV.'
        }
      }
    }
  )

  ipcMain.handle(
    'library:books:batch-lookup-isbn',
    async (event, rawIsbns: string[]): Promise<IpcResponse<BatchIsbnLookupItem[]>> => {
      try {
        const cleanedList = Array.from(
          new Set(
            rawIsbns
              .map((raw) => raw.replace(/[^0-9Xx]/g, '').toUpperCase())
              .filter((isbn) => isbn.length > 0)
          )
        )

        if (cleanedList.length === 0) {
          return { success: false, data: null, message: 'Tidak ada ISBN yang dimasukkan.' }
        }

        const existingIsbns = getExistingIsbnSet()
        const results: BatchIsbnLookupItem[] = []
        const delayMs = 220

        for (let idx = 0; idx < cleanedList.length; idx += 1) {
          const isbn = cleanedList[idx]
          let item: BatchIsbnLookupItem

          try {
            const found = await lookupIsbnOnline(isbn)
            if (found) {
              item = {
                isbn: found.isbn,
                found: true,
                title: found.title,
                author: found.author,
                publisher: found.publisher,
                publishYear: found.publishYear,
                source: found.source,
                existsInCatalog: existingIsbns.has(found.isbn),
                message: `Ditemukan (${found.source})`
              }
            } else {
              item = {
                isbn,
                found: false,
                title: '',
                author: '',
                publisher: '',
                publishYear: '',
                source: 'Manual',
                existsInCatalog: existingIsbns.has(isbn),
                message: 'Tidak ditemukan — lengkapi manual'
              }
            }
          } catch (error) {
            const msg =
              error instanceof Error && error.message.includes('Format ISBN')
                ? error.message
                : 'Offline / gagal koneksi — lengkapi manual'
            item = {
              isbn,
              found: false,
              title: '',
              author: '',
              publisher: '',
              publishYear: '',
              source: 'Manual',
              existsInCatalog: existingIsbns.has(isbn),
              message: msg
            }
          }

          results.push(item)

          const progressPayload: BatchIsbnProgress = {
            completed: idx + 1,
            total: cleanedList.length,
            currentIsbn: isbn,
            item
          }
          if (!event.sender.isDestroyed()) {
            event.sender.send('library:batch-isbn-progress', progressPayload)
          }

          if (idx < cleanedList.length - 1) {
            await new Promise((resolve) => setTimeout(resolve, delayMs))
          }
        }

        const foundCount = results.filter((r) => r.found).length
        return {
          success: true,
          data: results,
          message: `Pencarian selesai: ${foundCount} dari ${results.length} ISBN ditemukan.`
        }
      } catch (error) {
        return {
          success: false,
          data: null,
          message: error instanceof Error ? error.message : 'Gagal menjalankan batch ISBN lookup.'
        }
      }
    }
  )

  ipcMain.handle(
    'library:books:batch-save',
    async (
      _event,
      payload: { items: BookInput[]; duplicateMode: BatchDuplicateMode }
    ): Promise<IpcResponse<BatchBookSaveResult>> => {
      try {
        if (!Array.isArray(payload.items) || payload.items.length === 0) {
          return { success: false, data: null, message: 'Tidak ada data buku untuk disimpan.' }
        }
        const res = bulkSaveBatchBooks(payload.items, payload.duplicateMode)
        const parts: string[] = []
        if (res.insertedCount > 0) parts.push(`${res.insertedCount} buku baru ditambahkan`)
        if (res.incrementedCount > 0)
          parts.push(`${res.incrementedCount} buku duplikat ditambah eksemplarnya`)
        if (res.skippedCount > 0) parts.push(`${res.skippedCount} duplikat dilewati`)
        if (res.invalidCount > 0) parts.push(`${res.invalidCount} baris tanpa judul dilewati`)
        return {
          success: true,
          data: res,
          message: parts.length > 0 ? `${parts.join(', ')}.` : 'Tidak ada perubahan tersimpan.'
        }
      } catch (error) {
        return {
          success: false,
          data: null,
          message: error instanceof Error ? error.message : 'Gagal menyimpan batch buku.'
        }
      }
    }
  )
}

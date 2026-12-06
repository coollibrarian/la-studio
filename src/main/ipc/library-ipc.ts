import { dialog, ipcMain } from 'electron'
import { writeFileSync } from 'fs'
import type {
  BookExportFormat,
  BookInput,
  BookRecord,
  ExportResult,
  IpcResponse,
  IsbnLookupResult
} from '../../shared/types'
import { createBook, deleteBook, listBooks, updateBook } from '../db/books-repo'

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
    const subjects = findMetaValue(book.customMetadata, ['subjek', 'topik', 'subjects'])

    const extraNotes = book.customMetadata
      .filter((f) => !mappedAliases.has(f.key.toLowerCase()) && f.value)
      .map((f) => `${f.key}: ${f.value}`)
      .join(' | ')

    const combinedNotes = [book.notes, extraNotes].filter(Boolean).join(' — ')

    return [
      book.title,
      'Text',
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
        const defaultName =
          format === 'slims-csv'
            ? `la-studio-slims-import-${dateStamp}.csv`
            : `la-studio-katalog-excel-${dateStamp}.csv`

        const saveResult = await dialog.showSaveDialog({
          title:
            format === 'slims-csv' ? 'Simpan CSV Format SLiMS' : 'Simpan Daftar Katalog (Excel CSV)',
          defaultPath: defaultName,
          filters: [{ name: 'CSV File', extensions: ['csv'] }]
        })

        if (saveResult.canceled || !saveResult.filePath) {
          return { success: false, data: null, message: 'Ekspor dibatalkan.' }
        }

        const content = format === 'slims-csv' ? buildSlimsCsv(books) : buildExcelCsv(books)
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
}

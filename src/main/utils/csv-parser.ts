export interface ParsedCsvResult {
  delimiter: ',' | ';'
  headers: string[]
  rows: string[][]
}

function detectDelimiter(text: string): ',' | ';' {
  const firstLineEnd = text.search(/\r?\n/)
  const firstLine = firstLineEnd === -1 ? text : text.slice(0, firstLineEnd)

  let inQuotes = false
  let commas = 0
  let semicolons = 0

  for (let i = 0; i < firstLine.length; i += 1) {
    const ch = firstLine[i]
    if (ch === '"') {
      if (inQuotes && firstLine[i + 1] === '"') {
        i += 1
      } else {
        inQuotes = !inQuotes
      }
    } else if (!inQuotes) {
      if (ch === ',') commas += 1
      else if (ch === ';') semicolons += 1
    }
  }

  return semicolons > commas ? ';' : ','
}

export function parseCsvText(rawText: string): ParsedCsvResult {
  // Strip UTF-8 BOM if present
  const cleanText = rawText.charCodeAt(0) === 0xfeff ? rawText.slice(1) : rawText
  const delimiter = detectDelimiter(cleanText)

  const allRows: string[][] = []
  let currentRow: string[] = []
  let currentCell = ''
  let inQuotes = false

  for (let i = 0; i < cleanText.length; i += 1) {
    const ch = cleanText[i]

    if (inQuotes) {
      if (ch === '"') {
        if (cleanText[i + 1] === '"') {
          currentCell += '"'
          i += 1
        } else {
          inQuotes = false
        }
      } else {
        currentCell += ch
      }
      continue
    }

    if (ch === '"') {
      inQuotes = true
    } else if (ch === delimiter) {
      currentRow.push(currentCell.trim())
      currentCell = ''
    } else if (ch === '\r') {
      if (cleanText[i + 1] === '\n') {
        i += 1
      }
      currentRow.push(currentCell.trim())
      allRows.push(currentRow)
      currentRow = []
      currentCell = ''
    } else if (ch === '\n') {
      currentRow.push(currentCell.trim())
      allRows.push(currentRow)
      currentRow = []
      currentCell = ''
    } else {
      currentCell += ch
    }
  }

  // Flush final cell/row
  if (currentCell.length > 0 || currentRow.length > 0) {
    currentRow.push(currentCell.trim())
    allRows.push(currentRow)
  }

  // Filter out completely empty rows
  const nonEmptyRows = allRows.filter((row) => row.some((cell) => cell.length > 0))
  if (nonEmptyRows.length === 0) {
    return { delimiter, headers: [], rows: [] }
  }

  const headers = nonEmptyRows[0].map((h, idx) => h || `Kolom ${idx + 1}`)
  const dataRows = nonEmptyRows.slice(1).map((row) => {
    const normalized = new Array<string>(headers.length).fill('')
    for (let i = 0; i < headers.length; i += 1) {
      normalized[i] = row[i] ?? ''
    }
    return normalized
  })

  return {
    delimiter,
    headers,
    rows: dataRows
  }
}

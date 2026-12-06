// Pure TypeScript Code-39 SVG Barcode generator (scannable by standard library barcode scanners)

const CODE39_PATTERNS: Record<string, string> = {
  '0': 'nnnwwnwnn',
  '1': 'wnnwnnnnw',
  '2': 'nnwwnnnnw',
  '3': 'wnwwnnnnn',
  '4': 'nnnwwnnnw',
  '5': 'wnnwwnnnn',
  '6': 'nnwwwnnnn',
  '7': 'nnnwnnwnw',
  '8': 'wnnwnnwnn',
  '9': 'nnwwnnwnn',
  A: 'wnnnnwnnw',
  B: 'nnwnnwnnw',
  C: 'wnwnnwnnn',
  D: 'nnnnwwnnw',
  E: 'wnnnwwnnn',
  F: 'nnwnwwnnn',
  G: 'nnnnnwwnw',
  H: 'wnnnnwwnn',
  I: 'nnwnnwwnn',
  J: 'nnnnwwwnn',
  K: 'wnnnnnnww',
  L: 'nnwnnnnww',
  M: 'wnwnnnnwn',
  N: 'nnnnwnnww',
  O: 'wnnnwnnwn',
  P: 'nnwnwnnwn',
  Q: 'nnnnnnwww',
  R: 'wnnnnnwwn',
  S: 'nnwnnnwwn',
  T: 'nnnnwnwwn',
  U: 'wwnnnnnnw',
  V: 'nwwnnnnnw',
  W: 'wwwnnnnnn',
  X: 'nwnnwnnnw',
  Y: 'wwnnwnnnn',
  Z: 'nwwnwnnnn',
  '-': 'nwnnnnwnw',
  '.': 'wwnnnnwnn',
  ' ': 'nwwnnnwnn',
  $: 'nwnwnwnnn',
  '/': 'nwnwnnnwn',
  '+': 'nwnnnwnwn',
  '%': 'nnnwnwnwn',
  '*': 'nwnnwnwnn'
}

export function sanitizeCode39Value(raw: string): string {
  const upper = raw.trim().toUpperCase()
  const filtered = upper
    .split('')
    .filter((ch) => ch !== '*' && Boolean(CODE39_PATTERNS[ch]))
    .join('')
  return filtered || 'B00001'
}

export function buildCode39SvgString(
  rawValue: string,
  options?: { height?: number; narrowWidth?: number }
): string {
  const value = sanitizeCode39Value(rawValue)
  const encoded = `*${value}*`
  const height = options?.height ?? 38
  const narrow = options?.narrowWidth ?? 1.5
  const wide = narrow * 2.5
  const quietZone = narrow * 8

  let cursor = quietZone
  const rects: string[] = []

  for (let i = 0; i < encoded.length; i += 1) {
    const pattern = CODE39_PATTERNS[encoded[i]]
    if (!pattern) continue

    for (let j = 0; j < pattern.length; j += 1) {
      const width = pattern[j] === 'w' ? wide : narrow
      const isBar = j % 2 === 0
      if (isBar) {
        rects.push(
          `<rect x="${cursor.toFixed(2)}" y="0" width="${width.toFixed(2)}" height="${height}" fill="#000000" />`
        )
      }
      cursor += width
    }
    // Inter-character narrow gap
    cursor += narrow
  }

  const totalWidth = cursor + quietZone

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${totalWidth.toFixed(2)} ${height}" width="100%" height="${height}" preserveAspectRatio="xMidYMid meet">${rects.join('')}</svg>`
}

// Pure TypeScript ISO/IEC 18004 QR Code (Byte Mode, Error Correction Level L, Versions 1–10)
// 100% offline, zero external dependencies, outputs crisp inline SVG for PDF & UI previews.

const GF_EXP = new Uint8Array(512)
const GF_LOG = new Uint8Array(256)

;(function initGaloisField() {
  let x = 1
  for (let i = 0; i < 255; i += 1) {
    GF_EXP[i] = x
    GF_LOG[x] = i
    x <<= 1
    if (x & 0x100) x ^= 0x11d
  }
  for (let i = 255; i < 512; i += 1) {
    GF_EXP[i] = GF_EXP[i - 255]
  }
})()

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0
  return GF_EXP[GF_LOG[a] + GF_LOG[b]]
}

function rsGeneratorPoly(degree: number): number[] {
  let poly = [1]
  for (let i = 0; i < degree; i += 1) {
    const next = new Array<number>(poly.length + 1).fill(0)
    const factor = GF_EXP[i]
    for (let j = 0; j < poly.length; j += 1) {
      next[j] ^= poly[j]
      next[j + 1] ^= gfMul(poly[j], factor)
    }
    poly = next
  }
  return poly
}

function rsRemainder(data: number[], ecLen: number): number[] {
  const gen = rsGeneratorPoly(ecLen)
  const buf = new Array<number>(data.length + ecLen).fill(0)
  for (let i = 0; i < data.length; i += 1) buf[i] = data[i]

  for (let i = 0; i < data.length; i += 1) {
    const coef = buf[i]
    if (coef !== 0) {
      for (let j = 1; j < gen.length; j += 1) {
        buf[i + j] ^= gfMul(gen[j], coef)
      }
    }
  }
  return buf.slice(data.length)
}

interface VersionSpec {
  version: number
  size: number
  dataCodewords: number
  ecPerBlock: number
  blocksGroup1: number
  dataPerBlock1: number
  blocksGroup2: number
  dataPerBlock2: number
  alignCenters: number[]
}

// Error Correction Level L specs for QR Versions 1–10
const VERSION_SPECS: VersionSpec[] = [
  { version: 1, size: 21, dataCodewords: 19, ecPerBlock: 7, blocksGroup1: 1, dataPerBlock1: 19, blocksGroup2: 0, dataPerBlock2: 0, alignCenters: [] },
  { version: 2, size: 25, dataCodewords: 34, ecPerBlock: 10, blocksGroup1: 1, dataPerBlock1: 34, blocksGroup2: 0, dataPerBlock2: 0, alignCenters: [6, 18] },
  { version: 3, size: 29, dataCodewords: 55, ecPerBlock: 15, blocksGroup1: 1, dataPerBlock1: 55, blocksGroup2: 0, dataPerBlock2: 0, alignCenters: [6, 22] },
  { version: 4, size: 33, dataCodewords: 80, ecPerBlock: 20, blocksGroup1: 1, dataPerBlock1: 80, blocksGroup2: 0, dataPerBlock2: 0, alignCenters: [6, 26] },
  { version: 5, size: 37, dataCodewords: 108, ecPerBlock: 26, blocksGroup1: 1, dataPerBlock1: 108, blocksGroup2: 0, dataPerBlock2: 0, alignCenters: [6, 30] },
  { version: 6, size: 41, dataCodewords: 136, ecPerBlock: 18, blocksGroup1: 2, dataPerBlock1: 68, blocksGroup2: 0, dataPerBlock2: 0, alignCenters: [6, 34] },
  { version: 7, size: 45, dataCodewords: 156, ecPerBlock: 20, blocksGroup1: 2, dataPerBlock1: 78, blocksGroup2: 0, dataPerBlock2: 0, alignCenters: [6, 22, 38] },
  { version: 8, size: 49, dataCodewords: 194, ecPerBlock: 24, blocksGroup1: 2, dataPerBlock1: 97, blocksGroup2: 0, dataPerBlock2: 0, alignCenters: [6, 24, 42] },
  { version: 9, size: 53, dataCodewords: 232, ecPerBlock: 30, blocksGroup1: 2, dataPerBlock1: 116, blocksGroup2: 0, dataPerBlock2: 0, alignCenters: [6, 26, 46] },
  { version: 10, size: 57, dataCodewords: 274, ecPerBlock: 18, blocksGroup1: 2, dataPerBlock1: 68, blocksGroup2: 2, dataPerBlock2: 69, alignCenters: [6, 28, 50] }
]

// Precomputed 15-bit BCH format info for EC Level L (01) and Mask 0..7
const FORMAT_BITS_L = [
  0x77c4, 0x72f3, 0x7daa, 0x789d, 0x662f, 0x6318, 0x6c41, 0x6976
]

// Precomputed 18-bit version info for versions 7..10
const VERSION_INFO_BITS: Record<number, number> = {
  7: 0x07c94,
  8: 0x085bc,
  9: 0x09a99,
  10: 0x0a4d3
}

function encodeQrMatrix(text: string): boolean[][] {
  const bytes = Array.from(new TextEncoder().encode(text))
  // Pick smallest version that fits byte payload (+ 2 or 3 bytes overhead)
  let spec = VERSION_SPECS[VERSION_SPECS.length - 1]
  for (const candidate of VERSION_SPECS) {
    const countBits = candidate.version >= 10 ? 16 : 8
    const totalBitsNeeded = 4 + countBits + bytes.length * 8
    if (Math.ceil(totalBitsNeeded / 8) <= candidate.dataCodewords) {
      spec = candidate
      break
    }
  }

  // Clamp payload if extremely long
  const countBits = spec.version >= 10 ? 16 : 8
  const maxBytes = Math.floor((spec.dataCodewords * 8 - 4 - countBits) / 8)
  const payload = bytes.slice(0, Math.max(0, maxBytes))

  // Build bitstream: Mode 0100 (Byte), Char count, Data, Terminator, Pad
  const bits: number[] = []
  const pushBits = (val: number, len: number): void => {
    for (let i = len - 1; i >= 0; i -= 1) {
      bits.push((val >>> i) & 1)
    }
  }

  pushBits(0b0100, 4)
  pushBits(payload.length, countBits)
  for (const b of payload) pushBits(b, 8)

  const maxDataBits = spec.dataCodewords * 8
  const termLen = Math.min(4, maxDataBits - bits.length)
  pushBits(0, termLen)
  while (bits.length % 8 !== 0) bits.push(0)

  const dataCodewords: number[] = []
  for (let i = 0; i < bits.length; i += 8) {
    let byte = 0
    for (let j = 0; j < 8; j += 1) byte = (byte << 1) | bits[i + j]
    dataCodewords.push(byte)
  }

  const padBytes = [0xec, 0x11]
  let padIdx = 0
  while (dataCodewords.length < spec.dataCodewords) {
    dataCodewords.push(padBytes[padIdx % 2])
    padIdx += 1
  }

  // Split into RS blocks and interleave
  const dataBlocks: number[][] = []
  const ecBlocks: number[][] = []
  let offset = 0

  for (let i = 0; i < spec.blocksGroup1; i += 1) {
    const block = dataCodewords.slice(offset, offset + spec.dataPerBlock1)
    offset += spec.dataPerBlock1
    dataBlocks.push(block)
    ecBlocks.push(rsRemainder(block, spec.ecPerBlock))
  }
  for (let i = 0; i < spec.blocksGroup2; i += 1) {
    const block = dataCodewords.slice(offset, offset + spec.dataPerBlock2)
    offset += spec.dataPerBlock2
    dataBlocks.push(block)
    ecBlocks.push(rsRemainder(block, spec.ecPerBlock))
  }

  const finalBytes: number[] = []
  const maxDataBlockLen = Math.max(spec.dataPerBlock1, spec.dataPerBlock2)
  for (let i = 0; i < maxDataBlockLen; i += 1) {
    for (const block of dataBlocks) {
      if (i < block.length) finalBytes.push(block[i])
    }
  }
  for (let i = 0; i < spec.ecPerBlock; i += 1) {
    for (const block of ecBlocks) {
      if (i < block.length) finalBytes.push(block[i])
    }
  }

  const size = spec.size
  const matrix: boolean[][] = Array.from({ length: size }, () => new Array<boolean>(size).fill(false))
  const isFunction: boolean[][] = Array.from({ length: size }, () => new Array<boolean>(size).fill(false))

  const setFunc = (r: number, c: number, dark: boolean): void => {
    if (r >= 0 && r < size && c >= 0 && c < size) {
      matrix[r][c] = dark
      isFunction[r][c] = true
    }
  }

  const drawFinder = (top: number, left: number): void => {
    for (let r = -1; r <= 7; r += 1) {
      for (let c = -1; c <= 7; c += 1) {
        const rr = top + r
        const cc = left + c
        if (rr < 0 || rr >= size || cc < 0 || cc >= size) continue
        const inOuter = r >= 0 && r <= 6 && c >= 0 && c <= 6
        const onBorder = r === 0 || r === 6 || c === 0 || c === 6
        const inCenter = r >= 2 && r <= 4 && c >= 2 && c <= 4
        setFunc(rr, cc, inOuter && (onBorder || inCenter))
      }
    }
  }

  drawFinder(0, 0)
  drawFinder(0, size - 7)
  drawFinder(size - 7, 0)

  // Timing patterns
  for (let i = 8; i < size - 8; i += 1) {
    setFunc(6, i, i % 2 === 0)
    setFunc(i, 6, i % 2 === 0)
  }

  // Alignment patterns
  for (const rCenter of spec.alignCenters) {
    for (const cCenter of spec.alignCenters) {
      if (
        (rCenter <= 8 && cCenter <= 8) ||
        (rCenter <= 8 && cCenter >= size - 9) ||
        (rCenter >= size - 9 && cCenter <= 8)
      ) {
        continue
      }
      for (let dr = -2; dr <= 2; dr += 1) {
        for (let dc = -2; dc <= 2; dc += 1) {
          const dist = Math.max(Math.abs(dr), Math.abs(dc))
          setFunc(rCenter + dr, cCenter + dc, dist !== 1)
        }
      }
    }
  }

  // Reserve format info areas + dark module
  for (let i = 0; i <= 8; i += 1) {
    if (!isFunction[8][i]) setFunc(8, i, false)
    if (!isFunction[i][8]) setFunc(i, 8, false)
  }
  for (let i = 0; i < 8; i += 1) {
    setFunc(8, size - 1 - i, false)
    setFunc(size - 1 - i, 8, false)
  }
  setFunc(size - 8, 8, true)

  // Version info for v7+
  if (spec.version >= 7) {
    const vBits = VERSION_INFO_BITS[spec.version] ?? 0
    for (let i = 0; i < 18; i += 1) {
      const bit = ((vBits >>> i) & 1) === 1
      const a = Math.floor(i / 3)
      const b = size - 11 + (i % 3)
      setFunc(a, b, bit)
      setFunc(b, a, bit)
    }
  }

  // Place data bits (Mask 0: (r + c) % 2 === 0)
  const maskId = 0
  let bitIndex = 0
  const totalDataBits = finalBytes.length * 8

  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5
    const upward = ((right + 1) & 2) === 0
    for (let step = 0; step < size; step += 1) {
      const r = upward ? size - 1 - step : step
      for (let dx = 0; dx < 2; dx += 1) {
        const c = right - dx
        if (isFunction[r][c]) continue
        let dark = false
        if (bitIndex < totalDataBits) {
          dark = ((finalBytes[bitIndex >>> 3] >>> (7 - (bitIndex & 7))) & 1) === 1
          bitIndex += 1
        }
        if ((r + c) % 2 === 0) dark = !dark
        matrix[r][c] = dark
      }
    }
  }

  // Write format info for EC L + mask 0
  const fmt = FORMAT_BITS_L[maskId]
  const fmtBit = (i: number): boolean => ((fmt >>> i) & 1) === 1

  for (let i = 0; i <= 5; i += 1) matrix[i][8] = fmtBit(i)
  matrix[7][8] = fmtBit(6)
  matrix[8][8] = fmtBit(7)
  matrix[8][7] = fmtBit(8)
  for (let i = 9; i < 15; i += 1) matrix[8][14 - i] = fmtBit(i)

  for (let i = 0; i < 8; i += 1) matrix[8][size - 1 - i] = fmtBit(i)
  for (let i = 8; i < 15; i += 1) matrix[size - 15 + i][8] = fmtBit(i)
  matrix[size - 8][8] = true

  return matrix
}

export function buildQrCodeSvgString(text: string, sizePx = 76): string {
  const safeText = text.trim() || 'LA-STUDIO'
  const matrix = encodeQrMatrix(safeText)
  const n = matrix.length
  const quiet = 2
  const viewSize = n + quiet * 2

  let pathD = ''
  for (let r = 0; r < n; r += 1) {
    for (let c = 0; c < n; c += 1) {
      if (matrix[r][c]) {
        pathD += `M${c + quiet},${r + quiet}h1v1h-1z`
      }
    }
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${sizePx}" height="${sizePx}" viewBox="0 0 ${viewSize} ${viewSize}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#ffffff"/><path d="${pathD}" fill="#0f172a"/></svg>`
}

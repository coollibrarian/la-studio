export interface ReleaseAsset {
  name: string
  downloadUrl: string
  sizeBytes: number
  sizeLabel: string
  sha256?: string
}

export interface ReleaseHighlight {
  title: string
  detail: string
}

export interface ReleaseInfo {
  version: string
  tagName: string
  publishedAt: string
  releaseUrl: string
  releasesIndexUrl: string
  isLiveFromGitHub: boolean
  repoConfigured: boolean
  installer: ReleaseAsset | null
  portable: ReleaseAsset | null
  highlights: {
    id: ReleaseHighlight[]
    en: ReleaseHighlight[]
  }
  rawNotes?: string
}

function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '—'
  const mb = bytes / (1024 * 1024)
  if (mb >= 1) return `${mb.toFixed(1)} MB`
  const kb = bytes / 1024
  return `${Math.round(kb)} KB`
}

function extractSha256(body: string, fileName: string): string | undefined {
  const escaped = fileName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const lineMatch = body.match(new RegExp(`([a-fA-F0-9]{64})\\s+\\*?${escaped}`, 'i'))
  if (lineMatch) return lineMatch[1].toLowerCase()
  const reverseMatch = body.match(new RegExp(`${escaped}[^\\n]*?([a-fA-F0-9]{64})`, 'i'))
  if (reverseMatch) return reverseMatch[1].toLowerCase()
  return undefined
}

function cleanMarkdownText(input: string): string {
  return input
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/__([^_]+)__/g, '$1')
    .replace(/_([^_]+)_/g, '$1')
    .replace(/\s*[—–]\s*/g, ', ')
    .replace(/\s+/g, ' ')
    .trim()
}

function parseHighlightLine(rawLine: string): ReleaseHighlight {
  const withoutBullet = rawLine.replace(/^[-*]\s+/, '').trim()
  const splitMatch = withoutBullet.match(/^(.+?)\s*(?:—|–|:)\s+(.+)$/)
  if (splitMatch) {
    return {
      title: cleanMarkdownText(splitMatch[1]),
      detail: cleanMarkdownText(splitMatch[2])
    }
  }
  return {
    title: '',
    detail: cleanMarkdownText(withoutBullet)
  }
}

const FALLBACK_HIGHLIGHTS: { id: ReleaseHighlight[]; en: ReleaseHighlight[] } = {
  id: [
    {
      title: 'Kamus DDC Lengkap 13.412 Kelas & Perluasan Indonesia',
      detail:
        'Cakupan kelas 000 hingga 999 secara menyeluruh beserta perluasan khusus Indonesia untuk bahasa, sastra, geografi, sejarah, dan peta.'
    },
    {
      title: 'Jelajah Subjek & Kelas Utama DDC Dinamis',
      detail:
        'Modal eksplorasi berikon ilustrasi 2D yang merangkum tajuk subjek katalog lokal dan 10 kelas utama DDC secara otomatis untuk penyaringan cepat.'
    },
    {
      title: 'Tajuk Subjek, Jenis Bahan (GMD), dan Status Akses',
      detail:
        'Dukungan tajuk subjek dengan 3 paket saran bidang opsional (Umum, Pemerintahan & Hukum, Geospasial), filter GMD, serta status akses koleksi.'
    },
    {
      title: 'Metadata Kartografi & Label Peta QR Code Luring',
      detail:
        'Formulir khusus bahan peta (NLP, skala, proyeksi/datum, wilayah, laci/tabung), ekspor MARC21 034/255/506/650 & SLiMS CSV, serta cetak label peta ber-QR Code.'
    },
    {
      title: 'Perbaikan Stabilitas & Ikon Aplikasi Windows',
      detail:
        'Perbaikan urutan React Hooks pada form katalog dan arsip, penyematan ikon resmi LA Studio pada Start Menu Windows, serta pembersihan otomatis installer lama.'
    }
  ],
  en: [
    {
      title: 'Expanded 13,412-Class DDC Dictionary',
      detail:
        'Complete 000 to 999 Dewey Decimal coverage with Indonesian extensions for language, literature, geography, history, and regional maps.'
    },
    {
      title: 'Dynamic Subject & DDC Class Explorer',
      detail:
        'Illustrated 2D modal that automatically summarizes your catalog subjects and 10 main DDC classes for one-click collection filtering.'
    },
    {
      title: 'Subject Headings, Material Type (GMD), and Access Status',
      detail:
        'Structured subject headings with three optional domain suggestion packs (General, Government & Law, Geospatial), GMD filtering, and access controls.'
    },
    {
      title: 'Cartographic Metadata & Offline Map QR Labels',
      detail:
        'Dedicated map metadata fields (sheet number, scale, projection/datum, region, drawer/tube), MARC21 034/255/506/650 & SLiMS CSV export, and map QR labels.'
    },
    {
      title: 'Stability Fixes & Windows Application Icon',
      detail:
        'Resolved modal React Hook ordering issues, embedded official LA Studio icon metadata for Windows Start Menu shortcuts, and automated old build cleanup.'
    }
  ]
}

const DEFAULT_GITHUB_REPO = 'coollibrarian/la-studio'

const FALLBACK_RELEASE: ReleaseInfo = {
  version: '2.2.0',
  tagName: 'v2.2.0',
  publishedAt: '2026-12-12T04:42:10Z',
  releaseUrl: `https://github.com/${DEFAULT_GITHUB_REPO}/releases/tag/v2.2.0`,
  releasesIndexUrl: `https://github.com/${DEFAULT_GITHUB_REPO}/releases`,
  isLiveFromGitHub: false,
  repoConfigured: true,
  installer: {
    name: 'LA-Studio-Setup-2.2.0.exe',
    downloadUrl: `https://github.com/${DEFAULT_GITHUB_REPO}/releases/download/v2.2.0/LA-Studio-Setup-2.2.0.exe`,
    sizeBytes: 117736828,
    sizeLabel: '112.3 MB',
    sha256: 'f0c55affcc2128a3864f98e09cec157e46d8b1d087cdbfcbe1583dcaf464ada5'
  },
  portable: {
    name: 'LA-Studio-Portable-2.2.0.exe',
    downloadUrl: `https://github.com/${DEFAULT_GITHUB_REPO}/releases/download/v2.2.0/LA-Studio-Portable-2.2.0.exe`,
    sizeBytes: 117444188,
    sizeLabel: '112.0 MB',
    sha256: '279e909632b01911c5debce9520653b4c74835c22d226abbd214a28cd8fd3351'
  },
  highlights: FALLBACK_HIGHLIGHTS
}

interface GitHubAssetResponse {
  name: string
  browser_download_url: string
  size: number
}

interface GitHubReleaseResponse {
  tag_name: string
  published_at: string
  html_url: string
  body?: string | null
  assets?: GitHubAssetResponse[]
}

export async function getLatestRelease(): Promise<ReleaseInfo> {
  const repo = process.env.GITHUB_RELEASE_REPO?.trim() || DEFAULT_GITHUB_REPO
  if (!repo.includes('/')) {
    return FALLBACK_RELEASE
  }

  const releasesIndexUrl = `https://github.com/${repo}/releases`

  try {
    const headers: Record<string, string> = {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'LA-Studio-Web'
    }
    if (process.env.GITHUB_TOKEN) {
      headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`
    }

    const res = await fetch(`https://api.github.com/repos/${repo}/releases/latest`, {
      headers,
      next: { revalidate: 300 }
    })

    if (!res.ok) {
      return {
        ...FALLBACK_RELEASE,
        repoConfigured: true,
        releaseUrl: releasesIndexUrl,
        releasesIndexUrl
      }
    }

    const data = (await res.json()) as GitHubReleaseResponse
    const assets = data.assets ?? []
    const body = data.body ?? ''

    const installerRaw =
      assets.find((a) => /setup|installer/i.test(a.name) && /\.exe$/i.test(a.name)) ??
      assets.find((a) => /\.exe$/i.test(a.name) && !/portable/i.test(a.name)) ??
      null

    const portableRaw =
      assets.find((a) => /portable/i.test(a.name) && /\.(exe|zip)$/i.test(a.name)) ??
      assets.find((a) => /\.zip$/i.test(a.name)) ??
      null

    const tagName = data.tag_name || 'v2.2.0'
    const version = tagName.replace(/^v/i, '')

    const parsedBullets: ReleaseHighlight[] = body
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => /^[-*]\s+/.test(line))
      .filter((line) => !/sha256/i.test(line))
      .map(parseHighlightLine)
      .filter((item) => item.detail.length > 0)
      .slice(0, 5)

    return {
      version,
      tagName,
      publishedAt: data.published_at || FALLBACK_RELEASE.publishedAt,
      releaseUrl: data.html_url || releasesIndexUrl,
      releasesIndexUrl,
      isLiveFromGitHub: true,
      repoConfigured: true,
      installer: installerRaw
        ? {
            name: installerRaw.name,
            downloadUrl: installerRaw.browser_download_url,
            sizeBytes: installerRaw.size,
            sizeLabel: formatBytes(installerRaw.size),
            sha256: extractSha256(body, installerRaw.name)
          }
        : null,
      portable: portableRaw
        ? {
            name: portableRaw.name,
            downloadUrl: portableRaw.browser_download_url,
            sizeBytes: portableRaw.size,
            sizeLabel: formatBytes(portableRaw.size),
            sha256: extractSha256(body, portableRaw.name)
          }
        : null,
      highlights:
        parsedBullets.length > 0
          ? {
              id: parsedBullets,
              en:
                version === FALLBACK_RELEASE.version
                  ? FALLBACK_HIGHLIGHTS.en
                  : parsedBullets
            }
          : FALLBACK_HIGHLIGHTS,
      rawNotes: body || undefined
    }
  } catch {
    return {
      ...FALLBACK_RELEASE,
      repoConfigured: true,
      releaseUrl: releasesIndexUrl,
      releasesIndexUrl
    }
  }
}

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
      title: 'Tampilan Studio Hub v2.1.0 dengan 12 Ilustrasi Emas',
      detail:
        'Grid 4 kolom modern dengan 12 ilustrasi vektor 2D emas kustom, badge ikon solid, filter kategori pill, dan pencarian modul instan.'
    },
    {
      title: 'Desain Sidebar Baru & Menu Bawah Lipat',
      detail:
        'Ikon 2D berwarna per kategori, brand LA Studio emas lebih tegas, serta kotak bawah profil dengan tombol lipat ke atas untuk Kelola Modul, Pengaturan, dan Panduan.'
    },
    {
      title: 'Background Blueprint Perpustakaan & Kearsipan',
      detail:
        'Latar belakang baru untuk Dark Mode (Obsidian) dan Light Mode (Ivory) pada area utama dan sidebar, disertai kontras kartu perkamen hangat pada mode terang.'
    },
    {
      title: 'Profil Pas Foto 3x4 & 6 Tautan Media Sosial',
      detail:
        'Preview pas foto 3x4 langsung di bawah kartu profil lengkap dengan unduh JPG, plus tautan opsional LinkedIn, Facebook, Instagram, TikTok, X, dan WhatsApp yang bisa diklik.'
    },
    {
      title: 'Ikon Bendera Bahasa & Sinkronisasi Tim',
      detail:
        'Pilihan bahasa Indonesia dan Inggris kini memakai ikon bendera bulat, tetap dilengkapi Paket Sinkronisasi Tim (.lastudio-sync), LAN Sync, OCR luring, dan Audit Log.'
    }
  ],
  en: [
    {
      title: 'Studio Hub v2.1.0 with 12 Custom Gold Illustrations',
      detail:
        '4-column grid featuring 12 flat 2D metallic-gold module illustrations, solid icon badges, pill category filters, and inline module search.'
    },
    {
      title: 'Redesigned Sidebar & Collapsible Footer Menu',
      detail:
        'Color-coded 2D sidebar icons, larger metallic-gold LA Studio branding, and a collapsible profile footer revealing Manage Modules, Settings, and Guide.'
    },
    {
      title: 'Library & Archives Blueprint Backgrounds',
      detail:
        'New Dark Mode (Obsidian) and Light Mode (Ivory) backgrounds for both sidebar and main canvas, with crisp parchment card contrast in Light Mode.'
    },
    {
      title: '3x4 Portrait Preview & 6 Social Media Links',
      detail:
        'Inline 3x4 portrait photo preview with JPG export alongside optional clickable links for LinkedIn, Facebook, Instagram, TikTok, X, and WhatsApp.'
    },
    {
      title: 'Language Flag Icons & Team Sync',
      detail:
        'Circular Indonesia and UK flag icons in Display Language settings, building on .lastudio-sync packages, LAN Sync, offline OCR, and Audit Logs.'
    }
  ]
}

const DEFAULT_GITHUB_REPO = 'coollibrarian/la-studio'

const FALLBACK_RELEASE: ReleaseInfo = {
  version: '2.1.0',
  tagName: 'v2.1.0',
  publishedAt: '2026-12-11T00:00:00Z',
  releaseUrl: `https://github.com/${DEFAULT_GITHUB_REPO}/releases/tag/v2.1.0`,
  releasesIndexUrl: `https://github.com/${DEFAULT_GITHUB_REPO}/releases`,
  isLiveFromGitHub: false,
  repoConfigured: true,
  installer: {
    name: 'LA-Studio-Setup-2.1.0.exe',
    downloadUrl: `https://github.com/${DEFAULT_GITHUB_REPO}/releases/download/v2.1.0/LA-Studio-Setup-2.1.0.exe`,
    sizeBytes: 117582146,
    sizeLabel: '112.1 MB'
  },
  portable: {
    name: 'LA-Studio-Portable-2.1.0.exe',
    downloadUrl: `https://github.com/${DEFAULT_GITHUB_REPO}/releases/download/v2.1.0/LA-Studio-Portable-2.1.0.exe`,
    sizeBytes: 117289491,
    sizeLabel: '111.9 MB'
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

    const tagName = data.tag_name || 'v2.0.0'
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
          ? { id: parsedBullets, en: parsedBullets }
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

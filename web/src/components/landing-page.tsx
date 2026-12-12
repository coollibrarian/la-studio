'use client'

import { useEffect, useState } from 'react'
import {
  Archive,
  ArrowDownToLine,
  ArrowUp,
  ArrowUpRight,
  BookOpen,
  Check,
  ChevronDown,
  Copy,
  Download,
  Github,
  GitMerge,
  HardDrive,
  Laptop,
  Linkedin,
  Mail,
  Moon,
  ShieldAlert,
  Sun,
  Wrench
} from 'lucide-react'
import type { ReleaseInfo } from '@/lib/releases'
import { SITE_COPY, type Lang, type ModuleKey } from '@/lib/i18n'
import { AppPreviewWindow } from '@/components/app-preview-window'
import { LoadingScreen } from '@/components/loading-screen'
import { ModuleVisual } from '@/components/module-visual'
import { Reveal3D, Tilt3D } from '@/components/tilt-3d'

interface LandingPageProps {
  release: ReleaseInfo
}

const MODULE_META: Record<
  ModuleKey,
  { icon: typeof BookOpen; accent: string; softBg: string }
> = {
  librarian: { icon: BookOpen, accent: 'var(--la-library)', softBg: 'var(--la-library-soft)' },
  archivist: { icon: Archive, accent: 'var(--la-archives)', softBg: 'var(--la-archives-soft)' },
  utilities: { icon: Wrench, accent: 'var(--la-utility)', softBg: 'var(--la-utility-soft)' },
  sync: { icon: GitMerge, accent: 'var(--la-accent)', softBg: 'var(--la-accent-soft)' }
}

function formatDate(iso: string, lang: Lang): string {
  try {
    const d = new Date(iso)
    if (Number.isNaN(d.getTime())) return iso
    return new Intl.DateTimeFormat(lang === 'id' ? 'id-ID' : 'en-US', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    }).format(d)
  } catch {
    return iso
  }
}

export function LandingPage({ release }: LandingPageProps) {
  const [lang, setLang] = useState<Lang>('id')
  const [theme, setTheme] = useState<'dark' | 'light'>('dark')
  const [activeModule, setActiveModule] = useState<ModuleKey>('librarian')
  const [openFaq, setOpenFaq] = useState<number | null>(0)
  const [copiedKey, setCopiedKey] = useState<string | null>(null)
  const [showScrollTop, setShowScrollTop] = useState(false)

  const copy = SITE_COPY[lang]
  const currentTab =
    copy.modules.tabs.find((t) => t.key === activeModule) ?? copy.modules.tabs[0]
  const currentMeta = MODULE_META[currentTab.key]

  useEffect(() => {
    const isDark = document.documentElement.classList.contains('dark')
    setTheme(isDark ? 'dark' : 'light')

    try {
      const savedLang = localStorage.getItem('la-web-lang')
      if (savedLang === 'id' || savedLang === 'en') {
        setLang(savedLang)
      }
    } catch {
      // Ignore storage errors in restricted contexts
    }

    const handleScroll = () => {
      setShowScrollTop(window.scrollY > 560)
    }

    handleScroll()
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  useEffect(() => {
    document.documentElement.lang = lang
    document.title =
      lang === 'id'
        ? 'LA Studio | Aplikasi Desktop Perpustakaan & Kearsipan Luring'
        : 'LA Studio | Offline Desktop Toolkit for Librarians & Archivists'
    try {
      localStorage.setItem('la-web-lang', lang)
    } catch {
      // Ignore storage errors in restricted contexts
    }
  }, [lang])

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark'
    setTheme(next)
    document.documentElement.classList.toggle('dark', next === 'dark')
    try {
      localStorage.setItem('la-web-theme', next)
    } catch {
      // Ignore storage errors in restricted contexts
    }
  }

  const handleCopySha = async (key: string, sha: string) => {
    try {
      await navigator.clipboard.writeText(sha)
      setCopiedKey(key)
      setTimeout(() => setCopiedKey(null), 2000)
    } catch {
      // Ignore clipboard errors
    }
  }

  const installerReady = Boolean(release.installer?.downloadUrl)
  const portableReady = Boolean(release.portable?.downloadUrl)

  return (
    <div className="min-h-screen" style={{ backgroundColor: 'var(--la-canvas)', color: 'var(--la-ink)' }}>
      <LoadingScreen />
      {/* Sticky Minimalist Navbar */}
      <header
        className="sticky top-0 z-40 border-b backdrop-blur-md"
        style={{
          borderColor: 'var(--la-border)',
          backgroundColor: 'color-mix(in srgb, var(--la-canvas) 86%, transparent)'
        }}
      >
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-8">
          <a href="#top" className="flex items-center gap-2.5 text-sm font-semibold tracking-tight">
            <img
              src="/logo.png"
              alt="LA Studio"
              width={28}
              height={28}
              className="h-7 w-7 rounded-lg border object-cover"
              style={{ borderColor: 'var(--la-border-gold)' }}
            />
            <span className="text-[15px] font-semibold">LA Studio</span>
          </a>

          <nav className="hidden items-center gap-7 text-sm md:flex" style={{ color: 'var(--la-ink-secondary)' }}>
            <a href="#features" className="transition-colors hover:text-[var(--la-ink)]">
              {copy.nav.features}
            </a>
            <a href="#workflow" className="transition-colors hover:text-[var(--la-ink)]">
              {copy.nav.workflow}
            </a>
            <a href="#download" className="transition-colors hover:text-[var(--la-ink)]">
              {copy.nav.download}
            </a>
            <a href="#faq" className="transition-colors hover:text-[var(--la-ink)]">
              {copy.nav.faq}
            </a>
          </nav>

          <div className="flex items-center gap-2">
            {/* Language Switcher */}
            <div
              className="inline-flex rounded-lg border p-0.5 text-xs font-medium"
              style={{ borderColor: 'var(--la-border)', backgroundColor: 'var(--la-surface)' }}
              role="group"
              aria-label="Language"
            >
              {(['id', 'en'] as const).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setLang(code)}
                  className="rounded-md px-2 py-1 uppercase transition-colors cursor-pointer"
                  style={{
                    backgroundColor: lang === code ? 'var(--la-accent-soft)' : 'transparent',
                    color: lang === code ? 'var(--la-accent)' : 'var(--la-ink-muted)'
                  }}
                >
                  {code}
                </button>
              ))}
            </div>

            {/* Theme Switcher */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? copy.nav.switchThemeToLight : copy.nav.switchThemeToDark}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border transition-colors cursor-pointer hover:border-[var(--la-border-gold)]"
              style={{
                borderColor: 'var(--la-border)',
                backgroundColor: 'var(--la-surface)',
                color: 'var(--la-ink-secondary)'
              }}
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {/* Primary Download Nav CTA */}
            <a
              href="#download"
              className="hidden items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors sm:inline-flex"
              style={{
                backgroundColor: 'var(--la-accent)',
                color: 'var(--la-accent-ink)'
              }}
            >
              <ArrowDownToLine className="h-3.5 w-3.5" />
              <span>
                {copy.nav.cta} {release.tagName}
              </span>
            </a>
          </div>
        </div>
      </header>

      <main id="top">
        {/* Hero Section */}
        <section className="relative overflow-hidden border-b" style={{ borderColor: 'var(--la-border)' }}>
          <div className="la-hero-grid pointer-events-none absolute inset-0 opacity-75" aria-hidden="true" />
          {/* Floating 3D Isometric Archival Slabs (Left & Right) */}
          <div
            aria-hidden="true"
            className="la-iso-slab-left pointer-events-none absolute top-28 -left-16 hidden h-44 w-44 rounded-2xl border lg:block"
            style={{
              borderColor: 'var(--la-border-gold)',
              backgroundColor: 'color-mix(in srgb, var(--la-surface) 45%, transparent)'
            }}
          >
            <div
              className="absolute inset-3 rounded-xl border"
              style={{ borderColor: 'var(--la-border)', transform: 'translateZ(18px)' }}
            />
          </div>
          <div
            aria-hidden="true"
            className="la-iso-slab-right pointer-events-none absolute top-36 -right-14 hidden h-40 w-40 rounded-2xl border lg:block"
            style={{
              borderColor: 'var(--la-border-strong)',
              backgroundColor: 'color-mix(in srgb, var(--la-surface) 45%, transparent)'
            }}
          >
            <div
              className="absolute inset-3 rounded-xl border"
              style={{ borderColor: 'var(--la-border-gold)', transform: 'translateZ(18px)' }}
            />
          </div>
          <div className="relative mx-auto max-w-6xl px-5 pt-16 pb-20 sm:px-8 sm:pt-24 sm:pb-28">
            <div className="mx-auto max-w-3xl text-center">
              <h1 className="font-display text-4xl leading-[1.08] font-normal tracking-[-0.02em] text-balance sm:text-6xl">
                {copy.hero.titlePrefix}
                <em className="italic" style={{ color: 'var(--la-accent)' }}>
                  {copy.hero.titleEmphasis}
                </em>
                {copy.hero.titleSuffix}
              </h1>

              <p
                className="mx-auto mt-6 max-w-2xl text-base leading-relaxed sm:text-lg"
                style={{ color: 'var(--la-ink-secondary)' }}
              >
                {copy.hero.subtitle}
              </p>

              {/* Hero CTAs */}
              <div className="mt-9 flex flex-wrap items-center justify-center gap-3.5">
                <a
                  href={installerReady ? release.installer?.downloadUrl : '#download'}
                  className="inline-flex items-center gap-2.5 rounded-xl px-6 py-3.5 text-sm font-semibold transition-opacity hover:opacity-90"
                  style={{
                    backgroundColor: 'var(--la-accent)',
                    color: 'var(--la-accent-ink)'
                  }}
                >
                  <Download className="h-4 w-4" />
                  <span>
                    {copy.hero.downloadPrimary}{' '}
                    <span className="font-mono-data opacity-85">{release.tagName}</span>
                  </span>
                </a>

                <a
                  href="#download"
                  className="inline-flex items-center gap-2 rounded-xl border px-5 py-3.5 text-sm font-medium transition-colors hover:border-[var(--la-border-gold)]"
                  style={{
                    borderColor: 'var(--la-border-strong)',
                    backgroundColor: 'var(--la-surface)',
                    color: 'var(--la-ink)'
                  }}
                >
                  <HardDrive className="h-4 w-4" style={{ color: 'var(--la-ink-secondary)' }} />
                  <span>{copy.hero.downloadSecondary}</span>
                </a>
              </div>

              {/* Quiet Technical Facts */}
              <div
                className="mt-7 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 font-mono-data text-xs"
                style={{ color: 'var(--la-ink-muted)' }}
              >
                <span>{copy.hero.metaOffline}</span>
                <span aria-hidden="true">/</span>
                <span>{copy.hero.metaPlatform}</span>
                <span aria-hidden="true">/</span>
                <span>{copy.hero.metaLicense}</span>
              </div>
            </div>

            {/* Interactive Desktop Studio Preview */}
            <div className="mt-14 sm:mt-16">
              <AppPreviewWindow
                lang={lang}
                copy={copy.hero.previewTabs}
                version={release.tagName}
                installerUrl={release.installer?.downloadUrl}
              />
            </div>
          </div>
        </section>

        {/* Standards & Architectural Pillars (Editorial Split, not generic cards) */}
        <section className="border-b" style={{ borderColor: 'var(--la-border)' }}>
          <Reveal3D className="mx-auto max-w-6xl px-5 py-20 sm:px-8 sm:py-24">
            <div className="grid grid-cols-1 gap-10 lg:grid-cols-[0.9fr_1.3fr] lg:gap-16">
              <div>
                <h2 className="font-display text-3xl leading-[1.15] tracking-[-0.015em] text-balance sm:text-4xl">
                  {copy.standards.heading}
                </h2>
                <p className="mt-4 max-w-md text-sm leading-relaxed sm:text-base" style={{ color: 'var(--la-ink-secondary)' }}>
                  {copy.standards.description}
                </p>

                {/* Format Strip */}
                <div className="mt-8 flex flex-wrap gap-2">
                  {['SLiMS CSV', 'INLISLite', 'MARC21', 'DDC 23', 'JRA', 'ANRI PDF', 'SRIKANDI CSV'].map(
                    (std) => (
                      <span
                        key={std}
                        className="la-card-3d font-mono-data rounded-md border px-2.5 py-1 text-xs"
                        style={{
                          borderColor: 'var(--la-border)',
                          backgroundColor: 'var(--la-surface)',
                          color: 'var(--la-ink-secondary)'
                        }}
                      >
                        {std}
                      </span>
                    )
                  )}
                </div>
              </div>

              <div className="divide-y" style={{ borderColor: 'var(--la-border)' }}>
                {copy.standards.pillars.map((pillar, idx) => (
                  <div
                    key={pillar.title}
                    className={idx === 0 ? 'pb-7' : idx === copy.standards.pillars.length - 1 ? 'pt-7' : 'py-7'}
                    style={{ borderColor: 'var(--la-border)' }}
                  >
                    <h3 className="text-lg font-semibold tracking-tight" style={{ color: 'var(--la-ink)' }}>
                      {pillar.title}
                    </h3>
                    <p className="mt-2 max-w-prose text-sm leading-relaxed" style={{ color: 'var(--la-ink-secondary)' }}>
                      {pillar.body}
                    </p>
                    <div className="mt-3 font-mono-data text-xs" style={{ color: 'var(--la-accent)' }}>
                      {pillar.meta}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </Reveal3D>
        </section>

        {/* Interactive 4-Tab Module Showcase */}
        <section id="features" className="scroll-mt-20 border-b" style={{ borderColor: 'var(--la-border)' }}>
          <Reveal3D className="mx-auto max-w-6xl px-5 py-20 sm:px-8 sm:py-28">
            <div className="max-w-2xl">
              <h2 className="font-display text-3xl leading-[1.12] tracking-[-0.015em] text-balance sm:text-5xl">
                {copy.modules.heading}
              </h2>
              <p className="mt-4 text-sm leading-relaxed sm:text-base" style={{ color: 'var(--la-ink-secondary)' }}>
                {copy.modules.subtitle}
              </p>
            </div>

            {/* Module Tabs */}
            <div
              className="mt-10 flex flex-wrap gap-2 border-b pb-4"
              style={{ borderColor: 'var(--la-border)' }}
              role="tablist"
              aria-label={copy.modules.heading}
            >
              {copy.modules.tabs.map((tab) => {
                const meta = MODULE_META[tab.key]
                const Icon = meta.icon
                const isActive = activeModule === tab.key
                return (
                  <button
                    key={tab.key}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveModule(tab.key)}
                    className="inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-medium transition-colors cursor-pointer"
                    style={{
                      borderColor: isActive ? meta.accent : 'var(--la-border)',
                      backgroundColor: isActive ? meta.softBg : 'var(--la-surface)',
                      color: isActive ? 'var(--la-ink)' : 'var(--la-ink-secondary)'
                    }}
                  >
                    <Icon className="h-4 w-4" style={{ color: meta.accent }} />
                    <span>{tab.label}</span>
                  </button>
                )
              })}
            </div>

            {/* Active Module Detail */}
            <div
              key={currentTab.key}
              className="animate-stage-reveal mt-10 grid grid-cols-1 items-start gap-10 lg:grid-cols-[1.15fr_0.95fr] lg:gap-12"
            >
              <div>
                <h3 className="font-display text-2xl leading-snug sm:text-3xl" style={{ color: 'var(--la-ink)' }}>
                  {currentTab.headline}
                </h3>
                <p className="mt-3 max-w-prose text-sm leading-relaxed sm:text-base" style={{ color: 'var(--la-ink-secondary)' }}>
                  {currentTab.summary}
                </p>

                <ul className="mt-8 divide-y" style={{ borderColor: 'var(--la-border)' }}>
                  {currentTab.features.map((feat, idx) => (
                    <li
                      key={feat.title}
                      className={idx === 0 ? 'pb-5' : idx === currentTab.features.length - 1 ? 'pt-5' : 'py-5'}
                      style={{ borderColor: 'var(--la-border)' }}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-sm font-semibold sm:text-[15px]" style={{ color: 'var(--la-ink)' }}>
                          {feat.title}
                        </span>
                        {feat.tag && (
                          <span
                            className="font-mono-data rounded-md px-2 py-0.5 text-[11px]"
                            style={{ backgroundColor: currentMeta.softBg, color: currentMeta.accent }}
                          >
                            {feat.tag}
                          </span>
                        )}
                      </div>
                      <p className="mt-1.5 text-sm leading-relaxed" style={{ color: 'var(--la-ink-secondary)' }}>
                        {feat.detail}
                      </p>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="lg:sticky lg:top-24">
                <ModuleVisual moduleKey={currentTab.key} lang={lang} />
              </div>
            </div>
          </Reveal3D>
        </section>

        {/* 3-Step Workflow (Ordered sequence) */}
        <section id="workflow" className="scroll-mt-20 border-b" style={{ borderColor: 'var(--la-border)' }}>
          <Reveal3D className="mx-auto max-w-6xl px-5 py-20 sm:px-8 sm:py-24">
            <div className="max-w-2xl">
              <h2 className="font-display text-3xl leading-[1.15] tracking-[-0.015em] sm:text-4xl">
                {copy.workflow.heading}
              </h2>
              <p className="mt-3 text-sm leading-relaxed sm:text-base" style={{ color: 'var(--la-ink-secondary)' }}>
                {copy.workflow.subtitle}
              </p>
            </div>

            <ol className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3 md:gap-8">
              {copy.workflow.steps.map((step) => (
                <li
                  key={step.num}
                  className="la-card-3d rounded-2xl border p-6"
                  style={{
                    borderColor: 'var(--la-border)',
                    backgroundColor: 'var(--la-surface)'
                  }}
                >
                  <span className="font-mono-data text-xs font-semibold" style={{ color: 'var(--la-accent)' }}>
                    {step.num}
                  </span>
                  <h3 className="mt-3 text-lg font-semibold tracking-tight" style={{ color: 'var(--la-ink)' }}>
                    {step.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed" style={{ color: 'var(--la-ink-secondary)' }}>
                    {step.body}
                  </p>
                </li>
              ))}
            </ol>
          </Reveal3D>
        </section>

        {/* Download Section */}
        <section id="download" className="scroll-mt-20 border-b" style={{ borderColor: 'var(--la-border)' }}>
          <Reveal3D className="mx-auto max-w-6xl px-5 py-20 sm:px-8 sm:py-28">
            <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
              <div className="max-w-2xl">
                <h2 className="font-display text-3xl leading-[1.12] tracking-[-0.015em] sm:text-5xl">
                  {copy.download.heading}
                </h2>
                <p className="mt-4 text-sm leading-relaxed sm:text-base" style={{ color: 'var(--la-ink-secondary)' }}>
                  {copy.download.subtitle}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-4 font-mono-data text-xs" style={{ color: 'var(--la-ink-muted)' }}>
                <span>
                  {release.tagName}, {copy.download.releaseDateLabel}: {formatDate(release.publishedAt, lang)}
                </span>
              </div>
            </div>

            {/* Two Download Options */}
            <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-2">
              {/* Installer */}
              <Tilt3D maxTilt={4.5} className="h-full rounded-2xl">
              <div
                className="flex h-full flex-col justify-between rounded-2xl border p-6 sm:p-8"
                style={{
                  borderColor: 'var(--la-border-gold-strong)',
                  backgroundColor: 'var(--la-surface)',
                  boxShadow: 'var(--la-shadow-card)'
                }}
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <Laptop className="h-5 w-5" style={{ color: 'var(--la-accent)' }} />
                      <h3 className="text-xl font-semibold">{copy.download.installerTitle}</h3>
                    </div>
                    <span
                      className="font-mono-data rounded-full px-2.5 py-1 text-[11px] font-medium"
                      style={{ backgroundColor: 'var(--la-accent-soft)', color: 'var(--la-accent)' }}
                    >
                      {copy.download.installerBadge}
                    </span>
                  </div>

                  <p className="mt-3 text-sm leading-relaxed" style={{ color: 'var(--la-ink-secondary)' }}>
                    {copy.download.installerDesc}
                  </p>

                  <dl
                    className="mt-6 grid grid-cols-2 gap-4 border-y py-4 text-xs"
                    style={{ borderColor: 'var(--la-border)' }}
                  >
                    <div>
                      <dt style={{ color: 'var(--la-ink-muted)' }}>{copy.download.fileSizeLabel}</dt>
                      <dd className="mt-1 font-mono-data font-medium" style={{ color: 'var(--la-ink)' }}>
                        {release.installer?.sizeLabel ?? '~95 MB'}
                      </dd>
                    </div>
                    <div>
                      <dt style={{ color: 'var(--la-ink-muted)' }}>{copy.download.systemReqLabel}</dt>
                      <dd className="mt-1 font-mono-data font-medium" style={{ color: 'var(--la-ink)' }}>
                        {copy.download.systemReqValue}
                      </dd>
                    </div>
                  </dl>
                </div>

                <div className="mt-6 space-y-3">
                  {installerReady ? (
                    <a
                      href={release.installer?.downloadUrl}
                      className="flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3.5 text-sm font-semibold transition-opacity hover:opacity-90"
                      style={{ backgroundColor: 'var(--la-accent)', color: 'var(--la-accent-ink)' }}
                    >
                      <Download className="h-4 w-4" />
                      <span>
                        {copy.download.downloadBtn} ({release.installer?.name})
                      </span>
                    </a>
                  ) : (
                    <button
                      type="button"
                      disabled
                      className="flex w-full cursor-not-allowed items-center justify-center gap-2 rounded-xl px-5 py-3.5 text-sm font-semibold opacity-65"
                      style={{ backgroundColor: 'var(--la-accent)', color: 'var(--la-accent-ink)' }}
                    >
                      <Download className="h-4 w-4" />
                      <span>
                        {copy.download.unavailableBtn} ({release.tagName})
                      </span>
                    </button>
                  )}

                  {release.installer?.sha256 && (
                    <button
                      type="button"
                      onClick={() => handleCopySha('installer', release.installer!.sha256!)}
                      className="flex w-full items-center justify-between rounded-lg border px-3 py-2 font-mono-data text-[11px] transition-colors cursor-pointer hover:border-[var(--la-border-gold)]"
                      style={{ borderColor: 'var(--la-border)', color: 'var(--la-ink-muted)' }}
                    >
                      <span className="truncate pr-3">SHA-256: {release.installer.sha256}</span>
                      <span className="inline-flex shrink-0 items-center gap-1" style={{ color: 'var(--la-accent)' }}>
                        {copiedKey === 'installer' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                        {copiedKey === 'installer' ? copy.download.copiedSha : copy.download.copySha}
                      </span>
                    </button>
                  )}
                </div>
              </div>
              </Tilt3D>

              {/* Portable */}
              <Tilt3D maxTilt={4.5} className="h-full rounded-2xl">
              <div
                className="flex h-full flex-col justify-between rounded-2xl border p-6 sm:p-8"
                style={{
                  borderColor: 'var(--la-border-strong)',
                  backgroundColor: 'var(--la-surface)'
                }}
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <HardDrive className="h-5 w-5" style={{ color: 'var(--la-archives)' }} />
                      <h3 className="text-xl font-semibold">{copy.download.portableTitle}</h3>
                    </div>
                    <span
                      className="font-mono-data rounded-full px-2.5 py-1 text-[11px] font-medium"
                      style={{ backgroundColor: 'var(--la-archives-soft)', color: 'var(--la-archives)' }}
                    >
                      {copy.download.portableBadge}
                    </span>
                  </div>

                  <p className="mt-3 text-sm leading-relaxed" style={{ color: 'var(--la-ink-secondary)' }}>
                    {copy.download.portableDesc}
                  </p>

                  <dl
                    className="mt-6 grid grid-cols-2 gap-4 border-y py-4 text-xs"
                    style={{ borderColor: 'var(--la-border)' }}
                  >
                    <div>
                      <dt style={{ color: 'var(--la-ink-muted)' }}>{copy.download.fileSizeLabel}</dt>
                      <dd className="mt-1 font-mono-data font-medium" style={{ color: 'var(--la-ink)' }}>
                        {release.portable?.sizeLabel ?? '~92 MB'}
                      </dd>
                    </div>
                    <div>
                      <dt style={{ color: 'var(--la-ink-muted)' }}>{copy.download.systemReqLabel}</dt>
                      <dd className="mt-1 font-mono-data font-medium" style={{ color: 'var(--la-ink)' }}>
                        {copy.download.systemReqValue}
                      </dd>
                    </div>
                  </dl>
                </div>

                <div className="mt-6 space-y-3">
                  {portableReady ? (
                    <a
                      href={release.portable?.downloadUrl}
                      className="flex w-full items-center justify-center gap-2 rounded-xl border px-5 py-3.5 text-sm font-semibold transition-colors hover:border-[var(--la-border-gold)]"
                      style={{
                        borderColor: 'var(--la-border-strong)',
                        backgroundColor: 'var(--la-canvas)',
                        color: 'var(--la-ink)'
                      }}
                    >
                      <Download className="h-4 w-4" />
                      <span>
                        {copy.download.downloadBtn} ({release.portable?.name})
                      </span>
                    </a>
                  ) : (
                    <button
                      type="button"
                      disabled
                      className="flex w-full cursor-not-allowed items-center justify-center gap-2 rounded-xl border px-5 py-3.5 text-sm font-semibold opacity-60"
                      style={{
                        borderColor: 'var(--la-border-strong)',
                        backgroundColor: 'var(--la-canvas)',
                        color: 'var(--la-ink)'
                      }}
                    >
                      <Download className="h-4 w-4" />
                      <span>
                        {copy.download.unavailableBtn} ({release.tagName})
                      </span>
                    </button>
                  )}

                  {release.portable?.sha256 && (
                    <button
                      type="button"
                      onClick={() => handleCopySha('portable', release.portable!.sha256!)}
                      className="flex w-full items-center justify-between rounded-lg border px-3 py-2 font-mono-data text-[11px] transition-colors cursor-pointer hover:border-[var(--la-border-gold)]"
                      style={{ borderColor: 'var(--la-border)', color: 'var(--la-ink-muted)' }}
                    >
                      <span className="truncate pr-3">SHA-256: {release.portable.sha256}</span>
                      <span className="inline-flex shrink-0 items-center gap-1" style={{ color: 'var(--la-accent)' }}>
                        {copiedKey === 'portable' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                        {copiedKey === 'portable' ? copy.download.copiedSha : copy.download.copySha}
                      </span>
                    </button>
                  )}
                </div>
              </div>
              </Tilt3D>
            </div>

            {!release.repoConfigured && (
              <p className="mt-4 font-mono-data text-xs" style={{ color: 'var(--la-ink-muted)' }}>
                {copy.download.unavailableHint}
              </p>
            )}

            {/* Editorial Release Notes + Compact SmartScreen Notice */}
            <div className="mt-14 border-t pt-10" style={{ borderColor: 'var(--la-border)' }}>
              <div className="flex flex-wrap items-baseline justify-between gap-3">
                <h3 className="font-display text-2xl tracking-[-0.01em]" style={{ color: 'var(--la-ink)' }}>
                  {copy.download.changelogHeading}{' '}
                  <span className="font-mono-data text-sm font-normal" style={{ color: 'var(--la-accent)' }}>
                    {release.tagName}
                  </span>
                </h3>
                {release.repoConfigured && (
                  <a
                    href={release.releasesIndexUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium hover:underline"
                    style={{ color: 'var(--la-accent)' }}
                  >
                    <span>{copy.download.allReleasesLink}</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>

              <ul className="mt-6 divide-y border-y" style={{ borderColor: 'var(--la-border)' }}>
                {release.highlights[lang].map((item, idx) => (
                  <li
                    key={item.title || item.detail}
                    className="grid grid-cols-1 gap-2 py-4 md:grid-cols-[260px_1fr] md:gap-8"
                    style={{ borderColor: idx > 0 ? 'var(--la-border)' : undefined }}
                  >
                    <div className="text-sm font-semibold" style={{ color: 'var(--la-ink)' }}>
                      {item.title || `${copy.download.changelogHeading} ${idx + 1}`}
                    </div>
                    <p className="max-w-prose text-sm leading-relaxed" style={{ color: 'var(--la-ink-secondary)' }}>
                      {item.detail}
                    </p>
                  </li>
                ))}
              </ul>

              <div
                className="mt-8 flex flex-col gap-2 rounded-xl border px-5 py-4 sm:flex-row sm:items-start sm:gap-4"
                style={{ borderColor: 'var(--la-border)', backgroundColor: 'var(--la-surface-subtle)' }}
              >
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" style={{ color: 'var(--la-accent)' }} />
                <div className="text-xs leading-relaxed sm:text-sm" style={{ color: 'var(--la-ink-secondary)' }}>
                  <span className="font-semibold" style={{ color: 'var(--la-ink)' }}>
                    {copy.download.smartScreenTitle}.{' '}
                  </span>
                  {copy.download.smartScreenBody}
                </div>
              </div>
            </div>
          </Reveal3D>
        </section>

        {/* FAQ Section */}
        <section id="faq" className="scroll-mt-20">
          <Reveal3D className="mx-auto max-w-4xl px-5 py-20 sm:px-8 sm:py-24">
            <div className="max-w-2xl">
              <h2 className="font-display text-3xl leading-[1.15] tracking-[-0.015em] sm:text-4xl">
                {copy.faq.heading}
              </h2>
              <p className="mt-3 text-sm leading-relaxed sm:text-base" style={{ color: 'var(--la-ink-secondary)' }}>
                {copy.faq.subtitle}
              </p>
            </div>

            <div className="mt-10 divide-y border-y" style={{ borderColor: 'var(--la-border)' }}>
              {copy.faq.items.map((item, idx) => {
                const isOpen = openFaq === idx
                return (
                  <div key={item.question} style={{ borderColor: 'var(--la-border)' }}>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      className="flex w-full items-center justify-between gap-4 py-5 text-left text-sm font-semibold transition-colors cursor-pointer sm:text-base"
                      style={{ color: 'var(--la-ink)' }}
                    >
                      <span>{item.question}</span>
                      <ChevronDown
                        className="h-4 w-4 shrink-0 transition-transform duration-200"
                        style={{
                          color: 'var(--la-accent)',
                          transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)'
                        }}
                      />
                    </button>
                    {isOpen && (
                      <div
                        className="pb-5 pr-8 text-sm leading-relaxed"
                        style={{ color: 'var(--la-ink-secondary)' }}
                      >
                        {item.answer}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </Reveal3D>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t" style={{ borderColor: 'var(--la-border)', backgroundColor: 'var(--la-surface)' }}>
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-5 py-12 sm:px-8 md:grid-cols-[1.2fr_1.1fr_auto] md:items-start">
          <div>
            <div className="flex items-center gap-2.5">
              <img
                src="/logo.png"
                alt="LA Studio"
                width={24}
                height={24}
                className="h-6 w-6 rounded-md border object-cover"
                style={{ borderColor: 'var(--la-border-gold)' }}
              />
              <span className="text-sm font-semibold">LA Studio</span>
            </div>
            <p className="mt-2.5 max-w-sm text-xs leading-relaxed" style={{ color: 'var(--la-ink-secondary)' }}>
              {copy.footer.tagline}
            </p>
          </div>

          <div>
            <div className="text-xs font-semibold" style={{ color: 'var(--la-ink)' }}>
              {copy.footer.contactHeading}
            </div>
            <ul className="mt-3 space-y-2 text-xs" style={{ color: 'var(--la-ink-secondary)' }}>
              <li>
                <a
                  href="mailto:pustakawanganteng.workspace@gmail.com"
                  className="inline-flex items-center gap-2 transition-colors hover:text-[var(--la-accent)]"
                >
                  <Mail className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--la-accent)' }} />
                  <span className="break-all">pustakawanganteng.workspace@gmail.com</span>
                </a>
              </li>
              <li>
                <a
                  href="https://www.linkedin.com/in/muhammad-dimas-alfathir"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 transition-colors hover:text-[var(--la-accent)]"
                >
                  <Linkedin className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--la-accent)' }} />
                  <span>Muhammad Dimas Alfathir, S.SI</span>
                </a>
              </li>
              <li>
                <a
                  href="https://github.com/coollibrarian"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 transition-colors hover:text-[var(--la-accent)]"
                >
                  <Github className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--la-accent)' }} />
                  <span>coollibrarian</span>
                </a>
              </li>
            </ul>
          </div>

          <div className="flex flex-col items-start gap-4 md:items-end">
            <div className="flex flex-wrap gap-5 text-xs font-medium" style={{ color: 'var(--la-ink-secondary)' }}>
              <a href="#features" className="hover:text-[var(--la-ink)]">
                {copy.footer.links.features}
              </a>
              <a href="#download" className="hover:text-[var(--la-ink)]">
                {copy.footer.links.download}
              </a>
              <a href="#faq" className="hover:text-[var(--la-ink)]">
                {copy.footer.links.faq}
              </a>
              {release.repoConfigured && (
                <a
                  href={release.releasesIndexUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-[var(--la-ink)]"
                >
                  {copy.footer.links.releases}
                </a>
              )}
            </div>
            <p className="text-xs" style={{ color: 'var(--la-ink-muted)' }}>
              © {new Date().getFullYear()} {copy.footer.copyright}
            </p>
          </div>
        </div>
      </footer>

      {/* Floating Scroll-to-Top Button */}
      <button
        type="button"
        onClick={scrollToTop}
        aria-label={copy.footer.builtFor}
        title={copy.footer.builtFor}
        className="fixed right-5 bottom-5 z-40 inline-flex items-center gap-2 rounded-full border px-3.5 py-2.5 text-xs font-medium transition-all duration-300 cursor-pointer hover:-translate-y-0.5 sm:right-7 sm:bottom-7"
        style={{
          borderColor: 'var(--la-border-gold-strong)',
          backgroundColor: 'var(--la-surface)',
          color: 'var(--la-ink)',
          boxShadow: 'var(--la-shadow-card)',
          opacity: showScrollTop ? 1 : 0,
          transform: showScrollTop ? 'translateY(0)' : 'translateY(14px)',
          pointerEvents: showScrollTop ? 'auto' : 'none'
        }}
      >
        <ArrowUp className="h-3.5 w-3.5" style={{ color: 'var(--la-accent)' }} />
        <span className="hidden sm:inline">{copy.footer.builtFor}</span>
      </button>
    </div>
  )
}

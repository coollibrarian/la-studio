import type { Metadata } from 'next'
import { JetBrains_Mono, Newsreader, Plus_Jakarta_Sans } from 'next/font/google'
import './globals.css'

const newsreader = Newsreader({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  style: ['normal', 'italic'],
  variable: '--font-serif',
  display: 'swap'
})

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sans',
  display: 'swap'
})

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-mono',
  display: 'swap'
})

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://lastudio.vercel.app'

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: 'LA Studio | Aplikasi Desktop Perpustakaan dan Kearsipan',
  description:
    'Katalogisasi ISBN dan DDC, cetak label punggung dan barcode, kalkulator retensi JRA standar ANRI, ekspor SLiMS dan SRIKANDI, OCR luring, PDF Toolkit, serta sinkronisasi tim untuk Windows.',
  keywords: [
    'LA Studio',
    'aplikasi perpustakaan',
    'aplikasi kearsipan',
    'katalog buku DDC',
    'SLiMS CSV',
    'INLISLite',
    'MARC21',
    'JRA ANRI',
    'SRIKANDI CSV',
    'cetak label buku'
  ],
  openGraph: {
    title: 'LA Studio',
    description:
      'Aplikasi desktop lokal untuk pengelolaan perpustakaan dan kearsipan di Indonesia.',
    type: 'website',
    locale: 'id_ID',
    images: [{ url: '/logo.png', width: 512, height: 512, alt: 'LA Studio' }]
  }
}

const THEME_INIT_SCRIPT = `
(function () {
  try {
    var saved = localStorage.getItem('la-web-theme');
    if (saved === 'light') {
      document.documentElement.classList.remove('dark');
    } else {
      document.documentElement.classList.add('dark');
    }
  } catch (e) {}
})();
`

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="id"
      className={`dark ${newsreader.variable} ${plusJakartaSans.variable} ${jetbrainsMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="antialiased">{children}</body>
    </html>
  )
}

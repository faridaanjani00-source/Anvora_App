import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'
import { ANVORA_LOGO_SRC } from '@/lib/brand'
import './globals.css'

export const metadata: Metadata = {
  title: {
    default: 'ANVORA — Personal Finance Management',
    template: '%s | ANVORA',
  },
  applicationName: 'ANVORA',
  description:
    'Di Balik Angka, Ada Kendali. Aplikasi pengelolaan keuangan pribadi modern: transaksi, anggaran, target tabungan, tagihan, utang piutang, analisis, dan laporan.',
  manifest: '/manifest.webmanifest',
  icons: {
    icon: [{ url: ANVORA_LOGO_SRC, sizes: '1024x1024', type: 'image/png' }],
    shortcut: [ANVORA_LOGO_SRC],
    apple: [{ url: ANVORA_LOGO_SRC, sizes: '1024x1024', type: 'image/png' }],
  },
}

export const viewport: Viewport = {
  themeColor: '#D96C91',
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  )
}

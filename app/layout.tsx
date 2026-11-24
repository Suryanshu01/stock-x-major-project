import type { Metadata } from 'next'
import type { CSSProperties } from 'react'
import './globals.css'

export const metadata: Metadata = {
  title: 'STOCK X — Modern Equity Investment Research',
  description: 'The operating system for modern stock research. Grounded fundamental decision memos and interactive DataPulse Agent for retail and institutional investors.',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body
        className="min-h-screen bg-stock-canvas font-sans text-stock-ink antialiased selection:bg-stock-lime selection:text-stock-ink"
        style={{
          ['--font-sans']: '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
          ['--font-mono']: '"JetBrains Mono", "SFMono-Regular", Consolas, monospace',
        } as CSSProperties}
      >
        {children}
      </body>
    </html>
  )
}

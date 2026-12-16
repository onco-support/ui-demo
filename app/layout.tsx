import type { Metadata, Viewport } from 'next'
import '../frontend/src/renderer/src/assets/main.css'

export const metadata: Metadata = {
  title: 'Onco Support – RECIST 1.1',
  description: 'Weryfikacja opisów radiologicznych i ocena odpowiedzi na leczenie.',
  robots: { index: false, follow: false },
}
export const viewport: Viewport = { colorScheme: 'light', themeColor: '#e6eef6' }

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="pl" className="bg-surface-page"><body className="font-sans antialiased">{children}</body></html>
}

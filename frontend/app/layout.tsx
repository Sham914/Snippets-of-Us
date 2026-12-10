import type { Metadata, Viewport } from 'next';
import '@fontsource-variable/inter';
import './globals.css';
import { Providers } from '@/components/providers';
import { SiteHeader } from '@/components/site-header';
import { CookieConsent } from '@/components/cookie-consent';
import { Analytics } from '@vercel/analytics/next';

export const metadata: Metadata = {
  title: { default: 'Snippets of Us', template: '%s · Snippets of Us' },
  description: 'Everyone’s photos and videos from a trip, together in one shared room.',
};

export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-dvh">
        <Providers>
          <SiteHeader />
          <main className="mx-auto w-full max-w-5xl px-4 pb-28 sm:px-6">{children}</main>
          <CookieConsent />
        </Providers>
        <Analytics />
      </body>
    </html>
  );
}

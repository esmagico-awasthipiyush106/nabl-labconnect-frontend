import type { Metadata, Viewport } from 'next';
import { IBM_Plex_Sans } from 'next/font/google';
import { ToastProvider } from '@/components/ui';
import { FilePreviewProvider } from '@/features/files/FilePreview';
import { QueryProvider } from '@/lib/query-provider';
import { THEME_INIT_SCRIPT } from '@/lib/theme-init';
import './globals.css';

// latin-ext carries the rupee sign (U+20B9).
const plex = IBM_Plex_Sans({
  subsets: ['latin', 'latin-ext'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-plex',
  display: 'swap',
});

export const metadata: Metadata = {
  title: { default: 'Lab Connect', template: '%s · Lab Connect' },
  description: 'Find a NABL-accredited lab, book the test, pay online, send the sample and get the lab’s report.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    // data-theme is set by the inline script before React hydrates, hence suppressHydrationWarning.
    <html lang="en" className={plex.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body>
        <QueryProvider>
          <ToastProvider>
            <FilePreviewProvider>{children}</FilePreviewProvider>
          </ToastProvider>
        </QueryProvider>
      </body>
    </html>
  );
}

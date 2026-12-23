import { RootProvider } from 'fumadocs-ui/provider/next';
import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { RELEASES_FEED_PATH, RELEASES_FEED_TITLE } from '@/lib/feed';
import { FRAMEWORK_SCRIPT } from '@/lib/framework';
import { PAGE_TAB_SCRIPT } from '@/lib/page-tabs';
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from '@/lib/site';

import '../global.css';

const HOME_TITLE = 'Artui: accessibility-first custom elements';

export const metadata: Metadata = {
  // Makes the canonical links and the social image URLs absolute.
  metadataBase: new URL(SITE_URL),
  title: {
    default: HOME_TITLE,
    template: '%s - Artui',
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  alternates: {
    canonical: '/',
    types: { 'application/rss+xml': [{ url: RELEASES_FEED_PATH, title: RELEASES_FEED_TITLE }] },
  },
  openGraph: {
    type: 'website',
    siteName: SITE_NAME,
    title: HOME_TITLE,
    description: SITE_DESCRIPTION,
    url: '/',
    locale: 'en',
  },
  twitter: { card: 'summary_large_image' },
};

// <meta name="color-scheme" content="light dark">: tells the browser before any CSS arrives that
// the docs have both schemes, so the canvas, the scrollbars and the form controls start out in
// the visitor's scheme.
export const viewport: Viewport = {
  colorScheme: 'light dark',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    // data-scroll-behavior: Gesso's layout.css scrolls <html> smoothly; with this attribute Next
    // turns that off while it moves to a new page, so a link opens at the top at once.
    <html lang="en" data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        {/* Sets data-framework on <html> while the page is parsed, before anything paints, so the
            page opens on the visitor's framework. */}
        {/* biome-ignore lint/security/noDangerouslySetInnerHtml: a fixed string from lib/framework.ts, no visitor input */}
        <script dangerouslySetInnerHTML={{ __html: FRAMEWORK_SCRIPT }} />
        {/* Sets data-page-tab on <html> the same way, so a component page opens on its tab. */}
        {/* biome-ignore lint/security/noDangerouslySetInnerHtml: a fixed string from lib/page-tabs.ts, no visitor input */}
        <script dangerouslySetInnerHTML={{ __html: PAGE_TAB_SCRIPT }} />
      </head>
      <body>
        {/* The pages are sent whole, so they can be read without JavaScript. This line says
            what can't be used then. Only a browser that runs no scripts shows it
            (.no-js in global.css). */}
        <noscript className="no-js" data-paint="deep">
          JavaScript is off, so search, the light and dark switch, the framework menu and the live
          demos don’t work. The docs themselves are all here to read, with the examples in plain
          HTML.
        </noscript>
        <RootProvider>{children}</RootProvider>
      </body>
    </html>
  );
}

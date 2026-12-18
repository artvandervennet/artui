import { RootProvider } from 'fumadocs-ui/provider/next';
import type { Viewport } from 'next';
import type { ReactNode } from 'react';

import { FRAMEWORK_SCRIPT } from '@/lib/framework';
import { PAGE_TAB_SCRIPT } from '@/lib/page-tabs';

import './global.css';

export const metadata = {
  title: {
    default: 'Artui: accessibility-first custom elements',
    template: '%s - Artui',
  },
  description:
    'Accessible custom elements for plain HTML, React, Vue, Svelte and Angular, copied into your project by a CLI. Misuse is a compile error in React and Vue and a visible error in development everywhere.',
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

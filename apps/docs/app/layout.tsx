import { RootProvider } from 'fumadocs-ui/provider/next';
import type { Viewport } from 'next';
import type { ReactNode } from 'react';

import './global.css';

export const metadata = {
  title: 'Artui: accessibility-first React components',
  description: 'React components that treat inaccessibility as a compile-time error.',
};

// <meta name="color-scheme" content="light dark">: tells the browser before any CSS arrives that
// the docs have both schemes, so the canvas, the scrollbars and the form controls start out in
// the visitor's scheme.
export const viewport: Viewport = {
  colorScheme: 'light dark',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        {/* The pages are sent whole, so they can be read without JavaScript. This line says
            what can't be used then. Only a browser that runs no scripts shows it
            (.no-js in global.css). */}
        <noscript className="no-js" data-paint="deep">
          JavaScript is off, so search, the light and dark switch and the live demos don’t work. The
          docs themselves are all here to read.
        </noscript>
        <RootProvider>{children}</RootProvider>
      </body>
    </html>
  );
}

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
        <RootProvider>{children}</RootProvider>
      </body>
    </html>
  );
}

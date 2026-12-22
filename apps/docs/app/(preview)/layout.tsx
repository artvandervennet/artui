import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';

import { PreviewRuntime } from '@/components/preview/preview-runtime';

import './preview.css';

export const metadata: Metadata = {
  title: 'Preview',
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  colorScheme: 'light dark',
};

// Takes the scheme of the docs page around the frame while the page is parsed, so a dark page
// never shows a light frame first. Opened on its own, the page follows the device.
const SCHEME_SCRIPT = `(function(){var d;try{d=parent!==window?parent.document.documentElement.classList.contains('dark'):matchMedia('(prefers-color-scheme: dark)').matches}catch(e){d=matchMedia('(prefers-color-scheme: dark)').matches}document.documentElement.className=d?'dark':'light'})()`;

// Gives the frame the height of the demo as soon as its markup is parsed. The runtime keeps it
// right afterwards, but it only starts once the page's scripts have loaded: until then the frame
// would cut the demo off and scroll.
const SIZE_SCRIPT = `(function(){var f=window.frameElement,r=document.querySelector('[data-preview-root]');if(!f||!r)return;var h=r.querySelector('[data-preview-height]');f.style.blockSize=(h?h.getAttribute('data-preview-height'):Math.ceil(r.offsetHeight))+'px'})()`;

/**
 * The page inside a preview frame: artui's own CSS and nothing of the docs site, so a demo
 * looks as it does in a fresh project.
 */
export default function PreviewLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* biome-ignore lint/security/noDangerouslySetInnerHtml: a fixed string, no visitor input */}
        <script dangerouslySetInnerHTML={{ __html: SCHEME_SCRIPT }} />
      </head>
      <body>
        <PreviewRuntime>{children}</PreviewRuntime>
        {/* biome-ignore lint/security/noDangerouslySetInnerHtml: a fixed string, no visitor input */}
        <script dangerouslySetInnerHTML={{ __html: SIZE_SCRIPT }} />
      </body>
    </html>
  );
}

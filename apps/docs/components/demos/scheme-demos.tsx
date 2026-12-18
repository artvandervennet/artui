'use client';

import { Scheme } from '@artui/registry';

import type { ReactNode } from 'react';

// The demos switch their own attribute on <html>, not data-scheme, so they repaint only the
// preview below them. They also write the page's color-scheme meta, as every switch does, but
// the docs' CSS sets color-scheme on :root, which wins over the meta. They remember nothing.
export const DEMO_SCHEME_ATTRIBUTE = 'data-artui-demo-scheme';

// A pretend page: light-dark() follows color-scheme, which follows the demo attribute.
const PREVIEW_CLASS = [
  'w-full max-w-xs rounded-lg border p-4 text-sm',
  '[color-scheme:light_dark]',
  '[:root[data-artui-demo-scheme=light]_&]:[color-scheme:light]',
  '[:root[data-artui-demo-scheme=dark]_&]:[color-scheme:dark]',
  'bg-[light-dark(#ffffff,#18181b)] text-[light-dark(#18181b,#f4f4f5)] border-[light-dark(#e4e4e7,#3f3f46)]',
].join(' ');

export function SchemePreview({ children }: { children?: ReactNode }) {
  return (
    <div className={PREVIEW_CLASS}>
      <p className="m-0 font-medium">A page in the chosen scheme</p>
      <p className="m-0 mt-1 opacity-80">System follows your device setting.</p>
      {children}
    </div>
  );
}

export function SchemeUsageDemo() {
  return (
    <div className="flex flex-col items-center gap-4">
      <Scheme attribute={DEMO_SCHEME_ATTRIBUTE} />
      <SchemePreview />
    </div>
  );
}

export function SchemeChoiceDemo() {
  return (
    <div className="flex flex-col items-center gap-4">
      <Scheme.Choice legend="Colour scheme" attribute={DEMO_SCHEME_ATTRIBUTE} />
      <SchemePreview />
    </div>
  );
}

export function SchemeWordingDemo() {
  return (
    <div className="flex flex-col items-center gap-4">
      <Scheme
        attribute={DEMO_SCHEME_ATTRIBUTE}
        buttonLabel="Kleurschema: {scheme}. Kies {next}."
        autoLabel="Systeem"
        lightLabel="Licht"
        darkLabel="Donker"
      />
      <SchemePreview />
    </div>
  );
}

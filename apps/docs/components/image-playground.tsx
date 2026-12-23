'use client';

import { Image } from '@artui/registry';

import {
  Playground,
  type PlaygroundCode,
  PlaygroundTextField,
  PlaygroundToggle,
} from '@/components/playground';
import { usePlaygroundState } from '@/components/preview/use-playground-state';

const SRC = 'https://images.unsplash.com/photo-1505765050516-f72dcac9c60e?w=640&h=360&fit=crop';

// Mirrors FORBIDDEN_ALTS in image-element.ts, which the @artui/registry entry
// does not export, so the playground can detect invalid alt text.
const FORBIDDEN = ['', 'img', 'image', 'photo', 'picture', 'icon'] as const;

function isForbidden(value: string): boolean {
  return (FORBIDDEN as readonly string[]).includes(value.trim().toLowerCase());
}

const IMG_STYLE: React.CSSProperties = {
  borderRadius: '0.5rem',
  maxWidth: '100%',
  // The frame has no reset: without it the height attribute holds while the width shrinks.
  height: 'auto',
  display: 'block',
};

export function ImagePlayground() {
  const [decorative, setDecorative] = usePlaygroundState('image:decorative', false);
  const [alt, setAlt] = usePlaygroundState(
    'image:alt',
    'A mountain lake at dawn with mist rising off the still water',
  );
  const [loading, setLoading] = usePlaygroundState<'lazy' | 'eager'>('image:loading', 'lazy');

  const isInvalidAlt = !decorative && isForbidden(alt);

  const consoleError =
    alt.trim() === ''
      ? 'Alt text is empty or contains only whitespace.'
      : `'${alt}' is not meaningful alt text. Describe what the image shows.`;

  const text = escapeHtml(alt);
  const markup = getMarkup(decorative, text, loading);
  const code: PlaygroundCode = {
    html: markup,
    react: getLayerCode(decorative, text, loading, (value) => `{${value}}`),
    vue: getVueCode(getLayerCode(decorative, text, loading, (value) => `"${value}"`)),
    svelte: markup,
    angular: getAngularCode(markup),
  };

  return (
    <Playground
      name="ImagePlayground"
      previewClass="bg-fd-card p-8 min-h-[240px] flex items-center justify-center"
      preview={
        decorative ? (
          <Image
            src={SRC}
            decorative
            loading={loading}
            width={480}
            height={270}
            style={IMG_STYLE}
          />
        ) : isInvalidAlt ? (
          // Replicates withErrorOverlay DOM output without firing console.error
          <span style={{ position: 'relative', display: 'inline-block' }}>
            {/* biome-ignore lint/performance/noImgElement: intentional raw <img> to replicate error-overlay DOM without Next.js optimization */}
            <img src={SRC} alt="" width={480} height={270} loading={loading} style={IMG_STYLE} />
            <span
              aria-hidden="true"
              style={{
                position: 'absolute',
                inset: 0,
                background: '#d62828',
                pointerEvents: 'none',
              }}
            />
          </span>
        ) : (
          <Image src={SRC} alt={alt} loading={loading} width={480} height={270} style={IMG_STYLE} />
        )
      }
      code={code}
      controls={
        <>
          <PlaygroundToggle
            label="decorative"
            options={['false', 'true'] as const}
            value={decorative ? 'true' : 'false'}
            onChange={(v) => setDecorative(v === 'true')}
          />
          <PlaygroundTextField
            label="alt"
            value={alt}
            onChange={setAlt}
            disabled={decorative}
            placeholder="Describe what the image shows…"
            hint={
              isInvalidAlt ? (
                <p className="text-xs text-amber-600 dark:text-amber-400">
                  &#9888; Forbidden alt: the error overlay appears in development
                </p>
              ) : undefined
            }
          />
          <PlaygroundToggle
            label="loading"
            options={['lazy', 'eager'] as const}
            value={loading}
            onChange={setLoading}
          />
          {isInvalidAlt && (
            <div className="px-4 py-3">
              <div className="rounded-md border border-red-800/40 bg-red-50 px-3 py-2 font-mono text-xs text-red-800 dark:border-red-900/40 dark:bg-red-950/20 dark:text-red-400">
                &#x2715;&nbsp;[artui] &lt;artui-image&gt; [WCAG&nbsp;1.1.1]:&nbsp;{consoleError}
              </div>
            </div>
          )}
        </>
      }
    />
  );
}

/** `<Image>` for the React and Vue layers; they differ only in how a number is written. */
function getLayerCode(
  decorative: boolean,
  alt: string,
  loading: 'lazy' | 'eager',
  toNumber: (value: number) => string,
): string {
  const lines = ['<Image', `  src="${SRC}"`];
  lines.push(decorative ? '  decorative' : `  alt="${alt}"`);
  if (loading === 'eager') lines.push('  loading="eager"');
  lines.push(`  width=${toNumber(480)}`, `  height=${toNumber(270)}`, '/>');
  return lines.join('\n');
}

/** The element markup, the same in plain HTML and in Svelte and Angular templates. */
function getMarkup(decorative: boolean, alt: string, loading: 'lazy' | 'eager'): string {
  return [
    `<artui-image${decorative ? ' decorative' : ''}>`,
    `  <img src="${SRC}" alt="${decorative ? '' : alt}" width="480" height="270" loading="${loading}">`,
    '</artui-image>',
  ].join('\n');
}

function getVueCode(template: string): string {
  return [
    '<script setup lang="ts">',
    "import Image from '@/components/ui/vue/image.vue';",
    '</script>',
    '',
    '<template>',
    indent(template, 1),
    '</template>',
  ].join('\n');
}

function getAngularCode(markup: string): string {
  return [
    "import { Component, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';",
    '',
    '@Component({',
    "  selector: 'app-photo',",
    '  schemas: [CUSTOM_ELEMENTS_SCHEMA],',
    '  template: `',
    indent(markup, 2),
    '  `,',
    '})',
    'export class Photo {}',
  ].join('\n');
}

function indent(code: string, depth: number): string {
  const prefix = '  '.repeat(depth);
  return code
    .split('\n')
    .map((line) => prefix + line)
    .join('\n');
}

function escapeHtml(text: string): string {
  return text.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
}

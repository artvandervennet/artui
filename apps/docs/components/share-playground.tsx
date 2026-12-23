'use client';

import { Share } from '@artui/registry';
import { Share2 } from 'lucide-react';

import { Playground, type PlaygroundCode, PlaygroundToggle } from '@/components/playground';
import { usePlaygroundState } from '@/components/preview/use-playground-state';

type NameMode = 'wordings' | 'text' | 'icon';
type UrlOption = 'this page' | 'path';

const NAME_MODES: NameMode[] = ['wordings', 'text', 'icon'];
const URL_OPTIONS: UrlOption[] = ['this page', 'path'];

const WORDINGS = { share: 'Share', copy: 'Copy link', copied: 'Copied' } as const;
const TEXT = 'Here is my wishlist.';
const PATH = '/docs/components/share';
// The share icon as each framework writes it with Lucide.
const ICONS = {
  html: '<i data-lucide="share-2"></i>',
  component: '<Share2 />',
  angular: '<svg lucideShare2></svg>',
};

type CodeOptions = {
  nameMode: NameMode;
  url: string | undefined;
  hasText: boolean;
  isCopyOnly: boolean;
};

export function SharePlayground() {
  const [nameMode, setNameMode] = usePlaygroundState<NameMode>('share:nameMode', 'wordings');
  const [urlOption, setUrlOption] = usePlaygroundState<UrlOption>('share:urlOption', 'this page');
  const [hasText, setHasText] = usePlaygroundState('share:hasText', true);
  const [isCopyOnly, setIsCopyOnly] = usePlaygroundState('share:isCopyOnly', false);
  const [via, setVia] = usePlaygroundState('share:via', '');

  const options: CodeOptions = {
    nameMode,
    url: urlOption === 'path' ? PATH : undefined,
    hasText,
    isCopyOnly,
  };
  const isIcon = nameMode !== 'text';
  const code: PlaygroundCode = {
    html: [
      getMarkup(options, ICONS.html),
      ...(isIcon
        ? [
            '<script type="module">',
            "  import { createIcons, Share2 } from 'lucide';",
            '  createIcons({ icons: { Share2 } });',
            '</script>',
          ]
        : []),
    ].join('\n'),
    react: getReactCode(options),
    vue: getVueCode(options),
    svelte: [
      ...(isIcon
        ? ['<script>', "  import Share2 from '@lucide/svelte/icons/share-2';", '</script>', '']
        : []),
      getMarkup(options, ICONS.component),
    ].join('\n'),
    angular: getAngularCode(getMarkup(options, ICONS.angular), isIcon),
  };

  const common = {
    url: options.url,
    text: hasText ? TEXT : undefined,
    copyOnly: isCopyOnly,
    onShare: ({ via: how }: { via: string }) => setVia(how),
  };

  return (
    <Playground
      name="SharePlayground"
      previewClass="bg-fd-card p-8 min-h-[220px] flex flex-col items-center justify-center gap-4"
      preview={
        <>
          {nameMode === 'wordings' && (
            <Share
              {...common}
              wordings={isCopyOnly ? { copy: WORDINGS.copy, copied: WORDINGS.copied } : WORDINGS}
              icon={<Share2 />}
            />
          )}
          {nameMode === 'text' && <Share {...common}>Share this page</Share>}
          {nameMode === 'icon' && (
            <Share {...common} aria-label="Share this page" icon={<Share2 />} />
          )}
          <p className="text-xs text-fd-muted-foreground">
            Press it with <kbd className="font-mono">Enter</kbd> or{' '}
            <kbd className="font-mono">Space</kbd>. Without a share sheet it copies the link and
            says &ldquo;Link copied&rdquo;.
          </p>
          <output className="text-xs text-fd-muted-foreground">
            {via ? `artui-share: via "${via}"` : ''}
          </output>
        </>
      }
      code={code}
      controls={
        <>
          <PlaygroundToggle
            label="button name"
            options={NAME_MODES}
            value={nameMode}
            onChange={setNameMode}
          />
          <PlaygroundToggle
            label="url"
            options={URL_OPTIONS}
            value={urlOption}
            onChange={setUrlOption}
          />
          <PlaygroundToggle
            label="text"
            options={['none', 'with text'] as const}
            value={hasText ? 'with text' : 'none'}
            onChange={(value) => setHasText(value === 'with text')}
          />
          <PlaygroundToggle
            label="copy only"
            options={['true', 'false'] as const}
            value={isCopyOnly ? 'true' : 'false'}
            onChange={(value) => setIsCopyOnly(value === 'true')}
          />
        </>
      }
    />
  );
}

function getWordingEntries(isCopyOnly: boolean): [string, string][] {
  const entries = Object.entries(WORDINGS);
  return isCopyOnly ? entries.filter(([state]) => state !== 'share') : entries;
}

function getReactCode({ nameMode, url, hasText, isCopyOnly }: CodeOptions): string {
  const props = [
    ...(url ? [`url="${url}"`] : []),
    ...(hasText ? [`text="${TEXT}"`] : []),
    ...(isCopyOnly ? ['copyOnly'] : []),
  ];
  const wordings = getWordingEntries(isCopyOnly)
    .map(([state, words]) => `${state}: '${words}'`)
    .join(', ');
  const body =
    nameMode === 'wordings'
      ? [
          '<Share',
          ...props.map((prop) => `  ${prop}`),
          `  wordings={{ ${wordings} }}`,
          `  icon={${ICONS.component}}`,
          '/>',
        ]
      : nameMode === 'text'
        ? ['<Share', ...props.map((prop) => `  ${prop}`), '>', '  Share this page', '</Share>']
        : [
            '<Share',
            ...props.map((prop) => `  ${prop}`),
            '  aria-label="Share this page"',
            `  icon={${ICONS.component}}`,
            '/>',
          ];
  return [
    ...(nameMode === 'text' ? [] : ["import { Share2 } from 'lucide-react';", '']),
    "import { Share } from '@/components/ui/react/share';",
    '',
    'export function ShareList() {',
    '  return (',
    ...body.map((line) => `    ${line}`),
    '  );',
    '}',
  ].join('\n');
}

function getVueCode({ nameMode, url, hasText, isCopyOnly }: CodeOptions): string {
  const props = [
    ...(url ? [`url="${url}"`] : []),
    ...(hasText ? [`text="${TEXT}"`] : []),
    ...(isCopyOnly ? ['copy-only'] : []),
  ];
  const wordings = getWordingEntries(isCopyOnly)
    .map(([state, words]) => `${state}: '${words}'`)
    .join(', ');
  const icon = `    <template #icon>${ICONS.component}</template>`;
  const opening = ['  <Share', ...props.map((prop) => `    ${prop}`)];
  const body =
    nameMode === 'wordings'
      ? [...opening, `    :wordings="{ ${wordings} }"`, '  >', icon, '  </Share>']
      : nameMode === 'text'
        ? [...opening, '  >', '    Share this page', '  </Share>']
        : [...opening, '    aria-label="Share this page"', '  >', icon, '  </Share>'];
  return [
    '<script setup lang="ts">',
    ...(nameMode === 'text' ? [] : ["import { Share2 } from '@lucide/vue';", '']),
    "import Share from '@/components/ui/vue/share.vue';",
    '</script>',
    '',
    '<template>',
    ...body,
    '</template>',
  ].join('\n');
}

/** The element markup, the same in plain HTML, Svelte and Angular templates but for the icon. */
function getMarkup({ nameMode, url, hasText, isCopyOnly }: CodeOptions, icon: string): string {
  const attributes = [
    ...(url ? [`url="${url}"`] : []),
    ...(hasText ? [`text="${TEXT}"`] : []),
    ...(isCopyOnly ? ['copy-only'] : []),
  ];
  const button =
    nameMode === 'wordings'
      ? [
          '  <button type="button">',
          `    ${icon}`,
          '    <span>',
          ...getWordingEntries(isCopyOnly).map(
            ([state, words]) => `      <span data-artui-wording="${state}">${words}</span>`,
          ),
          '    </span>',
          '  </button>',
        ]
      : nameMode === 'text'
        ? ['  <button type="button">Share this page</button>']
        : ['  <button type="button" aria-label="Share this page">', `    ${icon}`, '  </button>'];
  return [
    `<artui-share${attributes.map((attribute) => ` ${attribute}`).join('')}>`,
    ...button,
    '</artui-share>',
  ].join('\n');
}

function getAngularCode(markup: string, isIcon: boolean): string {
  return [
    "import { Component, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';",
    ...(isIcon ? ["import { LucideShare2 } from '@lucide/angular';"] : []),
    '',
    '@Component({',
    "  selector: 'app-share-list',",
    ...(isIcon ? ['  imports: [LucideShare2],'] : []),
    '  schemas: [CUSTOM_ELEMENTS_SCHEMA],',
    '  template: `',
    markup
      .split('\n')
      .map((line) => `    ${line}`)
      .join('\n'),
    '  `,',
    '})',
    'export class ShareList {}',
  ].join('\n');
}

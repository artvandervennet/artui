'use client';

import { Share } from '@artui/registry';

import { Playground, type PlaygroundCode, PlaygroundToggle } from '@/components/playground';
import { usePlaygroundState } from '@/components/preview/use-playground-state';

type NameMode = 'wordings' | 'text' | 'icon';
type UrlOption = 'this page' | 'path';

const NAME_MODES: NameMode[] = ['wordings', 'text', 'icon'];
const URL_OPTIONS: UrlOption[] = ['this page', 'path'];

const WORDINGS = { share: 'Share', copy: 'Copy link', copied: 'Copied' } as const;
const TEXT = 'Here is my wishlist.';
const PATH = '/docs/components/share';
const ICON_PATH =
  '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/>';

const SHARE_ICON = (
  <svg
    aria-hidden="true"
    viewBox="0 0 24 24"
    width="1em"
    height="1em"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <circle cx="18" cy="5" r="3" />
    <circle cx="6" cy="12" r="3" />
    <circle cx="18" cy="19" r="3" />
    <path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4" />
  </svg>
);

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
  const markup = getMarkup(options);
  const code: PlaygroundCode = {
    html: markup,
    react: getReactCode(options),
    vue: getVueCode(options),
    svelte: markup,
    angular: getAngularCode(markup),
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
              icon={SHARE_ICON}
            />
          )}
          {nameMode === 'text' && <Share {...common}>Share this page</Share>}
          {nameMode === 'icon' && (
            <Share {...common} aria-label="Share this page" icon={SHARE_ICON} />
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
          '  icon={<ShareIcon />}',
          '/>',
        ]
      : nameMode === 'text'
        ? ['<Share', ...props.map((prop) => `  ${prop}`), '>', '  Share this page', '</Share>']
        : [
            '<Share',
            ...props.map((prop) => `  ${prop}`),
            '  aria-label="Share this page"',
            '  icon={<ShareIcon />}',
            '/>',
          ];
  return [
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
  const icon = `    <template #icon><svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2">${ICON_PATH}</svg></template>`;
  const opening = ['  <Share', ...props.map((prop) => `    ${prop}`)];
  const body =
    nameMode === 'wordings'
      ? [...opening, `    :wordings="{ ${wordings} }"`, '  >', icon, '  </Share>']
      : nameMode === 'text'
        ? [...opening, '  >', '    Share this page', '  </Share>']
        : [...opening, '    aria-label="Share this page"', '  >', icon, '  </Share>'];
  return [
    '<script setup lang="ts">',
    "import Share from '@/components/ui/vue/share.vue';",
    '</script>',
    '',
    '<template>',
    ...body,
    '</template>',
  ].join('\n');
}

/** The element markup, the same in plain HTML, Svelte and Angular templates. */
function getMarkup({ nameMode, url, hasText, isCopyOnly }: CodeOptions): string {
  const attributes = [
    ...(url ? [`url="${url}"`] : []),
    ...(hasText ? [`text="${TEXT}"`] : []),
    ...(isCopyOnly ? ['copy-only'] : []),
  ];
  const icon = `<svg aria-hidden="true" viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2">${ICON_PATH}</svg>`;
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

function getAngularCode(markup: string): string {
  return [
    "import { Component, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';",
    '',
    '@Component({',
    "  selector: 'app-share-list',",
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

'use client';

import { Disclosure } from '@artui/registry';

import { Playground, type PlaygroundCode, PlaygroundToggle } from '@/components/playground';
import { usePlaygroundState } from '@/components/preview/use-playground-state';

type Shape = 'details' | 'heading';
type Wording = 'one' | 'per state';

const SHAPES: Shape[] = ['details', 'heading'];
const WORDINGS: Wording[] = ['one', 'per state'];

const CONTENT = 'Ten years later we moved into the old print works on the canal.';

interface Settings {
  shape: Shape;
  wording: Wording;
  isOpen: boolean;
}

export function DisclosurePlayground() {
  const [shape, setShape] = usePlaygroundState<Shape>('disclosure:shape', 'details');
  const [wording, setWording] = usePlaygroundState<Wording>('disclosure:wording', 'per state');
  const [isOpen, setIsOpen] = usePlaygroundState('disclosure:isOpen', false);

  const settings: Settings = { shape, wording, isOpen };
  const markup = getMarkup(settings);
  const code: PlaygroundCode = {
    html: markup,
    react: getReactCode(settings),
    vue: getVueCode(settings),
    svelte: markup,
    angular: getAngularCode(markup),
  };
  const [summary, openSummary] = getWords(wording);

  return (
    <Playground
      name="DisclosurePlayground"
      previewClass="bg-fd-card p-6 min-h-[180px]"
      preview={
        // The key starts it over when a setting changes, as defaultOpen applies once.
        <div className="w-full" key={`${shape}-${wording}-${isOpen}`}>
          {shape === 'details' ? (
            <Disclosure summary={summary} openSummary={openSummary} defaultOpen={isOpen}>
              <p>{CONTENT}</p>
            </Disclosure>
          ) : (
            <Disclosure
              summary={summary}
              openSummary={openSummary}
              defaultOpen={isOpen}
              headingLevel={3}
            >
              <p>{CONTENT}</p>
            </Disclosure>
          )}
        </div>
      }
      code={code}
      controls={
        <>
          <PlaygroundToggle label="shape" options={SHAPES} value={shape} onChange={setShape} />
          <PlaygroundToggle
            label="wording"
            options={WORDINGS}
            value={wording}
            onChange={setWording}
          />
          <PlaygroundToggle
            label="default open"
            options={['off', 'on'] as const}
            value={isOpen ? 'on' : 'off'}
            onChange={(v) => setIsOpen(v === 'on')}
          />
        </>
      }
    />
  );
}

function getWords(wording: Wording): [string, string | undefined] {
  return wording === 'one' ? ['Our move to the canal', undefined] : ['Show more', 'Show less'];
}

function getReactCode({ shape, wording, isOpen }: Settings): string {
  const [summary, openSummary] = getWords(wording);
  const props = [
    `summary="${summary}"`,
    openSummary ? `openSummary="${openSummary}"` : '',
    shape === 'heading' ? 'headingLevel={3}' : '',
    isOpen ? 'defaultOpen' : '',
  ].filter(Boolean);
  return [`<Disclosure ${props.join(' ')}>`, `  <p>${CONTENT}</p>`, '</Disclosure>'].join('\n');
}

function getVueCode({ shape, wording, isOpen }: Settings): string {
  const [summary, openSummary] = getWords(wording);
  const props = [
    `summary="${summary}"`,
    openSummary ? `open-summary="${openSummary}"` : '',
    shape === 'heading' ? ':heading-level="3"' : '',
    isOpen ? 'default-open' : '',
  ].filter(Boolean);
  return [
    '<script setup lang="ts">',
    "import Disclosure from '@/components/ui/vue/disclosure.vue';",
    '</script>',
    '',
    '<template>',
    `  <Disclosure ${props.join(' ')}>`,
    `    <p>${CONTENT}</p>`,
    '  </Disclosure>',
    '</template>',
  ].join('\n');
}

/** The element markup, the same in plain HTML and in Svelte and Angular templates. */
function getMarkup({ shape, wording, isOpen }: Settings): string {
  const [summary, openSummary] = getWords(wording);
  const words = openSummary
    ? `<span data-artui-when="closed">${summary}</span><span data-artui-when="open">${openSummary}</span>`
    : summary;
  if (shape === 'heading') {
    return [
      '<artui-disclosure>',
      '  <h3>',
      `    <button type="button" commandfor="move-panel" command="--toggle"${isOpen ? ' aria-expanded="true"' : ''}>${words}</button>`,
      '  </h3>',
      `  <div id="move-panel"${isOpen ? '' : ' hidden="until-found"'}>`,
      `    <p>${CONTENT}</p>`,
      '  </div>',
      '</artui-disclosure>',
    ].join('\n');
  }
  return [
    '<artui-disclosure>',
    `  <details${isOpen ? ' open' : ''}>`,
    `    <summary>${words}</summary>`,
    `    <p>${CONTENT}</p>`,
    '  </details>',
    '</artui-disclosure>',
  ].join('\n');
}

function getAngularCode(markup: string): string {
  return [
    "import { Component, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';",
    '',
    '@Component({',
    "  selector: 'app-story',",
    '  schemas: [CUSTOM_ELEMENTS_SCHEMA],',
    '  template: `',
    indent(markup, 2),
    '  `,',
    '})',
    'export class Story {}',
  ].join('\n');
}

function indent(code: string, depth: number): string {
  const prefix = '  '.repeat(depth);
  return code
    .split('\n')
    .map((line) => prefix + line)
    .join('\n');
}

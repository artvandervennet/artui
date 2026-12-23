'use client';

import { Scheme } from '@artui/registry';

import { DEMO_SCHEME_ATTRIBUTE, SchemePreview } from '@/components/demos/scheme-demos';
import { Playground, type PlaygroundCode, PlaygroundToggle } from '@/components/playground';
import { usePlaygroundState } from '@/components/preview/use-playground-state';

type Shape = 'button' | 'choice';
type Wording = 'english' | 'dutch';

const SHAPES: Shape[] = ['button', 'choice'];
const WORDINGS: Wording[] = ['english', 'dutch'];
// Kept apart from a real site's key, so trying `remember` here changes nothing elsewhere.
const DEMO_STORAGE_KEY = 'artui-scheme-playground';

interface Words {
  legend: string;
  buttonLabel?: `${string}{scheme}${string}`;
  names?: { auto: string; light: string; dark: string };
}

const WORDS: Record<Wording, Words> = {
  english: { legend: 'Colour scheme' },
  dutch: {
    legend: 'Kleurschema',
    buttonLabel: 'Kleurschema: {scheme}. Kies {next}.',
    names: { auto: 'Systeem', light: 'Licht', dark: 'Donker' },
  },
};

const DEFAULT_NAMES = { auto: 'System', light: 'Light', dark: 'Dark' };

interface CodeOptions {
  shape: Shape;
  words: Words;
  remember: boolean;
}

export function SchemePlayground() {
  const [shape, setShape] = usePlaygroundState<Shape>('scheme:shape', 'button');
  const [wording, setWording] = usePlaygroundState<Wording>('scheme:wording', 'english');
  const [remember, setRemember] = usePlaygroundState('scheme:remember', false);
  const [lastChange, setLastChange] = usePlaygroundState('scheme:lastChange', '');

  const words = WORDS[wording];
  const options: CodeOptions = { shape, words, remember };
  const markup = getMarkup(options);
  const code: PlaygroundCode = {
    html: markup,
    react: getReactCode(options),
    vue: getVueCode(options),
    // Svelte reads the braces of {scheme} and {next} as expressions, so the label is a string.
    svelte: markup.replace(/ button-label="([^"]*)"/, " button-label={'$1'}"),
    angular: getAngularCode(markup),
  };

  const shared = {
    attribute: DEMO_SCHEME_ATTRIBUTE,
    remember,
    storageKey: DEMO_STORAGE_KEY,
    autoLabel: words.names?.auto,
    lightLabel: words.names?.light,
    darkLabel: words.names?.dark,
    onSchemeChange: (scheme: string) => setLastChange(scheme),
  };

  return (
    <Playground
      name="SchemePlayground"
      previewClass="bg-fd-card p-8 min-h-[240px] flex flex-col items-center justify-center gap-4"
      preview={
        <>
          {shape === 'button' ? (
            <Scheme key={wording} {...shared} buttonLabel={words.buttonLabel} />
          ) : (
            <Scheme.Choice key={wording} {...shared} legend={words.legend} />
          )}
          <SchemePreview>
            <p className="m-0 mt-2 text-xs opacity-70" aria-live="polite">
              {lastChange ? `onSchemeChange: ${lastChange}` : ''}
            </p>
          </SchemePreview>
        </>
      }
      code={code}
      codeNote={
        <p className="text-xs text-fd-muted-foreground">
          The preview writes <code>{DEMO_SCHEME_ATTRIBUTE}</code> instead of{' '}
          <code>data-scheme</code>, so it repaints only the box under it.
        </p>
      }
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
            label="remember"
            options={['false', 'true'] as const}
            value={remember ? 'true' : 'false'}
            onChange={(value) => setRemember(value === 'true')}
          />
        </>
      }
    />
  );
}

function getMarkup({ shape, words, remember }: CodeOptions): string {
  const names = words.names ?? DEFAULT_NAMES;
  const hostAttributes = [
    remember ? ' remember' : '',
    shape === 'button' && words.buttonLabel ? ` button-label="${words.buttonLabel}"` : '',
    words.names && shape === 'button'
      ? ` auto-label="${names.auto}" light-label="${names.light}" dark-label="${names.dark}"`
      : '',
  ].join('');

  if (shape === 'button') {
    return [
      `<artui-scheme${hostAttributes}>`,
      '  <button type="button">',
      '    <span class="artui-scheme-indicator" aria-hidden="true"></span>',
      `    <span data-artui-when="auto">${names.auto}</span>`,
      `    <span data-artui-when="light">${names.light}</span>`,
      `    <span data-artui-when="dark">${names.dark}</span>`,
      '  </button>',
      '</artui-scheme>',
    ].join('\n');
  }
  return [
    `<artui-scheme${hostAttributes}>`,
    '  <fieldset>',
    `    <legend>${words.legend}</legend>`,
    `    <label><input type="radio" name="scheme" value="auto"> ${names.auto}</label>`,
    `    <label><input type="radio" name="scheme" value="light"> ${names.light}</label>`,
    `    <label><input type="radio" name="scheme" value="dark"> ${names.dark}</label>`,
    '  </fieldset>',
    '</artui-scheme>',
  ].join('\n');
}

function getLayerProps({ shape, words, remember }: CodeOptions): string[] {
  return [
    ...(shape === 'choice' ? [`legend="${words.legend}"`] : []),
    ...(remember ? ['remember'] : []),
    ...(shape === 'button' && words.buttonLabel ? [`buttonLabel="${words.buttonLabel}"`] : []),
    ...(words.names
      ? [
          `autoLabel="${words.names.auto}"`,
          `lightLabel="${words.names.light}"`,
          `darkLabel="${words.names.dark}"`,
        ]
      : []),
  ];
}

function getReactCode(options: CodeOptions): string {
  const tag = options.shape === 'button' ? 'Scheme' : 'Scheme.Choice';
  return [
    "import { Scheme } from '@/components/ui/react/scheme';",
    '',
    'export function ColourScheme() {',
    `  return ${formatTag(tag, getLayerProps(options), 2)};`,
    '}',
  ].join('\n');
}

function getVueCode(options: CodeOptions): string {
  const isButton = options.shape === 'button';
  const tag = isButton ? 'Scheme' : 'SchemeChoice';
  const props = getLayerProps(options).map((prop) => prop.replace(/^([a-z]+)([A-Z])/, toKebab));
  return [
    '<script setup lang="ts">',
    isButton
      ? "import Scheme from '@/components/ui/vue/scheme.vue';"
      : "import SchemeChoice from '@/components/ui/vue/scheme-choice.vue';",
    '</script>',
    '',
    '<template>',
    `  ${formatTag(tag, props, 2)}`,
    '</template>',
  ].join('\n');
}

function getAngularCode(markup: string): string {
  return [
    "import { Component, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';",
    '',
    '@Component({',
    "  selector: 'app-colour-scheme',",
    '  schemas: [CUSTOM_ELEMENTS_SCHEMA],',
    '  template: `',
    markup
      .split('\n')
      .map((line) => `    ${line}`)
      .join('\n'),
    '  `,',
    '})',
    'export class ColourScheme {}',
  ].join('\n');
}

function formatTag(tag: string, props: string[], depth: number): string {
  if (props.length <= 2) return `<${tag}${props.map((prop) => ` ${prop}`).join('')} />`;
  const indent = ' '.repeat(depth + 2);
  return [`<${tag}`, ...props.map((prop) => `${indent}${prop}`), `${' '.repeat(depth)}/>`].join(
    '\n',
  );
}

function toKebab(_match: string, head: string, capital: string): string {
  return `${head}-${capital.toLowerCase()}`;
}

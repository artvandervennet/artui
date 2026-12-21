'use client';

import { Tooltip } from '@artui/registry';

import {
  Playground,
  type PlaygroundCode,
  PlaygroundTextField,
  PlaygroundToggle,
} from '@/components/playground';
import { usePlaygroundState } from '@/components/preview/use-playground-state';

const KINDS = ['label', 'description'] as const;

type Kind = (typeof KINDS)[number];

const BUTTON_CLASS =
  'inline-flex items-center justify-center min-h-11 min-w-11 px-3 rounded-md border border-[var(--artui-border)] bg-[var(--artui-bg)] text-[var(--artui-fg)] cursor-pointer hover:bg-[var(--artui-hover-bg)] transition-colors';

const ICON_MARKUP = '<svg aria-hidden="true">…</svg>';

interface Settings {
  kind: Kind;
  text: string;
}

export function TooltipPlayground() {
  const [kind, setKind] = usePlaygroundState<Kind>('tooltip:kind', 'label');
  const [text, setText] = usePlaygroundState('tooltip:text', 'Copy link');

  const settings: Settings = { kind, text };
  const isEmpty = text.trim() === '';
  const markup = getMarkup(settings);
  const code: PlaygroundCode = {
    html: markup,
    react: getReactCode(settings),
    vue: getVueCode(settings),
    svelte: markup,
    angular: getAngularCode(markup),
  };

  return (
    <Playground
      name="TooltipPlayground"
      previewClass="bg-fd-card p-8 min-h-[200px] flex items-center justify-center"
      preview={
        <Tooltip kind={kind} text={text}>
          {kind === 'label' ? (
            <button type="button" className={BUTTON_CLASS}>
              <CopyIcon />
            </button>
          ) : (
            <button type="button" className={BUTTON_CLASS}>
              Copy
            </button>
          )}
        </Tooltip>
      }
      code={code}
      controls={
        <>
          <PlaygroundToggle label="kind" options={KINDS} value={kind} onChange={setKind} />
          <PlaygroundTextField
            label="text"
            value={text}
            onChange={setText}
            placeholder="What the control does…"
            hint={
              isEmpty ? (
                <p className="text-xs text-amber-600 dark:text-amber-400">
                  &#9888; No text: the error overlay appears in development
                </p>
              ) : undefined
            }
          />
        </>
      }
    />
  );
}

function CopyIcon() {
  return (
    <svg
      aria-hidden="true"
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="8" y="8" width="12" height="12" rx="2" />
      <path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" />
    </svg>
  );
}

function getControl(settings: Settings): string {
  return settings.kind === 'label' ? ICON_MARKUP : 'Copy';
}

function getReactCode(settings: Settings): string {
  return [
    `<Tooltip kind="${settings.kind}" text="${settings.text}">`,
    `  <button type="button">${settings.kind === 'label' ? '<CopyIcon aria-hidden="true" />' : 'Copy'}</button>`,
    '</Tooltip>',
  ].join('\n');
}

function getVueCode(settings: Settings): string {
  return [
    '<script setup lang="ts">',
    "import Tooltip from '@/components/ui/vue/tooltip.vue';",
    '</script>',
    '',
    '<template>',
    `  <Tooltip kind="${settings.kind}" text="${settings.text}">`,
    `    <button type="button">${settings.kind === 'label' ? '<CopyIcon aria-hidden="true" />' : 'Copy'}</button>`,
    '  </Tooltip>',
    '</template>',
  ].join('\n');
}

/** The element markup, the same in plain HTML and in Svelte and Angular templates. */
function getMarkup(settings: Settings): string {
  const reference = settings.kind === 'label' ? 'aria-labelledby' : 'aria-describedby';
  return [
    `<artui-tooltip kind="${settings.kind}">`,
    `  <button type="button" ${reference}="copy-tip">${getControl(settings)}</button>`,
    `  <span id="copy-tip" role="tooltip" popover="manual">${settings.text}</span>`,
    '</artui-tooltip>',
  ].join('\n');
}

function getAngularCode(markup: string): string {
  return [
    "import { Component, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';",
    '',
    '@Component({',
    "  selector: 'app-copy-link',",
    '  schemas: [CUSTOM_ELEMENTS_SCHEMA],',
    '  template: `',
    indent(markup, 2),
    '  `,',
    '})',
    'export class CopyLink {}',
  ].join('\n');
}

function indent(code: string, depth: number): string {
  const prefix = '  '.repeat(depth);
  return code
    .split('\n')
    .map((line) => prefix + line)
    .join('\n');
}

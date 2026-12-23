'use client';

import { Tooltip } from '@artui/registry';
import { Copy } from 'lucide-react';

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

// The copy icon as each framework writes it with Lucide.
const ICONS = {
  html: '<i data-lucide="copy"></i>',
  component: '<Copy />',
  angular: '<svg lucideCopy></svg>',
};

interface Settings {
  kind: Kind;
  text: string;
}

export function TooltipPlayground() {
  const [kind, setKind] = usePlaygroundState<Kind>('tooltip:kind', 'label');
  const [text, setText] = usePlaygroundState('tooltip:text', 'Copy link');

  const settings: Settings = { kind, text: escapeHtml(text) };
  const isEmpty = text.trim() === '';
  const isIcon = kind === 'label';
  const code: PlaygroundCode = {
    html: [
      getMarkup(settings, ICONS.html),
      ...(isIcon
        ? [
            '<script type="module">',
            "  import { createIcons, Copy } from 'lucide';",
            '  createIcons({ icons: { Copy } });',
            '</script>',
          ]
        : []),
    ].join('\n'),
    react: getReactCode(settings),
    vue: getVueCode(settings),
    svelte: [
      ...(isIcon
        ? ['<script>', "  import Copy from '@lucide/svelte/icons/copy';", '</script>', '']
        : []),
      getMarkup(settings, ICONS.component),
    ].join('\n'),
    angular: getAngularCode(getMarkup(settings, ICONS.angular), isIcon),
  };

  return (
    <Playground
      name="TooltipPlayground"
      previewClass="bg-fd-card p-8 min-h-[200px] flex items-center justify-center"
      preview={
        <Tooltip kind={kind} text={text}>
          {kind === 'label' ? (
            <button type="button" className={BUTTON_CLASS}>
              <Copy />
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

function getButton(settings: Settings, icon: string, attributes = ''): string {
  return `<button type="button"${attributes}>${settings.kind === 'label' ? icon : 'Copy'}</button>`;
}

function getReactCode(settings: Settings): string {
  const tooltip = [
    `<Tooltip kind="${settings.kind}" text="${settings.text}">`,
    `  ${getButton(settings, ICONS.component)}`,
    '</Tooltip>',
  ];
  if (settings.kind !== 'label') return tooltip.join('\n');
  return [
    "import { Copy } from 'lucide-react';",
    '',
    "import { Tooltip } from '@/components/ui/react/tooltip';",
    '',
    'export function CopyLink() {',
    '  return (',
    ...tooltip.map((line) => `    ${line}`),
    '  );',
    '}',
  ].join('\n');
}

function getVueCode(settings: Settings): string {
  return [
    '<script setup lang="ts">',
    ...(settings.kind === 'label' ? ["import { Copy } from '@lucide/vue';", ''] : []),
    "import Tooltip from '@/components/ui/vue/tooltip.vue';",
    '</script>',
    '',
    '<template>',
    `  <Tooltip kind="${settings.kind}" text="${settings.text}">`,
    `    ${getButton(settings, ICONS.component)}`,
    '  </Tooltip>',
    '</template>',
  ].join('\n');
}

/** The element markup, the same in plain HTML and in Svelte and Angular templates but for the icon. */
function getMarkup(settings: Settings, icon: string): string {
  const reference = settings.kind === 'label' ? 'aria-labelledby' : 'aria-describedby';
  return [
    `<artui-tooltip kind="${settings.kind}">`,
    `  ${getButton(settings, icon, ` ${reference}="copy-tip"`)}`,
    `  <span id="copy-tip" role="tooltip" popover="manual">${settings.text}</span>`,
    '</artui-tooltip>',
  ].join('\n');
}

function getAngularCode(markup: string, isIcon: boolean): string {
  return [
    "import { Component, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';",
    ...(isIcon ? ["import { LucideCopy } from '@lucide/angular';"] : []),
    '',
    '@Component({',
    "  selector: 'app-copy-link',",
    ...(isIcon ? ['  imports: [LucideCopy],'] : []),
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

function escapeHtml(text: string): string {
  return text.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
}

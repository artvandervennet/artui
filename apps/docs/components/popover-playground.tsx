'use client';

import type { PopoverPlacement } from '@artui/registry';
import { Popover, PopoverTrigger } from '@artui/registry';
import {
  Playground,
  type PlaygroundCode,
  PlaygroundSelect,
  PlaygroundSlider,
  PlaygroundToggle,
} from '@/components/playground';
import { usePlaygroundState } from '@/components/preview/use-playground-state';

type Kind = 'content' | 'group' | 'dialog';

const KINDS: Kind[] = ['content', 'group', 'dialog'];
const PLACEMENTS: PopoverPlacement[] = [
  'bottom-start',
  'bottom',
  'bottom-end',
  'top-start',
  'top',
  'top-end',
  'start',
  'end',
];
const DEFAULT_OFFSET = 4;

const BUTTON_CLASS =
  'min-h-11 px-4 rounded-md border border-[var(--artui-border)] bg-[var(--artui-bg)] text-[var(--artui-fg)] cursor-pointer hover:bg-[var(--artui-hover-bg)] transition-colors';

interface Settings {
  kind: Kind;
  placement: PopoverPlacement;
  offset: number;
}

/** Per kind: the panel id, the trigger's words and the panel's content as markup lines. */
const CONTENT: Record<Kind, { id: string; trigger: string; name?: string; lines: string[] }> = {
  content: {
    id: 'delivery',
    trigger: 'Delivery',
    lines: ['<p>Delivered on Tuesday between 9 and 12.</p>'],
  },
  group: {
    id: 'amount',
    trigger: 'Amount: 2',
    name: 'Amount',
    lines: [
      '<button type="button" aria-label="One less">−</button>',
      '<button type="button" aria-label="One more">+</button>',
    ],
  },
  dialog: {
    id: 'note',
    trigger: 'Add a gift note',
    name: 'Gift note',
    lines: ['<label>Note <input name="note"></label>', '<button type="button">Save</button>'],
  },
};

export function PopoverPlayground() {
  const [kind, setKind] = usePlaygroundState<Kind>('popover:kind', 'content');
  const [placement, setPlacement] = usePlaygroundState<PopoverPlacement>(
    'popover:placement',
    'bottom-start',
  );
  const [offset, setOffset] = usePlaygroundState('popover:offset', DEFAULT_OFFSET);

  const settings: Settings = { kind, placement, offset };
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
      name="PopoverPlayground"
      // The trigger sits in the middle of the frame, so a top placement has room to open above it.
      previewClass="bg-fd-card p-6 min-h-[280px] flex items-center justify-center"
      preview={
        // The key renders a fresh panel per kind, as the panel's element changes with it.
        <div key={kind} className="flex justify-center">
          <PopoverTrigger controls={`playground-${CONTENT[kind].id}`} className={BUTTON_CLASS}>
            {CONTENT[kind].trigger}
          </PopoverTrigger>
          {getPreviewPopover(settings)}
        </div>
      }
      code={code}
      controls={
        <>
          <PlaygroundToggle label="kind" options={KINDS} value={kind} onChange={setKind} />
          <PlaygroundSelect
            label="placement"
            options={PLACEMENTS}
            value={placement}
            onChange={setPlacement}
          />
          <PlaygroundSlider
            label="offset"
            min={0}
            max={24}
            value={offset}
            onChange={setOffset}
            format={(v) => `${v}px`}
          />
        </>
      }
    />
  );
}

function getPreviewPopover({ kind, placement, offset }: Settings) {
  const id = `playground-${CONTENT[kind].id}`;
  if (kind === 'dialog') {
    return (
      <Popover id={id} role="dialog" aria-label="Gift note" placement={placement} offset={offset}>
        <label className="grid gap-1">
          Note
          <input
            name="note"
            className="min-h-11 rounded-md border border-[var(--artui-control-border)] bg-[var(--artui-bg)] px-3 text-[var(--artui-fg)]"
          />
        </label>
        <button type="button" className={BUTTON_CLASS}>
          Save
        </button>
      </Popover>
    );
  }
  if (kind === 'group') {
    return (
      <Popover id={id} role="group" aria-label="Amount" placement={placement} offset={offset}>
        <div className="flex gap-2">
          <button type="button" className={BUTTON_CLASS} aria-label="One less">
            −
          </button>
          <button type="button" className={BUTTON_CLASS} aria-label="One more">
            +
          </button>
        </div>
      </Popover>
    );
  }
  return (
    <Popover id={id} placement={placement} offset={offset}>
      <p className="m-0">Delivered on Tuesday between 9 and 12.</p>
    </Popover>
  );
}

function getComponentProps(
  { kind, placement, offset }: Settings,
  framework: 'react' | 'vue',
): string {
  const { id, name } = CONTENT[kind];
  return [
    `id="${id}"`,
    kind === 'content' ? '' : `role="${kind}" aria-label="${name}"`,
    placement === 'bottom-start' ? '' : `placement="${placement}"`,
    offset === DEFAULT_OFFSET
      ? ''
      : framework === 'react'
        ? `offset={${offset}}`
        : `:offset="${offset}"`,
  ]
    .filter(Boolean)
    .join(' ');
}

function getReactCode(settings: Settings): string {
  const { id, trigger, lines } = CONTENT[settings.kind];
  return [
    `<PopoverTrigger controls="${id}">${trigger}</PopoverTrigger>`,
    `<Popover ${getComponentProps(settings, 'react')}>`,
    ...lines.map((line) => `  ${line.replace(/<input ([^>]*)>/, '<input $1 />')}`),
    '</Popover>',
  ].join('\n');
}

function getVueCode(settings: Settings): string {
  const { id, trigger, lines } = CONTENT[settings.kind];
  return [
    '<script setup lang="ts">',
    "import Popover from '@/components/ui/vue/popover.vue';",
    "import PopoverTrigger from '@/components/ui/vue/popover-trigger.vue';",
    '</script>',
    '',
    '<template>',
    `  <PopoverTrigger controls="${id}">${trigger}</PopoverTrigger>`,
    `  <Popover ${getComponentProps(settings, 'vue')}>`,
    ...lines.map((line) => `    ${line}`),
    '  </Popover>',
    '</template>',
  ].join('\n');
}

/** The element markup, the same in plain HTML and in Svelte and Angular templates. */
function getMarkup({ kind, placement, offset }: Settings): string {
  const { id, trigger, name, lines } = CONTENT[kind];
  const hostAttributes = [
    placement === 'bottom-start' ? '' : ` placement="${placement}"`,
    offset === DEFAULT_OFFSET ? '' : ` offset="${offset}"`,
  ].join('');
  const panel =
    kind === 'dialog'
      ? [
          `  <dialog id="${id}" popover aria-label="${name}">`,
          ...lines.map((line) => `    ${line}`),
          `    <button type="button" commandfor="${id}" command="hide-popover" aria-label="Close"><span aria-hidden="true">×</span></button>`,
          '  </dialog>',
        ]
      : [
          `  <div id="${id}" popover${kind === 'group' ? ` role="group" aria-label="${name}"` : ''}>`,
          ...lines.map((line) => `    ${line}`),
          '  </div>',
        ];
  return [
    `<button type="button" popovertarget="${id}">${trigger}</button>`,
    `<artui-popover${hostAttributes}>`,
    ...panel,
    '</artui-popover>',
  ].join('\n');
}

function getAngularCode(markup: string): string {
  return [
    "import { Component, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';",
    '',
    '@Component({',
    "  selector: 'app-popover',",
    '  schemas: [CUSTOM_ELEMENTS_SCHEMA],',
    '  template: `',
    indent(markup, 2),
    '  `,',
    '})',
    'export class AppPopover {}',
  ].join('\n');
}

function indent(code: string, depth: number): string {
  const prefix = '  '.repeat(depth);
  return code
    .split('\n')
    .map((line) => prefix + line)
    .join('\n');
}

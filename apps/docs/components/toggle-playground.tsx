'use client';

import { Toggle } from '@artui/registry';
import { useState } from 'react';

import {
  Playground,
  type PlaygroundCode,
  PlaygroundTextField,
  PlaygroundToggle,
} from '@/components/playground';

const STATE_WORDS = /\b(on|off|pressed|selected|checked|active|enabled|disabled)$/i;

interface Settings {
  label: string;
  isIconOnly: boolean;
  hasCount: boolean;
  isPending: boolean;
}

function HeartIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinejoin="round"
    >
      <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />
    </svg>
  );
}

function HeartSolidIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="currentColor"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinejoin="round"
    >
      <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />
    </svg>
  );
}

export function TogglePlayground() {
  const [label, setLabel] = useState('Like');
  const [isIconOnly, setIsIconOnly] = useState(false);
  const [hasCount, setHasCount] = useState(true);
  const [isPending, setIsPending] = useState(false);
  const [isPressed, setIsPressed] = useState(false);

  const settings: Settings = { label, isIconOnly, hasCount, isPending };
  const markup = getMarkup(settings);
  const code: PlaygroundCode = {
    html: markup,
    react: getLayerCode(settings, false),
    vue: getVueCode(settings, getLayerCode(settings, true)),
    svelte: markup,
    angular: getAngularCode(markup),
  };
  const nameProps = isIconOnly ? { 'aria-label': label } : { children: label };
  const hint =
    label.trim() === '' ? (
      <p className="text-xs text-amber-600 dark:text-amber-400">
        &#9888; No name: the error overlay appears in development
      </p>
    ) : STATE_WORDS.test(label.trim()) ? (
      <p className="text-xs text-amber-600 dark:text-amber-400">
        &#9888; The name says the state: the error overlay appears in development
      </p>
    ) : undefined;

  return (
    <Playground
      previewClass="bg-fd-card p-8 min-h-[200px] flex items-center justify-center"
      preview={
        <Toggle
          {...(nameProps as { children: string })}
          icon={<HeartIcon />}
          pressedIcon={<HeartSolidIcon />}
          pressed={isPressed}
          onPressedChange={setIsPressed}
          count={hasCount ? 12 + (isPressed ? 1 : 0) : undefined}
          countLabel={hasCount ? 'likes' : undefined}
          pending={isPending}
        />
      }
      code={code}
      controls={
        <>
          <PlaygroundTextField
            label="name"
            value={label}
            onChange={setLabel}
            placeholder="Name the toggle…"
            hint={hint}
          />
          <PlaygroundToggle
            label="icon only"
            options={['false', 'true'] as const}
            value={isIconOnly ? 'true' : 'false'}
            onChange={(value) => setIsIconOnly(value === 'true')}
          />
          <PlaygroundToggle
            label="count"
            options={['false', 'true'] as const}
            value={hasCount ? 'true' : 'false'}
            onChange={(value) => setHasCount(value === 'true')}
          />
          <PlaygroundToggle
            label="pending"
            options={['false', 'true'] as const}
            value={isPending ? 'true' : 'false'}
            onChange={(value) => setIsPending(value === 'true')}
          />
        </>
      }
    />
  );
}

/** `<Toggle>` for the React and Vue layers; Vue names a text toggle with `label` and binds v-model:pressed. */
function getLayerCode(settings: Settings, isVue: boolean): string {
  const lines = ['<Toggle'];
  if (settings.isIconOnly) lines.push(`  aria-label="${settings.label}"`);
  else if (isVue) lines.push(`  label="${settings.label}"`);
  if (isVue) lines.push('  v-model:pressed="liked"');
  else
    lines.push(
      '  icon={<HeartIcon />}',
      '  pressedIcon={<HeartSolidIcon />}',
      '  pressed={liked}',
      '  onPressedChange={setLiked}',
    );
  if (settings.hasCount)
    lines.push(
      isVue ? '  :count="likes"' : '  count={likes}',
      isVue ? '  count-label="likes"' : '  countLabel="likes"',
    );
  if (settings.isPending) lines.push(isVue ? '  :pending="saving"' : '  pending={saving}');
  if (isVue) {
    lines.push(
      '>',
      '  <template #icon><HeartIcon /></template>',
      '  <template #pressed-icon><HeartSolidIcon /></template>',
      '</Toggle>',
    );
    return lines.join('\n');
  }
  if (settings.isIconOnly) {
    lines.push('/>');
    return lines.join('\n');
  }
  lines.push('>', `  ${settings.label}`, '</Toggle>');
  return lines.join('\n');
}

/** The element markup, the same in plain HTML and in Svelte and Angular templates. */
function getMarkup(settings: Settings): string {
  const host = settings.isPending ? '<artui-toggle pending>' : '<artui-toggle>';
  const lines = [
    host,
    settings.isIconOnly
      ? `  <button type="button" aria-label="${settings.label}">`
      : '  <button type="button">',
    '    <span data-artui-icon="unpressed"><svg aria-hidden="true">…</svg></span>',
    '    <span data-artui-icon="pressed"><svg aria-hidden="true">…</svg></span>',
  ];
  if (!settings.isIconOnly) lines.push(`    ${settings.label}`);
  lines.push('  </button>');
  if (settings.hasCount) {
    lines.push(
      '  <span data-artui-count>12 <span class="artui-toggle-count-label">likes</span></span>',
    );
  }
  lines.push('</artui-toggle>');
  return lines.join('\n');
}

function getVueCode(settings: Settings, template: string): string {
  return [
    '<script setup lang="ts">',
    "import { ref } from 'vue';",
    '',
    "import Toggle from '@/components/ui/vue/toggle.vue';",
    '',
    'const liked = ref(false);',
    ...(settings.hasCount ? ['const likes = ref(12);'] : []),
    ...(settings.isPending ? ['const saving = ref(false);'] : []),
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
    "  selector: 'app-like-button',",
    '  schemas: [CUSTOM_ELEMENTS_SCHEMA],',
    '  template: `',
    indent(markup, 2),
    '  `,',
    '})',
    'export class LikeButton {}',
  ].join('\n');
}

function indent(code: string, depth: number): string {
  const prefix = '  '.repeat(depth);
  return code
    .split('\n')
    .map((line) => prefix + line)
    .join('\n');
}

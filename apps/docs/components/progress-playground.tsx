'use client';

import { Progress } from '@artui/registry';

import {
  Playground,
  type PlaygroundCode,
  PlaygroundSlider,
  PlaygroundTextField,
  PlaygroundToggle,
} from '@/components/playground';
import { usePlaygroundState } from '@/components/preview/use-playground-state';

const BOOLEAN_OPTIONS = ['false', 'true'] as const;
const FILE_COUNT = 8;

interface Settings {
  label: string;
  value: number | null;
  showValueText: boolean;
}

export function ProgressPlayground() {
  const [label, setLabel] = usePlaygroundState('progress:label', 'Uploading files');
  const [value, setValue] = usePlaygroundState('progress:value', 3);
  const [isUnknown, setIsUnknown] = usePlaygroundState('progress:isUnknown', false);
  const [showValueText, setShowValueText] = usePlaygroundState('progress:showValueText', true);

  const settings: Settings = {
    label: escapeHtml(label),
    value: isUnknown ? null : value,
    showValueText,
  };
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
      name="ProgressPlayground"
      previewClass="bg-fd-card p-8 min-h-[200px] flex items-center justify-center"
      preview={
        <div className="w-full max-w-sm">
          <Progress
            label={label}
            value={settings.value}
            max={FILE_COUNT}
            valueText={showValueText ? getValueText(settings.value) : undefined}
          />
        </div>
      }
      code={code}
      controls={
        <>
          <PlaygroundTextField
            label="label"
            value={label}
            onChange={setLabel}
            placeholder="Name the task…"
            hint={
              label.trim() === '' ? (
                <p className="text-xs text-amber-600 dark:text-amber-400">
                  &#9888; No name: the error overlay appears in development
                </p>
              ) : undefined
            }
          />
          <PlaygroundSlider
            label="value"
            min={0}
            max={FILE_COUNT}
            value={value}
            onChange={setValue}
            disabled={isUnknown}
          />
          <PlaygroundToggle
            label="value unknown"
            options={BOOLEAN_OPTIONS}
            value={isUnknown ? 'true' : 'false'}
            onChange={(next) => setIsUnknown(next === 'true')}
          />
          <PlaygroundToggle
            label="valueText"
            options={BOOLEAN_OPTIONS}
            value={showValueText ? 'true' : 'false'}
            onChange={(next) => setShowValueText(next === 'true')}
          />
        </>
      }
    />
  );
}

function getValueText(value: number | null): string {
  return value === null ? 'Preparing…' : `${value} of ${FILE_COUNT} files`;
}

function getReactCode(settings: Settings): string {
  const lines = ['<Progress', `  label="${settings.label}"`];
  if (settings.value !== null) lines.push(`  value={${settings.value}}`);
  lines.push(`  max={${FILE_COUNT}}`);
  if (settings.showValueText) lines.push(`  valueText="${getValueText(settings.value)}"`);
  lines.push('/>');
  return lines.join('\n');
}

function getVueCode(settings: Settings): string {
  const lines = ['<Progress', `  label="${settings.label}"`];
  if (settings.value !== null) lines.push(`  :value="${settings.value}"`);
  lines.push(`  :max="${FILE_COUNT}"`);
  if (settings.showValueText) lines.push(`  value-text="${getValueText(settings.value)}"`);
  lines.push('/>');
  return [
    '<script setup lang="ts">',
    "import Progress from '@/components/ui/vue/progress.vue';",
    '</script>',
    '',
    '<template>',
    indent(lines.join('\n'), 1),
    '</template>',
  ].join('\n');
}

/** The element markup, the same in plain HTML and in Svelte and Angular templates. */
function getMarkup(settings: Settings): string {
  const value = settings.value === null ? '' : ` value="${settings.value}"`;
  return [
    `<label for="upload">${settings.label}</label>`,
    '<artui-progress>',
    `  <progress id="upload" max="${FILE_COUNT}"${value}></progress>`,
    ...(settings.showValueText
      ? [`  <span data-artui-value>${getValueText(settings.value)}</span>`]
      : []),
    '</artui-progress>',
  ].join('\n');
}

function getAngularCode(markup: string): string {
  return [
    "import { Component, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';",
    '',
    '@Component({',
    "  selector: 'app-upload-progress',",
    '  schemas: [CUSTOM_ELEMENTS_SCHEMA],',
    '  template: `',
    indent(markup, 2),
    '  `,',
    '})',
    'export class UploadProgress {}',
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

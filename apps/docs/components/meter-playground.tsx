'use client';

import { Meter } from '@artui/registry';

import {
  Playground,
  type PlaygroundCode,
  PlaygroundSlider,
  PlaygroundTextField,
  PlaygroundToggle,
} from '@/components/playground';
import { usePlaygroundState } from '@/components/preview/use-playground-state';

const BOOLEAN_OPTIONS = ['false', 'true'] as const;
// Disk use: below 70 is fine, 70 to 90 a warning, above 90 bad.
const THRESHOLDS = { low: 70, high: 90, optimum: 20 };

interface Settings {
  label: string;
  value: number;
  hasThresholds: boolean;
  valueText: string;
}

export function MeterPlayground() {
  const [label, setLabel] = usePlaygroundState('meter:label', 'Disk used');
  const [value, setValue] = usePlaygroundState('meter:value', 80);
  const [hasThresholds, setHasThresholds] = usePlaygroundState('meter:hasThresholds', true);
  const [valueText, setValueText] = usePlaygroundState(
    'meter:valueText',
    '80 of 100 GB, almost full',
  );

  const settings: Settings = {
    label: escapeHtml(label),
    value,
    hasThresholds,
    valueText: escapeHtml(valueText),
  };
  const isColourOnly = hasThresholds && value > THRESHOLDS.low && valueText.trim() === '';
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
      name="MeterPlayground"
      previewClass="bg-fd-card p-8 min-h-[200px] flex items-center justify-center"
      preview={
        <div className="w-full max-w-sm">
          {hasThresholds ? (
            <Meter label={label} value={value} max={100} {...THRESHOLDS} valueText={valueText} />
          ) : (
            <Meter
              label={label}
              value={value}
              max={100}
              valueText={valueText === '' ? undefined : valueText}
            />
          )}
        </div>
      }
      code={code}
      controls={
        <>
          <PlaygroundTextField
            label="label"
            value={label}
            onChange={setLabel}
            placeholder="Name what it measures…"
            hint={
              label.trim() === '' ? (
                <p className="text-xs text-amber-600 dark:text-amber-400">
                  &#9888; No name: the error overlay appears in development
                </p>
              ) : undefined
            }
          />
          <PlaygroundSlider label="value" min={0} max={100} value={value} onChange={setValue} />
          <PlaygroundToggle
            label="low, high, optimum"
            options={BOOLEAN_OPTIONS}
            value={hasThresholds ? 'true' : 'false'}
            onChange={(next) => setHasThresholds(next === 'true')}
          />
          <PlaygroundTextField
            label="valueText"
            value={valueText}
            onChange={setValueText}
            placeholder="Say the value in words…"
            hint={
              isColourOnly ? (
                <p className="text-xs text-amber-600 dark:text-amber-400">
                  &#9888; A worse value shown by colour alone: the error overlay appears in
                  development
                </p>
              ) : undefined
            }
          />
        </>
      }
    />
  );
}

function getThresholdAttributes(settings: Settings, quote: (value: number) => string): string[] {
  if (!settings.hasThresholds) return [];
  return Object.entries(THRESHOLDS).map(([name, value]) => `${name}=${quote(value)}`);
}

function getReactCode(settings: Settings): string {
  const lines = [
    '<Meter',
    `  label="${settings.label}"`,
    `  value={${settings.value}}`,
    '  max={100}',
    ...getThresholdAttributes(settings, (value) => `{${value}}`).map((line) => `  ${line}`),
  ];
  if (settings.valueText !== '') lines.push(`  valueText="${settings.valueText}"`);
  lines.push('/>');
  return lines.join('\n');
}

function getVueCode(settings: Settings): string {
  const lines = [
    '<Meter',
    `  label="${settings.label}"`,
    `  :value="${settings.value}"`,
    '  :max="100"',
    ...getThresholdAttributes(settings, (value) => `"${value}"`).map((line) => `  :${line}`),
  ];
  if (settings.valueText !== '') lines.push(`  value-text="${settings.valueText}"`);
  lines.push('/>');
  return [
    '<script setup lang="ts">',
    "import Meter from '@/components/ui/vue/meter.vue';",
    '</script>',
    '',
    '<template>',
    indent(lines.join('\n'), 1),
    '</template>',
  ].join('\n');
}

/** The element markup, the same in plain HTML and in Svelte and Angular templates. */
function getMarkup(settings: Settings): string {
  const attributes = [
    'id="disk"',
    'max="100"',
    ...getThresholdAttributes(settings, (value) => `"${value}"`),
    `value="${settings.value}"`,
  ];
  return [
    `<label for="disk">${settings.label}</label>`,
    '<artui-meter>',
    `  <meter ${attributes.join(' ')}></meter>`,
    ...(settings.valueText === '' ? [] : [`  <span data-artui-value>${settings.valueText}</span>`]),
    '</artui-meter>',
  ].join('\n');
}

function getAngularCode(markup: string): string {
  return [
    "import { Component, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';",
    '',
    '@Component({',
    "  selector: 'app-disk-meter',",
    '  schemas: [CUSTOM_ELEMENTS_SCHEMA],',
    '  template: `',
    indent(markup, 2),
    '  `,',
    '})',
    'export class DiskMeter {}',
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

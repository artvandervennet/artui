'use client';

import { Field, NumberField } from '@artui/registry';

import {
  Playground,
  type PlaygroundCode,
  PlaygroundSelect,
  PlaygroundTextField,
  PlaygroundToggle,
} from '@/components/playground';
import { usePlaygroundState } from '@/components/preview/use-playground-state';

const BOOLEAN_OPTIONS = ['false', 'true'] as const;
const STEPS = ['1', '0.5', '0.01'] as const;
const RANGES = ['none', '0 to 10', '-10 to 10'] as const;
const UNITS = ['none', 'kg', '€', '%'] as const;
const LOCALES = ['browser', 'en-US', 'nl-BE', 'de-CH', 'fr-FR', 'hi-IN'] as const;

type Range = (typeof RANGES)[number];

const RANGE_LIMITS: Record<Range, { min?: number; max?: number }> = {
  none: {},
  '0 to 10': { min: 0, max: 10 },
  '-10 to 10': { min: -10, max: 10 },
};

interface Settings {
  label: string;
  step: (typeof STEPS)[number];
  range: Range;
  unit: (typeof UNITS)[number];
  locale: (typeof LOCALES)[number];
  stepButtons: boolean;
  required: boolean;
  disabled: boolean;
}

export function NumberFieldPlayground() {
  const [settings, setSettings] = usePlaygroundState<Settings>('number-field:settings', {
    label: 'Quantity',
    step: '1',
    range: '0 to 10',
    unit: 'none',
    locale: 'browser',
    stepButtons: true,
    required: false,
    disabled: false,
  });
  const update = (next: Partial<Settings>) => setSettings((current) => ({ ...current, ...next }));

  const { min, max } = RANGE_LIMITS[settings.range];
  const isUnnamed = settings.label.trim() === '';
  const written = { ...settings, label: escapeHtml(settings.label) };
  const markup = getMarkup(written);
  const code: PlaygroundCode = {
    html: markup,
    react: getReactCode(written),
    vue: getVueCode(written),
    svelte: markup,
    angular: getAngularCode(markup),
  };

  return (
    <Playground
      name="NumberFieldPlayground"
      previewClass="bg-fd-card p-8 min-h-[200px] flex items-center justify-center"
      preview={
        // A new field for each setting, so the number is written again in
        // the chosen locale and step.
        <Field key={JSON.stringify(settings)} label={settings.label}>
          {(control) => (
            <NumberField
              {...control}
              min={min}
              max={max}
              step={Number(settings.step)}
              unit={settings.unit === 'none' ? undefined : settings.unit}
              locale={settings.locale === 'browser' ? undefined : settings.locale}
              stepButtons={settings.stepButtons}
              required={settings.required}
              disabled={settings.disabled}
              defaultValue={1}
            />
          )}
        </Field>
      }
      code={code}
      controls={
        <>
          <PlaygroundTextField
            label="label"
            value={settings.label}
            onChange={(label) => update({ label })}
            placeholder="Name the number…"
            hint={
              isUnnamed ? (
                <p className="text-xs text-amber-600 dark:text-amber-400">
                  &#9888; No name: the error overlay appears in development
                </p>
              ) : undefined
            }
          />
          <PlaygroundToggle
            label="step"
            options={STEPS}
            value={settings.step}
            onChange={(step) => update({ step })}
          />
          <PlaygroundToggle
            label="min and max"
            options={RANGES}
            value={settings.range}
            onChange={(range) => update({ range })}
          />
          <PlaygroundToggle
            label="unit"
            options={UNITS}
            value={settings.unit}
            onChange={(unit) => update({ unit })}
          />
          <PlaygroundSelect
            label="locale"
            options={LOCALES}
            value={settings.locale}
            onChange={(locale) => update({ locale })}
          />
          <PlaygroundToggle
            label="stepButtons"
            options={BOOLEAN_OPTIONS}
            value={settings.stepButtons ? 'true' : 'false'}
            onChange={(value) => update({ stepButtons: value === 'true' })}
          />
          <PlaygroundToggle
            label="required"
            options={BOOLEAN_OPTIONS}
            value={settings.required ? 'true' : 'false'}
            onChange={(value) => update({ required: value === 'true' })}
          />
          <PlaygroundToggle
            label="disabled"
            options={BOOLEAN_OPTIONS}
            value={settings.disabled ? 'true' : 'false'}
            onChange={(value) => update({ disabled: value === 'true' })}
          />
        </>
      }
    />
  );
}

function getReactCode(settings: Settings): string {
  const { min, max } = RANGE_LIMITS[settings.range];
  const lines = ['<NumberField', '  {...control}', '  name="quantity"'];
  if (min !== undefined) lines.push(`  min={${min}}`);
  if (max !== undefined) lines.push(`  max={${max}}`);
  if (settings.step !== '1') lines.push(`  step={${settings.step}}`);
  if (settings.unit !== 'none') lines.push(`  unit="${settings.unit}"`);
  if (settings.locale !== 'browser') lines.push(`  locale="${settings.locale}"`);
  lines.push('  defaultValue={1}');
  if (settings.stepButtons) lines.push('  stepButtons');
  if (settings.required) lines.push('  required');
  if (settings.disabled) lines.push('  disabled');
  lines.push('/>');
  return [
    `<Field label="${settings.label}">`,
    '  {(control) => (',
    indent(lines.join('\n'), 2),
    '  )}',
    '</Field>',
  ].join('\n');
}

function getVueCode(settings: Settings): string {
  const { min, max } = RANGE_LIMITS[settings.range];
  const lines = ['<NumberField', '  v-bind="control"', '  name="quantity"'];
  if (min !== undefined) lines.push(`  :min="${min}"`);
  if (max !== undefined) lines.push(`  :max="${max}"`);
  if (settings.step !== '1') lines.push(`  :step="${settings.step}"`);
  if (settings.unit !== 'none') lines.push(`  unit="${settings.unit}"`);
  if (settings.locale !== 'browser') lines.push(`  locale="${settings.locale}"`);
  lines.push('  :default-value="1"');
  if (settings.stepButtons) lines.push('  step-buttons');
  if (settings.required) lines.push('  required');
  if (settings.disabled) lines.push('  disabled');
  lines.push('/>');
  return [
    '<script setup lang="ts">',
    "import Field from '@/components/ui/vue/field.vue';",
    "import NumberField from '@/components/ui/vue/number-field.vue';",
    '</script>',
    '',
    '<template>',
    `  <Field v-slot="{ control }" label="${settings.label}">`,
    indent(lines.join('\n'), 2),
    '  </Field>',
    '</template>',
  ].join('\n');
}

/** The element markup, the same in plain HTML and in Svelte and Angular templates. */
function getMarkup(settings: Settings): string {
  const { min, max } = RANGE_LIMITS[settings.range];
  const hostAttributes = [
    ...(min !== undefined ? [`min="${min}"`] : []),
    ...(max !== undefined ? [`max="${max}"`] : []),
    ...(settings.step !== '1' ? [`step="${settings.step}"`] : []),
    ...(settings.locale !== 'browser' ? [`locale="${settings.locale}"`] : []),
    ...(settings.stepButtons ? ['step-buttons'] : []),
  ];
  const inputAttributes = [
    'id="quantity"',
    'name="quantity"',
    'value="1"',
    ...(settings.required ? ['required'] : []),
    ...(settings.disabled ? ['disabled'] : []),
  ];
  return [
    '<artui-field>',
    `  <label for="quantity">${settings.label}</label>`,
    '  <p data-artui-error-message></p>',
    `  <artui-number-field${hostAttributes.map((attribute) => ` ${attribute}`).join('')}>`,
    `    <input ${inputAttributes.join(' ')}>`,
    ...(settings.unit !== 'none' ? [`    <span data-artui-unit>${settings.unit}</span>`] : []),
    '  </artui-number-field>',
    '</artui-field>',
  ].join('\n');
}

function getAngularCode(markup: string): string {
  return [
    "import { Component, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';",
    '',
    '@Component({',
    "  selector: 'app-quantity-field',",
    '  schemas: [CUSTOM_ELEMENTS_SCHEMA],',
    '  template: `',
    indent(markup, 2),
    '  `,',
    '})',
    'export class QuantityField {}',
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

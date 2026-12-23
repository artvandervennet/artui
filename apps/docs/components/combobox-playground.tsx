'use client';

import { Combobox } from '@artui/registry';

import {
  Playground,
  type PlaygroundCode,
  PlaygroundTextField,
  PlaygroundToggle,
} from '@/components/playground';
import { usePlaygroundState } from '@/components/preview/use-playground-state';

const CITIES = [
  { value: 'ant', label: 'Antwerp' },
  { value: 'bru', label: 'Bruges' },
  { value: 'bxl', label: 'Brussels' },
  { value: 'ghe', label: 'Ghent' },
  { value: 'leu', label: 'Leuven' },
  { value: 'lie', label: 'Liège' },
  { value: 'nam', label: 'Namur' },
];

const BOOLEAN_OPTIONS = ['false', 'true'] as const;

interface Settings {
  label: string;
  filter: boolean;
  freeText: boolean;
  clearable: boolean;
  disabled: boolean;
}

export function ComboboxPlayground() {
  const [label, setLabel] = usePlaygroundState('combobox:label', 'City');
  const [filter, setFilter] = usePlaygroundState('combobox:filter', true);
  const [freeText, setFreeText] = usePlaygroundState('combobox:freeText', false);
  const [clearable, setClearable] = usePlaygroundState('combobox:clearable', true);
  const [disabled, setDisabled] = usePlaygroundState('combobox:disabled', false);

  const settings: Settings = { label: escapeHtml(label), filter, freeText, clearable, disabled };
  const isUnnamed = label.trim() === '';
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
      name="ComboboxPlayground"
      previewClass="bg-fd-card p-8 min-h-[360px] flex items-start justify-center"
      preview={
        <Combobox
          label={label}
          name="city"
          filter={filter}
          freeText={freeText}
          clearable={clearable}
          disabled={disabled}
        >
          {CITIES.map((city) => (
            <Combobox.Option key={city.value} value={city.value}>
              {city.label}
            </Combobox.Option>
          ))}
        </Combobox>
      }
      code={code}
      controls={
        <>
          <PlaygroundTextField
            label="label"
            value={label}
            onChange={setLabel}
            placeholder="Name the field…"
            hint={
              isUnnamed ? (
                <p className="text-xs text-amber-600 dark:text-amber-400">
                  &#9888; No name: the error overlay appears in development
                </p>
              ) : undefined
            }
          />
          <BooleanToggle label="filter" value={filter} onChange={setFilter} />
          <BooleanToggle label="freeText" value={freeText} onChange={setFreeText} />
          <BooleanToggle label="clearable" value={clearable} onChange={setClearable} />
          <BooleanToggle label="disabled" value={disabled} onChange={setDisabled} />
        </>
      }
    />
  );
}

function BooleanToggle({
  label,
  value,
  onChange,
}: {
  label: string;
  value: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <PlaygroundToggle
      label={label}
      options={BOOLEAN_OPTIONS}
      value={value ? 'true' : 'false'}
      onChange={(next) => onChange(next === 'true')}
    />
  );
}

function getReactCode(settings: Settings): string {
  const props = [`label="${settings.label}"`, 'name="city"', ...getFlags(settings, 'freeText')];
  return [
    `<Combobox ${props.join(' ')}>`,
    ...CITIES.map(
      (city) => `  <Combobox.Option value="${city.value}">${city.label}</Combobox.Option>`,
    ),
    '</Combobox>',
  ].join('\n');
}

function getVueCode(settings: Settings): string {
  const props = [
    'v-model="city"',
    `label="${settings.label}"`,
    'name="city"',
    ...getFlags(settings, 'free-text'),
  ];
  return [
    '<script setup lang="ts">',
    "import { ref } from 'vue';",
    '',
    "import Combobox from '@/components/ui/vue/combobox.vue';",
    "import ComboboxOption from '@/components/ui/vue/combobox-option.vue';",
    '',
    "const city = ref('');",
    '</script>',
    '',
    '<template>',
    `  <Combobox ${props.join(' ')}>`,
    ...CITIES.map(
      (city) => `    <ComboboxOption value="${city.value}">${city.label}</ComboboxOption>`,
    ),
    '  </Combobox>',
    '</template>',
  ].join('\n');
}

/** Boolean props in the order the docs use; the free-text spelling differs per layer. */
function getFlags(settings: Settings, freeTextProp: string): string[] {
  const flags: string[] = [];
  if (settings.filter) flags.push('filter');
  if (settings.freeText) flags.push(freeTextProp);
  if (settings.clearable) flags.push('clearable');
  if (settings.disabled) flags.push('disabled');
  return flags;
}

/** The element markup, the same in plain HTML and in Svelte and Angular templates. */
function getMarkup(settings: Settings): string {
  const hostAttributes = [
    settings.filter ? ' filter' : '',
    settings.freeText ? ' free-text' : '',
  ].join('');
  const lines = [
    `<artui-combobox${hostAttributes}>`,
    `  <label for="city">${settings.label}</label>`,
    `  <input id="city" name="city" autocomplete="off"${settings.disabled ? ' disabled' : ''}>`,
  ];
  if (settings.clearable) lines.push('  <button aria-label="Clear">×</button>');
  lines.push(
    `  <div role="listbox" aria-label="${settings.label}" popover="manual">`,
    ...CITIES.map(
      (city) => `    <div role="option" data-value="${city.value}">${city.label}</div>`,
    ),
    '  </div>',
    '</artui-combobox>',
  );
  return lines.join('\n');
}

function getAngularCode(markup: string): string {
  return [
    "import { Component, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';",
    '',
    '@Component({',
    "  selector: 'app-city-field',",
    '  schemas: [CUSTOM_ELEMENTS_SCHEMA],',
    '  template: `',
    indent(markup, 2),
    '  `,',
    '})',
    'export class CityField {}',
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

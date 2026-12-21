'use client';

import { CheckboxGroup } from '@artui/registry';
import { useState } from 'react';

import {
  Playground,
  type PlaygroundCode,
  PlaygroundSelect,
  PlaygroundTextField,
  PlaygroundToggle,
} from '@/components/playground';

const OPTIONS = [
  { value: 'cheese', label: 'Cheese', description: '' },
  { value: 'ham', label: 'Ham', description: 'From the farm down the road' },
  { value: 'olives', label: 'Olives', description: '' },
] as const;

const VARIANTS = ['list', 'cards'] as const;
const ORIENTATIONS = ['vertical', 'horizontal'] as const;
const LIMITS = ['none', 'required', 'max 2'] as const;

type Variant = (typeof VARIANTS)[number];
type Orientation = (typeof ORIENTATIONS)[number];
type Limit = (typeof LIMITS)[number];

interface Settings {
  legend: string;
  variant: Variant;
  orientation: Orientation;
  limit: Limit;
  selectAll: boolean;
  disabled: boolean;
}

const BOOLEANS = ['false', 'true'] as const;

export function CheckboxGroupPlayground() {
  const [legend, setLegend] = useState('Toppings');
  const [variant, setVariant] = useState<Variant>('list');
  const [orientation, setOrientation] = useState<Orientation>('vertical');
  const [limit, setLimit] = useState<Limit>('none');
  const [selectAll, setSelectAll] = useState(false);
  const [disabled, setDisabled] = useState(false);

  const settings: Settings = { legend, variant, orientation, limit, selectAll, disabled };
  // Select-all next to max is a compile error, so the playground never offers both.
  const isSelectAllShown = selectAll && limit !== 'max 2';
  const markup = getMarkup(settings);
  const code: PlaygroundCode = {
    html: markup,
    react: getReactCode(settings),
    vue: getVueCode(settings),
    svelte: markup,
    angular: getAngularCode(markup),
  };
  const options = OPTIONS.map((option) => (
    <CheckboxGroup.Option
      key={option.value}
      value={option.value}
      description={option.description || undefined}
    >
      {option.label}
    </CheckboxGroup.Option>
  ));
  const common = {
    legend,
    name: 'toppings',
    variant,
    orientation,
    disabled,
    required: limit === 'required',
  };

  return (
    <Playground
      previewClass="bg-fd-card p-8 min-h-[240px] flex items-center justify-center"
      preview={
        <form
          onSubmit={(event) => event.preventDefault()}
          className="flex flex-col gap-3 items-start"
        >
          {limit === 'max 2' ? (
            <CheckboxGroup key="max" {...common} max={2} hint="Choose up to 2.">
              {options}
            </CheckboxGroup>
          ) : (
            <CheckboxGroup key={String(isSelectAllShown)} {...common} selectAll={isSelectAllShown}>
              {options}
            </CheckboxGroup>
          )}
          <button
            type="submit"
            className="min-h-11 px-4 rounded-md border border-[var(--artui-border)] bg-[var(--artui-bg)] text-[var(--artui-fg)] cursor-pointer"
          >
            Order
          </button>
        </form>
      }
      code={code}
      controls={
        <>
          <PlaygroundTextField
            label="legend"
            value={legend}
            onChange={setLegend}
            placeholder="Name the group…"
            hint={
              legend.trim() === '' ? (
                <p className="text-xs text-amber-600 dark:text-amber-400">
                  &#9888; No legend: the error overlay appears in development
                </p>
              ) : undefined
            }
          />
          <PlaygroundSelect
            label="variant"
            options={VARIANTS}
            value={variant}
            onChange={setVariant}
          />
          <PlaygroundSelect
            label="orientation"
            options={ORIENTATIONS}
            value={orientation}
            onChange={setOrientation}
          />
          <PlaygroundSelect label="limit" options={LIMITS} value={limit} onChange={setLimit} />
          <PlaygroundToggle
            label="selectAll"
            options={BOOLEANS}
            value={selectAll ? 'true' : 'false'}
            onChange={(value) => setSelectAll(value === 'true')}
          />
          <PlaygroundToggle
            label="disabled"
            options={BOOLEANS}
            value={disabled ? 'true' : 'false'}
            onChange={(value) => setDisabled(value === 'true')}
          />
        </>
      }
    />
  );
}

/** Props both layers share, in the spelling each uses. */
function getGroupProps(settings: Settings, isVue: boolean): string[] {
  const props = [`legend="${settings.legend}"`, 'name="toppings"'];
  if (settings.limit === 'required') props.push('required');
  if (settings.limit === 'max 2')
    props.push(isVue ? ':max="2"' : 'max={2}', 'hint="Choose up to 2."');
  else if (settings.selectAll) props.push(isVue ? 'select-all' : 'selectAll');
  if (settings.variant === 'cards') props.push('variant="cards"');
  if (settings.orientation === 'horizontal') props.push('orientation="horizontal"');
  if (settings.disabled) props.push('disabled');
  return props;
}

function getReactCode(settings: Settings): string {
  const options = OPTIONS.map((option) => {
    const description = option.description ? ` description="${option.description}"` : '';
    return `  <CheckboxGroup.Option value="${option.value}"${description}>${option.label}</CheckboxGroup.Option>`;
  });
  return [
    '<CheckboxGroup',
    ...getGroupProps(settings, false).map((prop) => `  ${prop}`),
    '>',
    ...options,
    '</CheckboxGroup>',
  ].join('\n');
}

function getVueCode(settings: Settings): string {
  const options = OPTIONS.map((option) => {
    const description = option.description ? ` description="${option.description}"` : '';
    return `    <CheckboxGroupOption value="${option.value}"${description}>${option.label}</CheckboxGroupOption>`;
  });
  return [
    '<script setup lang="ts">',
    "import { ref } from 'vue';",
    '',
    "import CheckboxGroup from '@/components/ui/vue/checkbox-group.vue';",
    "import CheckboxGroupOption from '@/components/ui/vue/checkbox-group-option.vue';",
    '',
    'const toppings = ref<string[]>([]);',
    '</script>',
    '',
    '<template>',
    '  <CheckboxGroup',
    '    v-model="toppings"',
    ...getGroupProps(settings, true).map((prop) => `    ${prop}`),
    '  >',
    ...options,
    '  </CheckboxGroup>',
    '</template>',
  ].join('\n');
}

/** The element markup, the same in plain HTML and in Svelte and Angular templates. */
function getMarkup(settings: Settings): string {
  const attributes: string[] = [];
  if (settings.limit === 'required') attributes.push('required');
  if (settings.limit === 'max 2') attributes.push('max="2"');
  if (settings.variant === 'cards') attributes.push('variant="cards"');
  if (settings.orientation === 'horizontal') attributes.push('orientation="horizontal"');
  const host = ['<artui-checkbox-group', ...attributes].join(' ');

  const lines = [
    `${host}>`,
    `  <fieldset${settings.disabled ? ' disabled' : ''}>`,
    `    <legend>${settings.legend}</legend>`,
  ];
  if (settings.limit === 'max 2') lines.push('    <p data-artui-hint>Choose up to 2.</p>');
  if (settings.selectAll && settings.limit !== 'max 2') {
    lines.push('    <label data-artui-select-all><input type="checkbox"> Select all</label>');
  }
  for (const option of OPTIONS) {
    if (option.description) {
      lines.push(
        '    <label>',
        `      <input type="checkbox" name="toppings" value="${option.value}" aria-labelledby="${option.value}-title">`,
        `      <span id="${option.value}-title">${option.label}</span>`,
        `      <span data-artui-description>${option.description}</span>`,
        '    </label>',
      );
    } else {
      lines.push(
        `    <label><input type="checkbox" name="toppings" value="${option.value}"> ${option.label}</label>`,
      );
    }
  }
  lines.push('  </fieldset>', '</artui-checkbox-group>');
  return lines.join('\n');
}

function getAngularCode(markup: string): string {
  return [
    "import { Component, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';",
    '',
    '@Component({',
    "  selector: 'app-toppings',",
    '  schemas: [CUSTOM_ELEMENTS_SCHEMA],',
    '  template: `',
    indent(markup, 2),
    '  `,',
    '})',
    'export class Toppings {}',
  ].join('\n');
}

function indent(code: string, depth: number): string {
  const prefix = '  '.repeat(depth);
  return code
    .split('\n')
    .map((line) => prefix + line)
    .join('\n');
}

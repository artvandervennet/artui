'use client';

import { OptionGroup } from '@artui/registry';

import {
  Playground,
  type PlaygroundCode,
  PlaygroundTextField,
  PlaygroundToggle,
} from '@/components/playground';
import { usePlaygroundState } from '@/components/preview/use-playground-state';

const OPTIONS = [
  { value: 'standard', label: 'Standard', description: '3 to 5 working days' },
  { value: 'express', label: 'Express', description: 'Tomorrow, ordered before 18:00' },
  { value: 'pickup', label: 'Pick up', description: 'In one of our shops' },
];

const VARIANTS = ['list', 'cards'] as const;
const ORIENTATIONS = ['vertical', 'horizontal'] as const;
const LIMITS = ['none', 'max 2'] as const;
const BOOLEANS = ['false', 'true'] as const;
const ERROR = 'Express is sold out today.';
const HINT = 'Choose up to 2.';

type Variant = (typeof VARIANTS)[number];
type Orientation = (typeof ORIENTATIONS)[number];
type Limit = (typeof LIMITS)[number];

interface Settings {
  legend: string;
  isMultiple: boolean;
  variant: Variant;
  orientation: Orientation;
  hasDescriptions: boolean;
  isRequired: boolean;
  hasError: boolean;
  limit: Limit;
  hasSelectAll: boolean;
  isDisabled: boolean;
}

export function OptionGroupPlayground() {
  const [legend, setLegend] = usePlaygroundState('option-group:legend', 'Delivery');
  const [isMultiple, setIsMultiple] = usePlaygroundState('option-group:isMultiple', false);
  const [variant, setVariant] = usePlaygroundState<Variant>('option-group:variant', 'list');
  const [orientation, setOrientation] = usePlaygroundState<Orientation>(
    'option-group:orientation',
    'vertical',
  );
  const [hasDescriptions, setHasDescriptions] = usePlaygroundState(
    'option-group:hasDescriptions',
    false,
  );
  const [isRequired, setIsRequired] = usePlaygroundState('option-group:isRequired', false);
  const [hasError, setHasError] = usePlaygroundState('option-group:hasError', false);
  const [limit, setLimit] = usePlaygroundState<Limit>('option-group:limit', 'none');
  const [selectAll, setSelectAll] = usePlaygroundState('option-group:selectAll', false);
  const [isDisabled, setIsDisabled] = usePlaygroundState('option-group:isDisabled', false);
  const [value, setValue] = usePlaygroundState('option-group:value', 'standard');
  const [values, setValues] = usePlaygroundState<string[]>('option-group:values', ['standard']);

  // max and select-all only work with multiple, and never together: those
  // are compile errors, so the playground never renders them.
  const hasMax = isMultiple && limit === 'max 2';
  const hasSelectAll = isMultiple && selectAll && !hasMax;
  const settings: Settings = {
    legend: escapeHtml(legend),
    isMultiple,
    variant,
    orientation,
    hasDescriptions,
    isRequired,
    hasError,
    limit: hasMax ? 'max 2' : 'none',
    hasSelectAll,
    isDisabled,
  };
  const markup = getMarkup(settings);
  const code: PlaygroundCode = {
    html: markup,
    react: getReactCode(settings),
    vue: getVueCode(settings),
    svelte: markup,
    angular: getAngularCode(markup),
  };
  const options = OPTIONS.map((option) => (
    <OptionGroup.Option
      key={option.value}
      value={option.value}
      description={hasDescriptions ? option.description : undefined}
    >
      {option.label}
    </OptionGroup.Option>
  ));
  const common = {
    legend,
    name: 'delivery',
    variant,
    orientation,
    required: isRequired,
    error: hasError ? ERROR : undefined,
    disabled: isDisabled,
  };

  return (
    <Playground
      name="OptionGroupPlayground"
      previewClass="bg-fd-card p-8 min-h-[260px] flex flex-col items-start justify-center gap-4"
      preview={
        <form
          onSubmit={(event) => event.preventDefault()}
          className="flex flex-col gap-3 items-start"
        >
          {/* A key per mode: switching remounts the group with the other kind of input. */}
          {!isMultiple ? (
            <OptionGroup key="single" {...common} value={value} onValueChange={setValue}>
              {options}
            </OptionGroup>
          ) : hasMax ? (
            <OptionGroup
              key="max"
              {...common}
              multiple
              max={2}
              hint={HINT}
              value={values}
              onValueChange={setValues}
            >
              {options}
            </OptionGroup>
          ) : (
            <OptionGroup
              key={`multiple-${hasSelectAll}`}
              {...common}
              multiple
              selectAll={hasSelectAll}
              value={values}
              onValueChange={setValues}
            >
              {options}
            </OptionGroup>
          )}
          <button type="submit">Send</button>
          <p className="m-0 text-xs opacity-70" aria-live="polite">
            onValueChange: {isMultiple ? JSON.stringify(values) : value}
          </p>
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
          <BooleanToggle label="multiple" value={isMultiple} onChange={setIsMultiple} />
          <PlaygroundToggle
            label="variant"
            options={VARIANTS}
            value={variant}
            onChange={setVariant}
          />
          <PlaygroundToggle
            label="orientation"
            options={ORIENTATIONS}
            value={orientation}
            onChange={setOrientation}
          />
          <BooleanToggle
            label="description"
            value={hasDescriptions}
            onChange={setHasDescriptions}
          />
          <BooleanToggle label="required" value={isRequired} onChange={setIsRequired} />
          <BooleanToggle label="error" value={hasError} onChange={setHasError} />
          {isMultiple ? (
            <>
              <PlaygroundToggle label="limit" options={LIMITS} value={limit} onChange={setLimit} />
              {limit === 'none' ? (
                <BooleanToggle label="selectAll" value={selectAll} onChange={setSelectAll} />
              ) : null}
            </>
          ) : null}
          <BooleanToggle label="disabled" value={isDisabled} onChange={setIsDisabled} />
        </>
      }
    />
  );
}

function BooleanToggle(props: {
  label: string;
  value: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <PlaygroundToggle
      label={props.label}
      options={BOOLEANS}
      value={props.value ? 'true' : 'false'}
      onChange={(value) => props.onChange(value === 'true')}
    />
  );
}

/** Props both layers share, in the spelling each uses. */
function getGroupProps(settings: Settings, isVue: boolean): string[] {
  const props = [`legend="${settings.legend}"`];
  if (settings.isMultiple) props.push('multiple');
  props.push('name="delivery"');
  if (settings.limit === 'max 2') props.push(isVue ? ':max="2"' : 'max={2}', `hint="${HINT}"`);
  if (settings.hasSelectAll) props.push(isVue ? 'select-all' : 'selectAll');
  if (settings.variant === 'cards') props.push('variant="cards"');
  if (settings.orientation === 'horizontal') props.push('orientation="horizontal"');
  if (settings.isRequired) props.push('required');
  if (settings.hasError) props.push(`error="${ERROR}"`);
  if (settings.isDisabled) props.push('disabled');
  return props;
}

function getOptionLines(tag: string, hasDescriptions: boolean, indent: string): string[] {
  return OPTIONS.map((option) => {
    const description = hasDescriptions ? ` description="${option.description}"` : '';
    return `${indent}<${tag} value="${option.value}"${description}>${option.label}</${tag}>`;
  });
}

function getReactCode(settings: Settings): string {
  const state = settings.isMultiple
    ? "  const [delivery, setDelivery] = useState<string[]>(['standard']);"
    : "  const [delivery, setDelivery] = useState('standard');";
  return [
    "import { useState } from 'react';",
    "import { OptionGroup } from '@/components/ui/react/option-group';",
    '',
    'export function Delivery() {',
    state,
    '  return (',
    '    <OptionGroup',
    ...[...getGroupProps(settings, false), 'value={delivery}', 'onValueChange={setDelivery}'].map(
      (prop) => `      ${prop}`,
    ),
    '    >',
    ...getOptionLines('OptionGroup.Option', settings.hasDescriptions, '      '),
    '    </OptionGroup>',
    '  );',
    '}',
  ].join('\n');
}

function getVueCode(settings: Settings): string {
  const state = settings.isMultiple
    ? "const delivery = ref<string[]>(['standard']);"
    : "const delivery = ref('standard');";
  return [
    '<script setup lang="ts">',
    "import { ref } from 'vue';",
    "import OptionGroup from '@/components/ui/vue/option-group.vue';",
    "import OptionGroupOption from '@/components/ui/vue/option-group-option.vue';",
    '',
    state,
    '</script>',
    '',
    '<template>',
    '  <OptionGroup',
    ...['v-model="delivery"', ...getGroupProps(settings, true)].map((prop) => `    ${prop}`),
    '  >',
    ...getOptionLines('OptionGroupOption', settings.hasDescriptions, '    '),
    '  </OptionGroup>',
    '</template>',
  ].join('\n');
}

/** The element markup, the same in plain HTML and in Svelte and Angular templates. */
function getMarkup(settings: Settings): string {
  const type = settings.isMultiple ? 'checkbox' : 'radio';
  const host = [
    '<artui-option-group',
    ...(settings.isMultiple ? ['multiple'] : []),
    ...(settings.isMultiple && settings.isRequired ? ['required'] : []),
    ...(settings.limit === 'max 2' ? ['max="2"'] : []),
    ...(settings.variant === 'cards' ? ['variant="cards"'] : []),
    ...(settings.orientation === 'horizontal' ? ['orientation="horizontal"'] : []),
    ...(settings.hasError ? [`error="${ERROR}"`] : []),
  ].join(' ');
  // Radios carry required themselves; a group of boxes has it on the host.
  const required = !settings.isMultiple && settings.isRequired ? ' required' : '';

  const lines = [
    `${host}>`,
    `  <fieldset${settings.isDisabled ? ' disabled' : ''}>`,
    `    <legend>${settings.legend}</legend>`,
  ];
  if (settings.limit === 'max 2') lines.push(`    <p data-artui-hint>${HINT}</p>`);
  if (settings.hasError) lines.push('    <p data-artui-error-message></p>');
  if (settings.hasSelectAll)
    lines.push('    <label data-artui-select-all><input type="checkbox"> Select all</label>');
  for (const option of OPTIONS) {
    const checked = option.value === 'standard' ? ' checked' : '';
    const input = `<input type="${type}" name="delivery" value="${option.value}"${checked}${required}`;
    if (!settings.hasDescriptions) {
      lines.push(`    <label>${input}> ${option.label}</label>`);
      continue;
    }
    lines.push(
      '    <label>',
      `      ${input} aria-labelledby="${option.value}-title">`,
      `      <span id="${option.value}-title">${option.label}</span>`,
      `      <span data-artui-description>${option.description}</span>`,
      '    </label>',
    );
  }
  lines.push('  </fieldset>', '</artui-option-group>');
  return lines.join('\n');
}

function getAngularCode(markup: string): string {
  return [
    "import { Component, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';",
    '',
    '@Component({',
    "  selector: 'app-delivery-options',",
    '  schemas: [CUSTOM_ELEMENTS_SCHEMA],',
    '  template: `',
    ...markup.split('\n').map((line) => `    ${line}`),
    '  `,',
    '})',
    'export class DeliveryOptions {}',
  ].join('\n');
}

function escapeHtml(text: string): string {
  return text.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
}

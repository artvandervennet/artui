'use client';

import { RadioGroup } from '@artui/registry';
import { useState } from 'react';

import { Playground, type PlaygroundCode, PlaygroundToggle } from '@/components/playground';

type Variant = 'list' | 'cards';
type Orientation = 'vertical' | 'horizontal';

const VARIANTS: Variant[] = ['list', 'cards'];
const ORIENTATIONS: Orientation[] = ['vertical', 'horizontal'];

const OPTIONS = [
  { value: 'standard', label: 'Standard', description: '3 to 5 working days' },
  { value: 'express', label: 'Express', description: 'Tomorrow, ordered before 18:00' },
  { value: 'pickup', label: 'Pick up', description: 'In one of our shops' },
];

interface CodeOptions {
  variant: Variant;
  orientation: Orientation;
  hasDescriptions: boolean;
  isRequired: boolean;
  hasError: boolean;
}

const ERROR = 'Express is sold out today.';

export function RadioGroupPlayground() {
  const [variant, setVariant] = useState<Variant>('list');
  const [orientation, setOrientation] = useState<Orientation>('vertical');
  const [hasDescriptions, setHasDescriptions] = useState(false);
  const [isRequired, setIsRequired] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [value, setValue] = useState('standard');

  const options: CodeOptions = { variant, orientation, hasDescriptions, isRequired, hasError };
  const markup = getMarkup(options);
  const code: PlaygroundCode = {
    html: markup,
    react: getReactCode(options),
    vue: getVueCode(options),
    svelte: markup,
    angular: markup,
  };

  return (
    <Playground
      previewClass="bg-fd-card p-8 min-h-[260px] flex flex-col items-start justify-center gap-4"
      preview={
        <>
          <RadioGroup
            legend="Delivery"
            value={value}
            onValueChange={setValue}
            variant={variant}
            orientation={orientation}
            required={isRequired}
            error={hasError ? ERROR : undefined}
          >
            {OPTIONS.map((option) => (
              <RadioGroup.Option
                key={option.value}
                value={option.value}
                description={hasDescriptions ? option.description : undefined}
              >
                {option.label}
              </RadioGroup.Option>
            ))}
          </RadioGroup>
          <p className="m-0 text-xs opacity-70" aria-live="polite">
            onValueChange: {value}
          </p>
        </>
      }
      code={code}
      controls={
        <>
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
      options={['false', 'true'] as const}
      value={props.value ? 'true' : 'false'}
      onChange={(value) => props.onChange(value === 'true')}
    />
  );
}

function getMarkup({
  variant,
  orientation,
  hasDescriptions,
  isRequired,
  hasError,
}: CodeOptions): string {
  const host = [
    variant === 'cards' ? ' variant="cards"' : '',
    orientation === 'horizontal' ? ' orientation="horizontal"' : '',
    hasError ? ` error="${ERROR}"` : '',
  ].join('');
  const required = isRequired ? ' required' : '';
  const labels = OPTIONS.flatMap((option) => {
    const checked = option.value === 'standard' ? ' checked' : '';
    if (!hasDescriptions) {
      return [
        `    <label><input type="radio" name="delivery" value="${option.value}"${checked}${required}> ${option.label}</label>`,
      ];
    }
    return [
      '    <label>',
      `      <input type="radio" name="delivery" value="${option.value}"${checked}${required}`,
      `        aria-labelledby="${option.value}-title" aria-describedby="${option.value}-text">`,
      `      <span id="${option.value}-title">${option.label}</span>`,
      `      <span id="${option.value}-text" data-artui-description>${option.description}</span>`,
      '    </label>',
    ];
  });
  return [
    `<artui-radio-group${host}>`,
    '  <fieldset>',
    '    <legend>Delivery</legend>',
    ...(isRequired || hasError ? ['    <p data-artui-error-message></p>'] : []),
    ...labels,
    '  </fieldset>',
    '</artui-radio-group>',
  ].join('\n');
}

function getGroupProps({ variant, orientation, isRequired, hasError }: CodeOptions): string[] {
  return [
    'legend="Delivery"',
    ...(variant === 'cards' ? ['variant="cards"'] : []),
    ...(orientation === 'horizontal' ? ['orientation="horizontal"'] : []),
    ...(isRequired ? ['required'] : []),
    ...(hasError ? [`error="${ERROR}"`] : []),
  ];
}

function getOptionLines(tag: string, hasDescriptions: boolean): string[] {
  return OPTIONS.map((option) => {
    const description = hasDescriptions ? ` description="${option.description}"` : '';
    return `      <${tag} value="${option.value}"${description}>${option.label}</${tag}>`;
  });
}

function getReactCode(options: CodeOptions): string {
  const props = ['value={delivery}', 'onValueChange={setDelivery}', ...getGroupProps(options)];
  return [
    "import { useState } from 'react';",
    "import { RadioGroup } from '@/components/ui/react/radio-group';",
    '',
    'export function Delivery() {',
    "  const [delivery, setDelivery] = useState('standard');",
    '  return (',
    `    <RadioGroup ${props.join(' ')}>`,
    ...getOptionLines('RadioGroup.Option', options.hasDescriptions),
    '    </RadioGroup>',
    '  );',
    '}',
  ].join('\n');
}

function getVueCode(options: CodeOptions): string {
  const props = ['v-model="delivery"', ...getGroupProps(options)];
  return [
    '<script setup lang="ts">',
    "import { ref } from 'vue';",
    "import RadioGroup from '@/components/ui/vue/radio-group.vue';",
    "import RadioGroupOption from '@/components/ui/vue/radio-group-option.vue';",
    '',
    "const delivery = ref('standard');",
    '</script>',
    '',
    '<template>',
    `  <RadioGroup ${props.join(' ')}>`,
    ...getOptionLines('RadioGroupOption', options.hasDescriptions).map((line) => line.slice(2)),
    '  </RadioGroup>',
    '</template>',
  ].join('\n');
}

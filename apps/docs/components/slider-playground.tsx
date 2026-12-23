'use client';

import { Slider } from '@artui/registry';

import {
  Playground,
  type PlaygroundCode,
  PlaygroundSlider,
  PlaygroundToggle,
} from '@/components/playground';
import { usePlaygroundState } from '@/components/preview/use-playground-state';

type SliderMode = 'single' | 'range';
type SliderOrientation = 'horizontal' | 'vertical';
type SliderDomain = 'numeric' | 'weekday';
type DisabledState = 'off' | 'on';
type ValuesState = 'off' | 'on';

const MODES: SliderMode[] = ['single', 'range'];
const ORIENTATIONS: SliderOrientation[] = ['horizontal', 'vertical'];
const DOMAINS: SliderDomain[] = ['numeric', 'weekday'];
const DISABLED_STATES: DisabledState[] = ['off', 'on'];
const VALUES_STATES: ValuesState[] = ['off', 'on'];

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const WEEKDAYS_SOURCE = `const WEEKDAYS = [${WEEKDAYS.map((day) => `'${day}'`).join(', ')}];`;

/** What the generated code needs to know; the same for every framework. */
interface SliderSetup {
  isRange: boolean;
  isWeekday: boolean;
  isVertical: boolean;
  isDisabled: boolean;
  showValues: boolean;
  min: number;
  max: number;
  step: number;
  values: number[];
}

interface Thumb {
  name: string;
  label: string;
  state: string;
}

export function SliderPlayground() {
  const [mode, setMode] = usePlaygroundState<SliderMode>('slider:mode', 'single');
  const [orientation, setOrientation] = usePlaygroundState<SliderOrientation>(
    'slider:orientation',
    'horizontal',
  );
  const [domain, setDomain] = usePlaygroundState<SliderDomain>('slider:domain', 'numeric');
  const [disabled, setDisabled] = usePlaygroundState<DisabledState>('slider:disabled', 'off');
  const [values, setValues] = usePlaygroundState<ValuesState>('slider:values', 'off');

  const [singleValue, setSingleValue] = usePlaygroundState('slider:singleValue', 250);
  const [rangeValue, setRangeValue] = usePlaygroundState<readonly [number, number]>(
    'slider:rangeValue',
    [100, 750],
  );

  const [minValue, setMinValue] = usePlaygroundState('slider:minValue', 0);
  const [maxValue, setMaxValue] = usePlaygroundState('slider:maxValue', 1000);
  const [stepValue, setStepValue] = usePlaygroundState('slider:stepValue', 10);

  const isWeekday = mode === 'single' && domain === 'weekday';
  const isDisabled = disabled === 'on';
  const showValues = values === 'on';

  // Weekday domain (single mode only) stays a small 0-6 integer range so the WEEKDAYS lookup
  // stays valid; every other case is driven by the min/max/step controls.
  const min = isWeekday ? 0 : minValue;
  const max = isWeekday ? 6 : maxValue;
  const step = isWeekday ? 1 : stepValue;

  function formatSingle(v: number): string {
    return isWeekday ? (WEEKDAYS[v] ?? String(v)) : `€${v}`;
  }

  const setup: SliderSetup = {
    isRange: mode === 'range',
    isWeekday,
    isVertical: orientation === 'vertical',
    isDisabled,
    showValues,
    min,
    max,
    step,
    values:
      mode === 'range'
        ? [clamp(100, min, max), clamp(750, min, max)]
        : [isWeekday ? 1 : clamp(250, min, max)],
  };
  const code: PlaygroundCode = {
    html: getHtmlCode(setup),
    react: getReactCode(setup),
    vue: getVueCode(setup),
    svelte: getSvelteCode(setup),
    angular: getAngularCode(setup),
  };

  return (
    <Playground
      name="SliderPlayground"
      previewClass={
        orientation === 'vertical'
          ? 'bg-fd-card p-8 min-h-[280px] flex items-center justify-center'
          : // Narrow sides: with values shown, the slider is about as wide as the frame.
            'bg-fd-card px-4 py-8 min-h-[180px] flex items-center justify-center'
      }
      preview={
        mode === 'single' ? (
          <Slider
            key={`single-${orientation}-${domain}`}
            min={min}
            max={max}
            step={step}
            value={clamp(singleValue, min, max)}
            onValueChange={(v) => setSingleValue(v)}
            aria-label={isWeekday ? 'Pickup day' : 'Maximum price'}
            formatValue={formatSingle}
            orientation={orientation}
            disabled={isDisabled}
            showValues={showValues}
          />
        ) : (
          <Slider
            key={`range-${orientation}`}
            min={min}
            max={max}
            step={step}
            value={[clamp(rangeValue[0], min, max), clamp(rangeValue[1], min, max)]}
            onValueChange={(v: readonly [number, number]) => setRangeValue(v)}
            aria-label="Price range"
            formatValue={(v) => `€${v}`}
            orientation={orientation}
            disabled={isDisabled}
            showValues={showValues}
            thumbs={[{ 'aria-label': 'Minimum price' }, { 'aria-label': 'Maximum price' }]}
          />
        )
      }
      code={code}
      codeNote={
        <p className="mt-2 text-xs text-fd-muted-foreground">
          The preview keeps its value when you change a control. The code starts the slider at the
          value shown and leaves it to the user.
        </p>
      }
      controls={
        <>
          <PlaygroundToggle label="mode" options={MODES} value={mode} onChange={setMode} />
          <PlaygroundToggle
            label="orientation"
            options={ORIENTATIONS}
            value={orientation}
            onChange={setOrientation}
          />
          {mode === 'single' && (
            <PlaygroundToggle
              label="domain"
              options={DOMAINS}
              value={domain}
              onChange={setDomain}
            />
          )}
          {(mode === 'range' || (mode === 'single' && domain === 'numeric')) && (
            <>
              <PlaygroundSlider
                label="min"
                min={0}
                max={500}
                step={10}
                value={minValue}
                onChange={setMinValue}
              />
              <PlaygroundSlider
                label="max"
                min={100}
                max={1000}
                step={10}
                value={maxValue}
                onChange={setMaxValue}
              />
              <PlaygroundSlider
                label="step"
                min={1}
                max={100}
                step={1}
                value={stepValue}
                onChange={setStepValue}
              />
            </>
          )}
          <PlaygroundToggle
            label="disabled"
            options={DISABLED_STATES}
            value={disabled}
            onChange={setDisabled}
          />
          <PlaygroundToggle
            label="values"
            options={VALUES_STATES}
            value={values}
            onChange={setValues}
          />
        </>
      }
    />
  );
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function getThumbs(setup: SliderSetup): Thumb[] {
  if (setup.isRange) {
    return [
      { name: 'min-price', label: 'Minimum price', state: 'low' },
      { name: 'max-price', label: 'Maximum price', state: 'high' },
    ];
  }
  return setup.isWeekday
    ? [{ name: 'pickup-day', label: 'Pickup day', state: 'day' }]
    : [{ name: 'max-price', label: 'Maximum price', state: 'price' }];
}

function formatText(setup: SliderSetup, value: number): string {
  return setup.isWeekday ? (WEEKDAYS[value] ?? String(value)) : `€${value}`;
}

/** Attributes of <artui-slider>, the same in HTML, Svelte and Angular templates. */
function getHostAttributes(setup: SliderSetup): string {
  const attributes: string[] = [];
  if (setup.isRange) attributes.push('aria-label="Price range"');
  if (setup.isVertical) attributes.push('orientation="vertical"');
  if (setup.isDisabled) attributes.push('disabled');
  if (setup.showValues) {
    attributes.push(
      'show-values',
      `min-label="${formatText(setup, setup.min)}"`,
      `max-label="${formatText(setup, setup.max)}"`,
    );
  }
  return attributes.map((attribute) => ` ${attribute}`).join('');
}

/** The input's own attributes, without its text value. */
function getInputAttributes(setup: SliderSetup, thumb: Thumb, index: number): string[] {
  return [
    'type="range"',
    `name="${thumb.name}"`,
    `min="${setup.min}"`,
    `max="${setup.max}"`,
    `step="${setup.step}"`,
    `value="${setup.values[index]}"`,
    `aria-label="${thumb.label}"`,
  ];
}

function getHtmlCode(setup: SliderSetup): string {
  const thumbs = getThumbs(setup);
  const hostId = setup.isRange ? ' id="price-range"' : '';
  const lines = [`<artui-slider${hostId}${getHostAttributes(setup)}>`];
  thumbs.forEach((thumb, index) => {
    const id = setup.isRange ? '' : ` id="${thumb.name}"`;
    const text = formatText(setup, setup.values[index] ?? setup.min);
    lines.push(
      `  <input${id} ${getInputAttributes(setup, thumb, index).join(' ')} aria-valuetext="${text}">`,
    );
  });
  const format = setup.isWeekday ? 'WEEKDAYS[input.valueAsNumber]' : `\`€\${input.value}\``;
  lines.push('</artui-slider>', '', '<script type="module">');
  if (setup.isWeekday) lines.push(`  ${WEEKDAYS_SOURCE}`);
  if (setup.isRange) {
    lines.push(
      "  for (const input of document.querySelectorAll('#price-range input')) {",
      "    input.addEventListener('input', () => {",
      `      input.setAttribute('aria-valuetext', ${format});`,
      '    });',
      '  }',
    );
  } else {
    lines.push(
      `  const input = document.getElementById('${thumbs[0]?.name}');`,
      "  input.addEventListener('input', () => {",
      `    input.setAttribute('aria-valuetext', ${format});`,
      '  });',
    );
  }
  lines.push('</script>');
  return lines.join('\n');
}

function getReactCode(setup: SliderSetup): string {
  const name = setup.isWeekday ? 'PickupDay' : setup.isRange ? 'PriceRange' : 'PriceFilter';
  const value = setup.isRange ? `[${setup.values.join(', ')}]` : String(setup.values[0]);
  const props = [`min={${setup.min}}`, `max={${setup.max}}`, `step={${setup.step}}`];
  props.push(`defaultValue={${value}}`);
  props.push(`aria-label="${setup.isRange ? 'Price range' : getThumbs(setup)[0]?.label}"`);
  props.push(
    setup.isWeekday
      ? 'formatValue={(value) => WEEKDAYS[value]}'
      : `formatValue={(value) => \`€\${value}\`}`,
  );
  if (setup.isVertical) props.push('orientation="vertical"');
  if (setup.isDisabled) props.push('disabled');
  if (setup.showValues) props.push('showValues');
  const lines = ["import { Slider } from '@/components/ui/react/slider';", ''];
  if (setup.isWeekday) lines.push(WEEKDAYS_SOURCE, '');
  lines.push(`export function ${name}() {`, '  return (', '    <Slider');
  for (const prop of props) lines.push(`      ${prop}`);
  if (setup.isRange) {
    lines.push(
      '      thumbs={[',
      "        { 'aria-label': 'Minimum price' },",
      "        { 'aria-label': 'Maximum price' },",
      '      ]}',
    );
  }
  lines.push('    />', '  );', '}');
  return lines.join('\n');
}

function getVueCode(setup: SliderSetup): string {
  const value = setup.isRange ? `[${setup.values.join(', ')}]` : String(setup.values[0]);
  const props = [`:min="${setup.min}"`, `:max="${setup.max}"`, `:step="${setup.step}"`];
  props.push(`:default-value="${value}"`);
  props.push(`aria-label="${setup.isRange ? 'Price range' : getThumbs(setup)[0]?.label}"`);
  props.push(
    setup.isWeekday
      ? ':format-value="(value) => WEEKDAYS[value]"'
      : `:format-value="(value) => \`€\${value}\`"`,
  );
  if (setup.isVertical) props.push('orientation="vertical"');
  if (setup.isDisabled) props.push('disabled');
  if (setup.showValues) props.push('show-values');
  if (setup.isRange) {
    props.push(
      ":thumbs=\"[{ 'aria-label': 'Minimum price' }, { 'aria-label': 'Maximum price' }]\"",
    );
  }
  const lines = [
    '<script setup lang="ts">',
    "import Slider from '@/components/ui/vue/slider.vue';",
  ];
  if (setup.isWeekday) lines.push('', WEEKDAYS_SOURCE);
  lines.push('</script>', '', '<template>', '  <Slider');
  for (const prop of props) lines.push(`    ${prop}`);
  lines.push('  />', '</template>');
  return lines.join('\n');
}

function getSvelteCode(setup: SliderSetup): string {
  const thumbs = getThumbs(setup);
  const lines = ['<script lang="ts">'];
  if (setup.isWeekday) lines.push(`  ${WEEKDAYS_SOURCE}`, '');
  thumbs.forEach((thumb, index) => {
    lines.push(`  let ${thumb.state} = $state(${setup.values[index]});`);
  });
  lines.push('</script>', '', `<artui-slider${getHostAttributes(setup)}>`);
  for (const [index, thumb] of thumbs.entries()) {
    const text = setup.isWeekday ? `{WEEKDAYS[${thumb.state}]}` : `{\`€\${${thumb.state}}\`}`;
    lines.push('  <input');
    for (const attribute of getInputAttributes(setup, thumb, index)) lines.push(`    ${attribute}`);
    lines.push(
      `    aria-valuetext=${text}`,
      `    oninput={(event) => (${thumb.state} = event.currentTarget.valueAsNumber)}`,
      '  >',
    );
  }
  lines.push('</artui-slider>');
  return lines.join('\n');
}

function getAngularCode(setup: SliderSetup): string {
  const thumbs = getThumbs(setup);
  const className = setup.isWeekday ? 'PickupDay' : setup.isRange ? 'PriceRange' : 'PriceFilter';
  const selector = setup.isWeekday
    ? 'app-pickup-day'
    : setup.isRange
      ? 'app-price-range'
      : 'app-price-filter';
  const markup = [`<artui-slider${getHostAttributes(setup)}>`];
  for (const [index, thumb] of thumbs.entries()) {
    const text = setup.isWeekday ? `dayName()` : `'€' + ${thumb.state}()`;
    markup.push('  <input');
    for (const attribute of getInputAttributes(setup, thumb, index))
      markup.push(`    ${attribute}`);
    markup.push(
      `    [attr.aria-valuetext]="${text}"`,
      `    (input)="${thumb.state}.set(toNumber($event))"`,
      '  >',
    );
  }
  markup.push('</artui-slider>');

  const imports = setup.isWeekday
    ? 'Component, computed, CUSTOM_ELEMENTS_SCHEMA, signal'
    : 'Component, CUSTOM_ELEMENTS_SCHEMA, signal';
  const lines = [`import { ${imports} } from '@angular/core';`, ''];
  if (setup.isWeekday) lines.push(WEEKDAYS_SOURCE, '');
  lines.push(
    '@Component({',
    `  selector: '${selector}',`,
    '  schemas: [CUSTOM_ELEMENTS_SCHEMA],',
    '  template: `',
    ...markup.map((line) => `    ${line}`),
    '  `,',
    '})',
    `export class ${className} {`,
  );
  thumbs.forEach((thumb, index) => {
    lines.push(`  protected readonly ${thumb.state} = signal(${setup.values[index]});`);
  });
  if (setup.isWeekday)
    lines.push('  protected readonly dayName = computed(() => WEEKDAYS[this.day()]);');
  lines.push(
    '',
    '  protected toNumber(event: Event): number {',
    '    return (event.target as HTMLInputElement).valueAsNumber;',
    '  }',
    '}',
  );
  return lines.join('\n');
}

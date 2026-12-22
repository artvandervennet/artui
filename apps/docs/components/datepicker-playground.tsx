'use client';

import { Datepicker, WEEKDAY_NAMES, type WeekdayName } from '@artui/registry';

import {
  Playground,
  type PlaygroundCode,
  PlaygroundSelect,
  PlaygroundToggle,
} from '@/components/playground';
import { usePlaygroundState } from '@/components/preview/use-playground-state';

// 'browser' leaves locale out, so the calendar follows the visitor's browser language.
type LocaleOption =
  | 'browser'
  | 'en-US'
  | 'en-GB'
  | 'nl-BE'
  | 'fr-FR'
  | 'de-DE'
  | 'es-ES'
  | 'pt-BR'
  | 'ja-JP';
// 'locale' leaves week-start out, so the week starts on the locale's first day.
type WeekStartOption = 'locale' | WeekdayName;
type RangeOption = 'none' | 'this-year' | 'future-only';
type DisabledOption = 'none' | 'weekends' | 'odd-days';
type ErrorOption = 'none' | 'shown';
type RequiredOption = 'no' | 'yes';

const LOCALES: LocaleOption[] = [
  'browser',
  'en-US',
  'en-GB',
  'nl-BE',
  'fr-FR',
  'de-DE',
  'es-ES',
  'pt-BR',
  'ja-JP',
];
const LOCALE_LABELS: Partial<Record<LocaleOption, string>> = {
  browser: "visitor's browser language",
};
const WEEK_STARTS: WeekStartOption[] = ['locale', ...WEEKDAY_NAMES];
const WEEK_START_LABELS: Partial<Record<WeekStartOption, string>> = { locale: 'locale default' };
const RANGES: RangeOption[] = ['none', 'this-year', 'future-only'];
const DISABLED: DisabledOption[] = ['none', 'weekends', 'odd-days'];
const ERRORS: ErrorOption[] = ['none', 'shown'];
const REQUIREDS: RequiredOption[] = ['no', 'yes'];

const SAMPLE_ERROR = 'Please choose a date.';

export function DatepickerPlayground() {
  const [date, setDate] = usePlaygroundState<Date | null>('datepicker:date', null);
  const [locale, setLocale] = usePlaygroundState<LocaleOption>('datepicker:locale', 'browser');
  const [weekStart, setWeekStart] = usePlaygroundState<WeekStartOption>(
    'datepicker:weekStart',
    'locale',
  );
  const [range, setRange] = usePlaygroundState<RangeOption>('datepicker:range', 'none');
  const [disabledRule, setDisabledRule] = usePlaygroundState<DisabledOption>(
    'datepicker:disabledRule',
    'none',
  );
  const [errorRule, setErrorRule] = usePlaygroundState<ErrorOption>('datepicker:errorRule', 'none');
  const [requiredRule, setRequiredRule] = usePlaygroundState<RequiredOption>(
    'datepicker:requiredRule',
    'no',
  );

  const now = new Date();
  const min =
    range === 'this-year'
      ? new Date(now.getFullYear(), 0, 1)
      : range === 'future-only'
        ? new Date(now.getFullYear(), now.getMonth(), now.getDate())
        : undefined;
  const max = range === 'this-year' ? new Date(now.getFullYear(), 11, 31) : undefined;

  const isDateDisabled =
    disabledRule === 'weekends'
      ? (d: Date) => d.getDay() === 0 || d.getDay() === 6
      : disabledRule === 'odd-days'
        ? (d: Date) => d.getDate() % 2 !== 0
        : undefined;

  const error = errorRule === 'shown' ? SAMPLE_ERROR : undefined;
  const required = requiredRule === 'yes';

  const setup: DatepickerSetup = {
    locale: locale === 'browser' ? undefined : locale,
    weekStart: weekStart === 'locale' ? undefined : weekStart,
    range,
    disabledRule,
    required,
    error,
    now,
  };
  const code: PlaygroundCode = {
    html: getHtmlCode(setup),
    react: getReactCode(setup),
    vue: getVueCode(setup),
    svelte: getSvelteCode(setup),
    angular: getAngularCode(setup),
  };

  // Formatted only once a date is picked, so the server HTML never depends on
  // the language of the server or of the visitor's browser.
  const displayValue = date
    ? new Intl.DateTimeFormat(setup.locale, { dateStyle: 'long' }).format(date)
    : 'No date selected';

  return (
    <Playground
      name="DatepickerPlayground"
      previewClass="bg-fd-card p-8 min-h-[220px] flex flex-col items-center justify-center gap-4"
      preview={
        <>
          <Datepicker
            label="Appointment date"
            value={date}
            onChange={setDate}
            locale={setup.locale}
            weekStart={setup.weekStart}
            min={min}
            max={max}
            isDateDisabled={isDateDisabled}
            required={required}
            error={error}
          />
          <p className="text-xs text-fd-muted-foreground mt-2 mb-0">
            Selected: <span className="font-mono text-fd-foreground">{displayValue}</span>
          </p>
          <p className="m-0 text-xs text-fd-muted-foreground">
            The selected day uses the themeable <span className="font-mono">--artui-accent</span>{' '}
            color.
          </p>
        </>
      }
      code={code}
      codeNote={
        range !== 'none' && (
          // The attribute <Only> writes: global CSS shows this note only for these frameworks.
          <div data-framework-variant="html svelte angular">
            <p className="mt-2 text-xs text-fd-muted-foreground">
              The input's <span className="font-mono">min</span> and{' '}
              <span className="font-mono">max</span> are fixed dates here. Set them from code when
              they depend on today.
            </p>
          </div>
        )
      }
      controls={
        <>
          <PlaygroundSelect
            label="locale"
            options={LOCALES}
            optionLabels={LOCALE_LABELS}
            value={locale}
            onChange={setLocale}
            hint={
              <>
                <span className="font-mono">locale</span> sets the calendar's language and first day
                of the week. The typed format of the date field always follows the visitor's own
                device.
              </>
            }
          />
          <PlaygroundSelect
            label="weekStart"
            options={WEEK_STARTS}
            optionLabels={WEEK_START_LABELS}
            value={weekStart}
            onChange={setWeekStart}
          />
          <PlaygroundToggle label="min/max" options={RANGES} value={range} onChange={setRange} />
          <PlaygroundToggle
            label="isDateDisabled"
            options={DISABLED}
            value={disabledRule}
            onChange={setDisabledRule}
          />
          <PlaygroundToggle
            label="required"
            options={REQUIREDS}
            value={requiredRule}
            onChange={setRequiredRule}
          />
          <PlaygroundToggle
            label="error"
            options={ERRORS}
            value={errorRule}
            onChange={setErrorRule}
          />
        </>
      }
    />
  );
}

/** What the generated code needs to know; the same for every framework. */
interface DatepickerSetup {
  /** Undefined to follow the visitor's browser language. */
  locale: string | undefined;
  /** Undefined to start the week on the locale's first day. */
  weekStart: WeekdayName | undefined;
  range: RangeOption;
  disabledRule: DisabledOption;
  required: boolean;
  error: string | undefined;
  now: Date;
}

// The day test as source, the same in every framework.
const DISABLED_TESTS: Record<Exclude<DisabledOption, 'none'>, string> = {
  weekends: '(day) => day.getDay() === 0 || day.getDay() === 6',
  'odd-days': '(day) => day.getDate() % 2 !== 0',
};

/** min and max as `Date` expressions, so the React and Vue code stays right in any year. */
function getDateExpressions(range: RangeOption): { min?: string; max?: string } {
  if (range === 'this-year') {
    return {
      min: 'new Date(new Date().getFullYear(), 0, 1)',
      max: 'new Date(new Date().getFullYear(), 11, 31)',
    };
  }
  return range === 'future-only' ? { min: 'new Date()' } : {};
}

/** min and max as the input's YYYY-MM-DD attributes, for the markup written by hand. */
function getInputAttributes(setup: DatepickerSetup): string[] {
  const year = setup.now.getFullYear();
  const attributes = ['id="appointment"', 'type="date"', 'name="appointment"'];
  if (setup.range === 'this-year') attributes.push(`min="${year}-01-01"`, `max="${year}-12-31"`);
  if (setup.range === 'future-only') attributes.push(`min="${toIsoDate(setup.now)}"`);
  if (setup.required) attributes.push('required');
  attributes.push('aria-describedby="appointment-error"');
  return attributes;
}

function toIsoDate(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

/** locale and week-start as host attributes, each with a leading space, or nothing. */
function getHostAttributes(setup: DatepickerSetup): string {
  const locale = setup.locale ? ` locale="${setup.locale}"` : '';
  const weekStart = setup.weekStart ? ` week-start="${setup.weekStart}"` : '';
  return locale + weekStart;
}

function getErrorLine(setup: DatepickerSetup): string {
  return `<p id="appointment-error" data-artui-error-message>${setup.error ?? ''}</p>`;
}

function getHtmlCode(setup: DatepickerSetup): string {
  const hasRule = setup.disabledRule !== 'none';
  const lines = [
    `<artui-datepicker${hasRule ? ' id="appointment-picker"' : ''}${getHostAttributes(setup)}>`,
    '  <label for="appointment">Appointment date</label>',
    `  ${getErrorLine(setup)}`,
    `  <input ${getInputAttributes(setup).join(' ')}>`,
    '</artui-datepicker>',
  ];
  if (setup.disabledRule !== 'none') {
    lines.push(
      '',
      '<script type="module">',
      "  import { listDisabledDates } from '@/components/ui/datepicker-dates';",
      '',
      "  const picker = document.getElementById('appointment-picker');",
      "  picker.addEventListener('artui-month-change', (event) => {",
      `    const days = listDisabledDates(event.detail, ${DISABLED_TESTS[setup.disabledRule]});`,
      "    picker.setAttribute('disabled-dates', days);",
      '  });',
      '</script>',
    );
  }
  return lines.join('\n');
}

function getReactCode(setup: DatepickerSetup): string {
  const { min, max } = getDateExpressions(setup.range);
  const props = ['label="Appointment date"'];
  if (setup.locale) props.push(`locale="${setup.locale}"`);
  if (setup.weekStart) props.push(`weekStart="${setup.weekStart}"`);
  if (min) props.push(`min={${min}}`);
  if (max) props.push(`max={${max}}`);
  if (setup.disabledRule !== 'none')
    props.push(`isDateDisabled={${DISABLED_TESTS[setup.disabledRule]}}`);
  if (setup.required) props.push('required');
  if (setup.error) props.push(`error="${setup.error}"`);
  props.push('value={date}', 'onChange={setDate}');
  return [
    "import { useState } from 'react';",
    '',
    "import { Datepicker } from '@/components/ui/react/datepicker';",
    '',
    'export function AppointmentDate() {',
    '  const [date, setDate] = useState<Date | null>(null);',
    '',
    '  return (',
    '    <Datepicker',
    ...props.map((prop) => `      ${prop}`),
    '    />',
    '  );',
    '}',
  ].join('\n');
}

function getVueCode(setup: DatepickerSetup): string {
  const { min, max } = getDateExpressions(setup.range);
  const props = ['v-model="date"', 'label="Appointment date"'];
  if (setup.locale) props.push(`locale="${setup.locale}"`);
  if (setup.weekStart) props.push(`week-start="${setup.weekStart}"`);
  if (min) props.push(`:min="${min}"`);
  if (max) props.push(`:max="${max}"`);
  if (setup.disabledRule !== 'none')
    props.push(`:is-date-disabled="${DISABLED_TESTS[setup.disabledRule]}"`);
  if (setup.required) props.push('required');
  if (setup.error) props.push(`error="${setup.error}"`);
  return [
    '<script setup lang="ts">',
    "import { ref } from 'vue';",
    '',
    "import Datepicker from '@/components/ui/vue/datepicker.vue';",
    '',
    'const date = ref<Date | null>(null);',
    '</script>',
    '',
    '<template>',
    '  <Datepicker',
    ...props.map((prop) => `    ${prop}`),
    '  />',
    '</template>',
  ].join('\n');
}

function getSvelteCode(setup: DatepickerSetup): string {
  const hasRule = setup.disabledRule !== 'none';
  const lines = ['<script lang="ts">'];
  if (hasRule)
    lines.push("  import { listDisabledDates } from '@/components/ui/datepicker-dates';", '');
  lines.push("  let date = $state('');");
  if (setup.disabledRule !== 'none') {
    lines.push(
      '',
      '  function handleMonthChange(event: CustomEvent<{ start: string; end: string }>) {',
      '    const picker = event.currentTarget as HTMLElement;',
      `    const days = listDisabledDates(event.detail, ${DISABLED_TESTS[setup.disabledRule]});`,
      "    picker.setAttribute('disabled-dates', days);",
      '  }',
    );
  }
  lines.push(
    '</script>',
    '',
    `<artui-datepicker value={date}${getHostAttributes(setup)}${hasRule ? ' onartui-month-change={handleMonthChange}' : ''}>`,
    '  <label for="appointment">Appointment date</label>',
    `  ${getErrorLine(setup)}`,
    '  <input',
    ...getInputAttributes(setup).map((attribute) => `    ${attribute}`),
    '    onchange={(event) => (date = event.currentTarget.value)}',
    '  >',
    '</artui-datepicker>',
  );
  return lines.join('\n');
}

function getAngularCode(setup: DatepickerSetup): string {
  const hasRule = setup.disabledRule !== 'none';
  const host = `<artui-datepicker [attr.value]="date()"${getHostAttributes(setup)}${hasRule ? ' (artui-month-change)="handleMonthChange($event)"' : ''}>`;
  const markup = [
    host,
    '  <label for="appointment">Appointment date</label>',
    `  ${getErrorLine(setup)}`,
    '  <input',
    ...getInputAttributes(setup).map((attribute) => `    ${attribute}`),
    '    (change)="handleChange($event)"',
    '  >',
    '</artui-datepicker>',
  ];
  const lines = ["import { Component, CUSTOM_ELEMENTS_SCHEMA, signal } from '@angular/core';", ''];
  if (hasRule)
    lines.push("import { listDisabledDates } from '@/components/ui/datepicker-dates';", '');
  lines.push(
    '@Component({',
    "  selector: 'app-appointment-date',",
    '  schemas: [CUSTOM_ELEMENTS_SCHEMA],',
    '  template: `',
    ...markup.map((line) => `    ${line}`),
    '  `,',
    '})',
    'export class AppointmentDate {',
    "  protected readonly date = signal('');",
    '',
    '  protected handleChange(event: Event): void {',
    '    this.date.set((event.target as HTMLInputElement).value);',
    '  }',
  );
  if (setup.disabledRule !== 'none') {
    lines.push(
      '',
      '  protected handleMonthChange(event: Event): void {',
      '    const { detail, currentTarget } = event as CustomEvent<{ start: string; end: string }>;',
      `    const days = listDisabledDates(detail, ${DISABLED_TESTS[setup.disabledRule]});`,
      "    (currentTarget as HTMLElement).setAttribute('disabled-dates', days);",
      '  }',
    );
  }
  lines.push('}');
  return lines.join('\n');
}

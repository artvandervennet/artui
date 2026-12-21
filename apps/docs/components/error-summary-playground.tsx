'use client';

import type { ErrorSummaryHeadingLevel } from '@artui/registry';
import { ErrorSummary, Field } from '@artui/registry';

import {
  Playground,
  type PlaygroundCode,
  PlaygroundSelect,
  PlaygroundTextField,
} from '@/components/playground';
import { usePlaygroundState } from '@/components/preview/use-playground-state';

const LEVELS = ['1', '2', '3', '4', '5', '6'] as const;
const SUBMIT_CLASS =
  'min-h-11 px-4 rounded-md border border-[var(--artui-border)] bg-[var(--artui-bg)] text-[var(--artui-fg)] cursor-pointer hover:bg-[var(--artui-hover-bg)]';

interface Settings {
  heading: string;
  level: (typeof LEVELS)[number];
}

export function ErrorSummaryPlayground() {
  const [heading, setHeading] = usePlaygroundState('error-summary:heading', 'There is a problem');
  const [level, setLevel] = usePlaygroundState<Settings['level']>('error-summary:level', '2');

  const settings: Settings = { heading, level };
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
      name="ErrorSummaryPlayground"
      previewClass="bg-fd-card p-8 min-h-[200px] flex items-center justify-center"
      preview={
        <form
          noValidate
          className="grid w-full max-w-xs gap-4 justify-items-start"
          onSubmit={(event) => event.preventDefault()}
        >
          <ErrorSummary
            className="justify-self-stretch"
            heading={heading}
            headingLevel={Number(level) as ErrorSummaryHeadingLevel}
          />
          <Field
            className="justify-self-stretch"
            label="Full name"
            validate
            messages={{ valueMissing: 'Enter your full name' }}
          >
            <input name="name" autoComplete="name" required />
          </Field>
          <button type="submit" className={SUBMIT_CLASS}>
            Continue
          </button>
        </form>
      }
      code={code}
      controls={
        <>
          <PlaygroundTextField
            label="heading"
            value={heading}
            onChange={setHeading}
            placeholder="Say what happened…"
            hint={
              heading.trim() === '' ? (
                <p className="text-xs text-amber-600 dark:text-amber-400">
                  &#9888; No heading: the error overlay appears in development
                </p>
              ) : (
                <p className="text-xs text-fd-muted-foreground">
                  Press Continue with the field empty to see the summary.
                </p>
              )
            }
          />
          <PlaygroundSelect
            label="headingLevel"
            options={LEVELS}
            value={level}
            onChange={setLevel}
          />
        </>
      }
    />
  );
}

function getReactCode({ heading, level }: Settings): string {
  const levelProp = level === '2' ? '' : ` headingLevel={${level}}`;
  return [
    '<form noValidate onSubmit={handleSubmit}>',
    `  <ErrorSummary heading="${heading}"${levelProp} />`,
    '  <Field label="Full name" validate messages={{ valueMissing: \'Enter your full name\' }}>',
    '    <input name="name" autoComplete="name" required />',
    '  </Field>',
    '  <button type="submit">Continue</button>',
    '</form>',
  ].join('\n');
}

function getVueCode({ heading, level }: Settings): string {
  const levelProp = level === '2' ? '' : ` :heading-level="${level}"`;
  return [
    '<script setup lang="ts">',
    "import ErrorSummary from '@/components/ui/vue/error-summary.vue';",
    "import Field from '@/components/ui/vue/field.vue';",
    '</script>',
    '',
    '<template>',
    '  <form novalidate @submit.prevent="save">',
    `    <ErrorSummary heading="${heading}"${levelProp} />`,
    '    <Field label="Full name" validate :messages="{ valueMissing: \'Enter your full name\' }">',
    '      <input name="name" autocomplete="name" required>',
    '    </Field>',
    '    <button type="submit">Continue</button>',
    '  </form>',
    '</template>',
  ].join('\n');
}

/** The element markup, the same in plain HTML and in Svelte and Angular templates. */
function getMarkup({ heading, level }: Settings): string {
  return [
    '<form novalidate>',
    '  <artui-error-summary>',
    `    <h${level}>${heading}</h${level}>`,
    '    <ul></ul>',
    '  </artui-error-summary>',
    '  <artui-field validation value-missing-message="Enter your full name">',
    '    <label for="name">Full name</label>',
    '    <input id="name" name="name" autocomplete="name" required>',
    '  </artui-field>',
    '  <button type="submit">Continue</button>',
    '</form>',
  ].join('\n');
}

function getAngularCode(markup: string): string {
  return [
    "import { Component, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';",
    '',
    '@Component({',
    "  selector: 'app-details-form',",
    '  schemas: [CUSTOM_ELEMENTS_SCHEMA],',
    '  template: `',
    indent(markup, 2),
    '  `,',
    '})',
    'export class DetailsForm {}',
  ].join('\n');
}

function indent(code: string, depth: number): string {
  const prefix = '  '.repeat(depth);
  return code
    .split('\n')
    .map((line) => prefix + line)
    .join('\n');
}

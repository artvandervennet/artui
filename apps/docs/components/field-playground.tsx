'use client';

import { Field } from '@artui/registry';

import {
  Playground,
  type PlaygroundCode,
  PlaygroundSelect,
  PlaygroundTextField,
  PlaygroundToggle,
} from '@/components/playground';
import { usePlaygroundState } from '@/components/preview/use-playground-state';

const MARKERS = ['required', 'optional', 'none'] as const;
type Marker = (typeof MARKERS)[number];

const VALUE_MISSING = 'Enter your email address.';
const TYPE_MISMATCH = 'Enter an email address like name@example.com.';

interface Settings {
  label: string;
  hint: string;
  error: string;
  validate: boolean;
  required: boolean;
  marker: Marker;
  counter: boolean;
}

export function FieldPlayground() {
  const [label, setLabel] = usePlaygroundState('field:label', 'Email');
  const [hint, setHint] = usePlaygroundState('field:hint', 'We only use it to send the receipt.');
  const [error, setError] = usePlaygroundState('field:error', '');
  const [validate, setValidate] = usePlaygroundState('field:validate', true);
  const [required, setRequired] = usePlaygroundState('field:required', true);
  const [marker, setMarker] = usePlaygroundState<Marker>('field:marker', 'required');
  const [counter, setCounter] = usePlaygroundState('field:counter', false);

  const settings: Settings = {
    label: escapeHtml(label),
    hint: escapeHtml(hint),
    error: escapeHtml(error),
    validate,
    required,
    marker,
    counter,
  };
  const isUnlabelled = label.trim() === '';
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
      name="FieldPlayground"
      previewClass="bg-fd-card p-8 min-h-[220px] flex items-center justify-center"
      preview={
        <form
          onSubmit={(event) => event.preventDefault()}
          className="grid w-full max-w-xs gap-4 justify-items-start"
        >
          <Field
            className="justify-self-stretch"
            label={label}
            hint={hint || undefined}
            error={error || undefined}
            validate={validate}
            marker={marker}
            counter={counter}
            messages={{ valueMissing: VALUE_MISSING, typeMismatch: TYPE_MISMATCH }}
          >
            <input
              type="email"
              name="email"
              autoComplete="email"
              required={required}
              maxLength={counter ? 80 : undefined}
            />
          </Field>
          <button type="submit">Send</button>
        </form>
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
              isUnlabelled ? (
                <p className="text-xs text-amber-600 dark:text-amber-400">
                  &#9888; No label: the error overlay appears in development
                </p>
              ) : undefined
            }
          />
          <PlaygroundTextField label="hint" value={hint} onChange={setHint} />
          <PlaygroundTextField
            label="error"
            value={error}
            onChange={setError}
            placeholder="An error from the server…"
          />
          <PlaygroundToggle
            label="validate"
            options={['false', 'true'] as const}
            value={validate ? 'true' : 'false'}
            onChange={(value) => setValidate(value === 'true')}
          />
          <PlaygroundToggle
            label="required"
            options={['false', 'true'] as const}
            value={required ? 'true' : 'false'}
            onChange={(value) => setRequired(value === 'true')}
          />
          <PlaygroundSelect label="marker" options={MARKERS} value={marker} onChange={setMarker} />
          <PlaygroundToggle
            label="counter"
            options={['false', 'true'] as const}
            value={counter ? 'true' : 'false'}
            onChange={(value) => setCounter(value === 'true')}
          />
        </>
      }
    />
  );
}

function getInputAttributes(settings: Settings, isJsx: boolean): string {
  const autocomplete = isJsx ? 'autoComplete' : 'autocomplete';
  const maxLength = isJsx ? 'maxLength={80}' : 'maxlength="80"';
  return [
    'type="email" name="email"',
    `${autocomplete}="email"`,
    settings.required ? 'required' : '',
    settings.counter ? maxLength : '',
  ]
    .filter(Boolean)
    .join(' ');
}

function getLayerProps(settings: Settings, isJsx: boolean): string[] {
  const props = [`label="${settings.label}"`];
  if (settings.hint) props.push(`hint="${settings.hint}"`);
  if (settings.error) props.push(`error="${settings.error}"`);
  if (settings.validate) {
    const messages = `{ valueMissing: '${VALUE_MISSING}', typeMismatch: '${TYPE_MISMATCH}' }`;
    props.push('validate', isJsx ? `messages={${messages}}` : `:messages="${messages}"`);
  }
  if (settings.marker !== 'required') props.push(`marker="${settings.marker}"`);
  if (settings.counter) props.push('counter');
  return props;
}

function getReactCode(settings: Settings): string {
  return [
    '<Field',
    ...getLayerProps(settings, true).map((prop) => `  ${prop}`),
    '>',
    `  <input ${getInputAttributes(settings, true)} />`,
    '</Field>',
  ].join('\n');
}

function getVueCode(settings: Settings): string {
  return [
    '<script setup lang="ts">',
    "import Field from '@/components/ui/vue/field.vue';",
    '</script>',
    '',
    '<template>',
    '  <Field',
    ...getLayerProps(settings, false).map((prop) => `    ${prop}`),
    '  >',
    `    <input ${getInputAttributes(settings, false)}>`,
    '  </Field>',
    '</template>',
  ].join('\n');
}

/** The element markup, the same in plain HTML and in Svelte and Angular templates. */
function getMarkup(settings: Settings): string {
  const host = [
    'artui-field',
    settings.validate
      ? `validation value-missing-message="${VALUE_MISSING}" type-mismatch-message="${TYPE_MISMATCH}"`
      : '',
    settings.error ? `error="${settings.error}"` : '',
    settings.marker !== 'required' ? `marker="${settings.marker}"` : '',
    settings.counter ? 'counter' : '',
  ]
    .filter(Boolean)
    .join(' ');
  return [
    `<${host}>`,
    `  <label for="email">${settings.label}</label>`,
    settings.hint ? `  <p data-artui-hint>${settings.hint}</p>` : '',
    '  <p data-artui-error-message></p>',
    `  <input id="email" ${getInputAttributes(settings, false)}>`,
    '</artui-field>',
  ]
    .filter(Boolean)
    .join('\n');
}

function getAngularCode(markup: string): string {
  return [
    "import { Component, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';",
    '',
    '@Component({',
    "  selector: 'app-email-field',",
    '  schemas: [CUSTOM_ELEMENTS_SCHEMA],',
    '  template: `',
    markup
      .split('\n')
      .map((line) => `    ${line}`)
      .join('\n'),
    '  `,',
    '})',
    'export class EmailField {}',
  ].join('\n');
}

function escapeHtml(text: string): string {
  return text.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
}

'use client';

import { Password } from '@artui/registry';

import {
  Playground,
  type PlaygroundCode,
  PlaygroundSelect,
  PlaygroundTextField,
  PlaygroundToggle,
} from '@/components/playground';
import { usePlaygroundState } from '@/components/preview/use-playground-state';

const AUTOCOMPLETES = ['current-password', 'new-password', 'one-time-code'] as const;
type Autocomplete = (typeof AUTOCOMPLETES)[number];

const DEFAULT_TOGGLE_LABEL = 'Show password';

interface Settings {
  label: string;
  autocomplete: Autocomplete;
  toggleLabel: string;
  disabled: boolean;
}

export function PasswordPlayground() {
  const [label, setLabel] = usePlaygroundState('password:label', 'Password');
  const [autocomplete, setAutocomplete] = usePlaygroundState<Autocomplete>(
    'password:autocomplete',
    'current-password',
  );
  const [toggleLabel, setToggleLabel] = usePlaygroundState(
    'password:toggleLabel',
    DEFAULT_TOGGLE_LABEL,
  );
  const [disabled, setDisabled] = usePlaygroundState('password:disabled', false);

  const settings: Settings = {
    label: escapeHtml(label),
    autocomplete,
    toggleLabel: escapeHtml(toggleLabel),
    disabled,
  };
  const isUnnamed = label.trim() === '';
  const markup = getMarkup(settings);
  const code: PlaygroundCode = {
    html: markup,
    react: getLayerCode(settings, 'autoComplete'),
    vue: getVueCode(getLayerCode(settings, 'autocomplete')),
    svelte: markup,
    angular: getAngularCode(markup),
  };

  return (
    <Playground
      name="PasswordPlayground"
      previewClass="bg-fd-card p-8 min-h-[200px] flex items-center justify-center"
      preview={
        <Password
          label={label}
          autoComplete={autocomplete}
          toggleLabel={toggleLabel}
          disabled={disabled}
        />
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
          <PlaygroundSelect
            label="autoComplete"
            options={AUTOCOMPLETES}
            value={autocomplete}
            onChange={setAutocomplete}
          />
          <PlaygroundTextField label="toggleLabel" value={toggleLabel} onChange={setToggleLabel} />
          <PlaygroundToggle
            label="disabled"
            options={['false', 'true'] as const}
            value={disabled ? 'true' : 'false'}
            onChange={(value) => setDisabled(value === 'true')}
          />
        </>
      }
    />
  );
}

/** `<Password>` for the React and Vue layers; they differ only in how autocomplete is spelled. */
function getLayerCode(settings: Settings, autocompleteProp: string): string {
  const lines = [
    '<Password',
    `  label="${settings.label}"`,
    `  ${autocompleteProp}="${settings.autocomplete}"`,
  ];
  if (settings.toggleLabel !== DEFAULT_TOGGLE_LABEL)
    lines.push(`  toggleLabel="${settings.toggleLabel}"`);
  if (settings.disabled) lines.push('  disabled');
  lines.push('/>');
  return lines.join('\n');
}

/** The element markup, the same in plain HTML and in Svelte and Angular templates. */
function getMarkup(settings: Settings): string {
  const host =
    settings.toggleLabel === DEFAULT_TOGGLE_LABEL
      ? '<artui-password>'
      : `<artui-password toggle-label="${settings.toggleLabel}">`;
  return [
    host,
    `  <label for="password">${settings.label}</label>`,
    `  <input id="password" name="password" type="password" autocomplete="${settings.autocomplete}"${settings.disabled ? ' disabled' : ''}>`,
    '</artui-password>',
  ].join('\n');
}

function getVueCode(template: string): string {
  return [
    '<script setup lang="ts">',
    "import Password from '@/components/ui/vue/password.vue';",
    '</script>',
    '',
    '<template>',
    indent(template, 1),
    '</template>',
  ].join('\n');
}

function getAngularCode(markup: string): string {
  return [
    "import { Component, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';",
    '',
    '@Component({',
    "  selector: 'app-password-field',",
    '  schemas: [CUSTOM_ELEMENTS_SCHEMA],',
    '  template: `',
    indent(markup, 2),
    '  `,',
    '})',
    'export class PasswordField {}',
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

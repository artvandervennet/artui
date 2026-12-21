'use client';

import { Switch } from '@artui/registry';

import {
  Playground,
  type PlaygroundCode,
  PlaygroundTextField,
  PlaygroundToggle,
} from '@/components/playground';
import { usePlaygroundState } from '@/components/preview/use-playground-state';

const BOOLEAN_OPTIONS = ['false', 'true'] as const;
const STATE_WORDS = ['on', 'off', 'enabled', 'disabled'];

interface Settings {
  label: string;
  stateText: boolean;
  pending: boolean;
  disabled: boolean;
}

export function SwitchPlayground() {
  const [label, setLabel] = usePlaygroundState('switch:label', 'Email notifications');
  const [isOn, setIsOn] = usePlaygroundState('switch:isOn', false);
  const [stateText, setStateText] = usePlaygroundState('switch:stateText', false);
  const [pending, setPending] = usePlaygroundState('switch:pending', false);
  const [disabled, setDisabled] = usePlaygroundState('switch:disabled', false);

  const settings: Settings = { label, stateText, pending, disabled };
  const isUnnamed = label.trim() === '';
  const isStateName = STATE_WORDS.includes(label.trim().toLowerCase());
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
      name="SwitchPlayground"
      previewClass="bg-fd-card p-8 min-h-[200px] flex items-center justify-center"
      preview={
        <Switch
          label={label}
          checked={isOn}
          onCheckedChange={setIsOn}
          stateText={stateText}
          pending={pending}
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
            placeholder="Name what it switches…"
            hint={
              isUnnamed || isStateName ? (
                <p className="text-xs text-amber-600 dark:text-amber-400">
                  &#9888; {isUnnamed ? 'No name' : 'A state as the name'}: the error overlay appears
                  in development
                </p>
              ) : undefined
            }
          />
          <PlaygroundToggle
            label="stateText"
            options={BOOLEAN_OPTIONS}
            value={stateText ? 'true' : 'false'}
            onChange={(value) => setStateText(value === 'true')}
          />
          <PlaygroundToggle
            label="pending"
            options={BOOLEAN_OPTIONS}
            value={pending ? 'true' : 'false'}
            onChange={(value) => setPending(value === 'true')}
          />
          <PlaygroundToggle
            label="disabled"
            options={BOOLEAN_OPTIONS}
            value={disabled ? 'true' : 'false'}
            onChange={(value) => setDisabled(value === 'true')}
          />
        </>
      }
    />
  );
}

function getReactCode(settings: Settings): string {
  const lines = [
    '<Switch',
    `  label="${settings.label}"`,
    '  checked={isOn}',
    '  onCheckedChange={setIsOn}',
  ];
  if (settings.stateText) lines.push('  stateText');
  if (settings.pending) lines.push('  pending={isSaving}');
  if (settings.disabled) lines.push('  disabled');
  lines.push('/>');
  return lines.join('\n');
}

function getVueCode(settings: Settings): string {
  const lines = ['<Switch', '  v-model="isOn"', `  label="${settings.label}"`];
  if (settings.stateText) lines.push('  state-text');
  if (settings.pending) lines.push('  :pending="isSaving"');
  if (settings.disabled) lines.push('  disabled');
  lines.push('/>');
  return [
    '<script setup lang="ts">',
    "import { ref } from 'vue';",
    '',
    "import Switch from '@/components/ui/vue/switch.vue';",
    '',
    'const isOn = ref(false);',
    ...(settings.pending ? ['const isSaving = ref(false);'] : []),
    '</script>',
    '',
    '<template>',
    indent(lines.join('\n'), 1),
    '</template>',
  ].join('\n');
}

/** The element markup, the same in plain HTML and in Svelte and Angular templates. */
function getMarkup(settings: Settings): string {
  const inputAttributes = [
    'id="notifications"',
    'name="notifications"',
    'type="checkbox"',
    'role="switch"',
    ...(settings.pending ? ['aria-busy="true"'] : []),
    ...(settings.disabled ? ['disabled'] : []),
  ];
  return [
    `<label for="notifications">${settings.label}</label>`,
    settings.stateText ? '<artui-switch state-text>' : '<artui-switch>',
    `  <input ${inputAttributes.join(' ')}>`,
    '</artui-switch>',
  ].join('\n');
}

function getAngularCode(markup: string): string {
  return [
    "import { Component, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';",
    '',
    '@Component({',
    "  selector: 'app-notifications-switch',",
    '  schemas: [CUSTOM_ELEMENTS_SCHEMA],',
    '  template: `',
    indent(markup, 2),
    '  `,',
    '})',
    'export class NotificationsSwitch {}',
  ].join('\n');
}

function indent(code: string, depth: number): string {
  const prefix = '  '.repeat(depth);
  return code
    .split('\n')
    .map((line) => prefix + line)
    .join('\n');
}

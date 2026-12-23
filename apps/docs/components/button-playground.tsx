'use client';

import { Button } from '@artui/registry';
import { Trash2 } from 'lucide-react';

import {
  Playground,
  type PlaygroundCode,
  PlaygroundTextField,
  PlaygroundToggle,
} from '@/components/playground';
import { usePlaygroundState } from '@/components/preview/use-playground-state';

const BOOLEAN_OPTIONS = ['false', 'true'] as const;
const CONTENT_OPTIONS = ['text', 'icon only'] as const;
const DISABLED_OPTIONS = ['false', 'true', 'focusable'] as const;
const TYPE_OPTIONS = ['button', 'submit'] as const;
const PLACEHOLDER_NAMES = ['button', 'click', 'click here', 'here', 'icon', 'image', 'logo'];
// The trash icon as each framework writes it with Lucide.
const ICONS = {
  html: '<i data-lucide="trash-2"></i>',
  component: '<Trash2 />',
  angular: '<svg lucideTrash2></svg>',
};

type Content = (typeof CONTENT_OPTIONS)[number];
type Disabled = (typeof DISABLED_OPTIONS)[number];
type Type = (typeof TYPE_OPTIONS)[number];

interface Settings {
  name: string;
  content: Content;
  isToggle: boolean;
  type: Type;
  pending: boolean;
  pendingLabel: string;
  disabled: Disabled;
}

export function ButtonPlayground() {
  const [name, setName] = usePlaygroundState('button:name', 'Save changes');
  const [content, setContent] = usePlaygroundState<Content>('button:content', 'text');
  const [isToggle, setIsToggle] = usePlaygroundState('button:isToggle', false);
  const [isPressed, setIsPressed] = usePlaygroundState('button:isPressed', false);
  const [type, setType] = usePlaygroundState<Type>('button:type', 'button');
  const [pending, setPending] = usePlaygroundState('button:pending', false);
  const [pendingLabel, setPendingLabel] = usePlaygroundState('button:pendingLabel', '');
  const [disabled, setDisabled] = usePlaygroundState<Disabled>('button:disabled', 'false');

  // A toggle button never submits and keeps its state while pending, so
  // type and pendingLabel do not apply to it.
  const settings: Settings = {
    name: escapeHtml(name),
    content,
    isToggle,
    type: isToggle ? 'button' : type,
    pending,
    pendingLabel: isToggle ? '' : escapeHtml(pendingLabel.trim()),
    disabled,
  };
  const trimmed = name.trim();
  const isNameless = trimmed === '' || PLACEHOLDER_NAMES.includes(trimmed.toLowerCase());
  const isIcon = content === 'icon only';
  const code: PlaygroundCode = {
    html: [
      getMarkup(settings, ICONS.html),
      ...(isIcon
        ? [
            '<script type="module">',
            "  import { createIcons, Trash2 } from 'lucide';",
            '  createIcons({ icons: { Trash2 } });',
            '</script>',
          ]
        : []),
    ].join('\n'),
    react: getReactCode(settings),
    vue: getVueCode(settings),
    svelte: [
      ...(isIcon
        ? ['<script>', "  import Trash2 from '@lucide/svelte/icons/trash-2';", '</script>', '']
        : []),
      getMarkup(settings, ICONS.component),
    ].join('\n'),
    angular: getAngularCode(getMarkup(settings, ICONS.angular), isIcon),
  };
  const shared = {
    pending,
    disabled: disabled !== 'false',
    focusableWhenDisabled: disabled === 'focusable',
  };
  const plain = { type, pendingLabel: pendingLabel.trim() || undefined };
  const toggle = { pressed: isPressed, onPressedChange: setIsPressed };

  return (
    <Playground
      name="ButtonPlayground"
      previewClass="bg-fd-card p-8 min-h-[200px] flex items-center justify-center"
      preview={getPreview()}
      code={code}
      controls={
        <>
          <PlaygroundTextField
            label={content === 'icon only' ? 'aria-label' : 'text'}
            value={name}
            onChange={setName}
            placeholder="Say what it does…"
            hint={
              isNameless ? (
                <p className="text-xs text-amber-600 dark:text-amber-400">
                  &#9888; {trimmed === '' ? 'No name' : 'A name that says nothing'}: the error
                  overlay appears in development
                </p>
              ) : undefined
            }
          />
          <PlaygroundToggle
            label="content"
            options={CONTENT_OPTIONS}
            value={content}
            onChange={setContent}
          />
          <PlaygroundToggle
            label="toggle button"
            options={BOOLEAN_OPTIONS}
            value={isToggle ? 'true' : 'false'}
            onChange={(value) => setIsToggle(value === 'true')}
          />
          {isToggle ? null : (
            <PlaygroundToggle label="type" options={TYPE_OPTIONS} value={type} onChange={setType} />
          )}
          <PlaygroundToggle
            label="pending"
            options={BOOLEAN_OPTIONS}
            value={pending ? 'true' : 'false'}
            onChange={(value) => setPending(value === 'true')}
          />
          {isToggle ? null : (
            <PlaygroundTextField
              label="pendingLabel"
              value={pendingLabel}
              onChange={setPendingLabel}
              placeholder="Said once when pending begins…"
            />
          )}
          <PlaygroundToggle
            label="disabled"
            options={DISABLED_OPTIONS}
            value={disabled}
            onChange={setDisabled}
          />
        </>
      }
    />
  );

  function getPreview() {
    if (content === 'icon only') {
      return isToggle ? (
        <Button {...shared} {...toggle} aria-label={name} icon={<Trash2 />} />
      ) : (
        <Button {...shared} {...plain} aria-label={name} icon={<Trash2 />} />
      );
    }
    return isToggle ? (
      <Button {...shared} {...toggle}>
        {name}
      </Button>
    ) : (
      <Button {...shared} {...plain}>
        {name}
      </Button>
    );
  }
}

function getReactCode(settings: Settings): string {
  const isIcon = settings.content === 'icon only';
  const attributes = [
    ...(settings.type === 'submit' ? ['type="submit"'] : []),
    ...(isIcon ? [`aria-label="${settings.name}"`, `icon={${ICONS.component}}`] : []),
    ...(settings.isToggle ? ['defaultPressed={false}'] : []),
    ...(settings.pending ? ['pending'] : []),
    ...(settings.pendingLabel ? [`pendingLabel="${settings.pendingLabel}"`] : []),
    ...(settings.disabled !== 'false' ? ['disabled'] : []),
    ...(settings.disabled === 'focusable' ? ['focusableWhenDisabled'] : []),
  ];
  const open = ['<Button', ...attributes].join(' ');
  if (!isIcon) return `${open}>${settings.name}</Button>`;
  return [
    "import { Trash2 } from 'lucide-react';",
    '',
    "import { Button } from '@/components/ui/react/button';",
    '',
    'export function SaveButton() {',
    `  return ${open} />;`,
    '}',
  ].join('\n');
}

function getVueCode(settings: Settings): string {
  const isIcon = settings.content === 'icon only';
  const attributes = [
    ...(settings.isToggle ? [':pressed="false"'] : []),
    isIcon ? `aria-label="${settings.name}"` : `label="${settings.name}"`,
    ...(settings.type === 'submit' ? ['type="submit"'] : []),
    ...(settings.pending ? ['pending'] : []),
    ...(settings.pendingLabel ? [`pending-label="${settings.pendingLabel}"`] : []),
    ...(settings.disabled !== 'false' ? ['disabled'] : []),
    ...(settings.disabled === 'focusable' ? ['focusable-when-disabled'] : []),
  ];
  const open = ['<Button', ...attributes].join(' ');
  const element = isIcon
    ? `${open}>\n    <template #icon>${ICONS.component}</template>\n  </Button>`
    : `${open} />`;
  return [
    '<script setup lang="ts">',
    ...(isIcon ? ["import { Trash2 } from '@lucide/vue';", ''] : []),
    "import Button from '@/components/ui/vue/button.vue';",
    '</script>',
    '',
    '<template>',
    `  ${element}`,
    '</template>',
  ].join('\n');
}

/** The element markup, the same in plain HTML and in Svelte and Angular templates but for the icon. */
function getMarkup(settings: Settings, icon: string): string {
  const isIcon = settings.content === 'icon only';
  const attributes = [
    `type="${settings.type}"`,
    ...(settings.isToggle ? ['aria-pressed="false"'] : []),
    ...(isIcon ? [`aria-label="${settings.name}"`] : []),
    ...(settings.disabled === 'true' ? ['disabled'] : []),
    ...(settings.disabled === 'focusable' ? ['aria-disabled="true"'] : []),
  ];
  const open = ['<button', ...attributes].join(' ');
  const host = [
    'artui-button',
    ...(settings.pending ? ['pending'] : []),
    ...(settings.pendingLabel ? [`pending-label="${settings.pendingLabel}"`] : []),
  ].join(' ');
  return [
    `<${host}>`,
    `  ${open}>${isIcon ? icon : settings.name}</button>`,
    '</artui-button>',
  ].join('\n');
}

function getAngularCode(markup: string, isIcon: boolean): string {
  return [
    "import { Component, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';",
    ...(isIcon ? ["import { LucideTrash2 } from '@lucide/angular';"] : []),
    '',
    '@Component({',
    "  selector: 'app-save-button',",
    ...(isIcon ? ['  imports: [LucideTrash2],'] : []),
    '  schemas: [CUSTOM_ELEMENTS_SCHEMA],',
    '  template: `',
    indent(markup, 2),
    '  `,',
    '})',
    'export class SaveButton {}',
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

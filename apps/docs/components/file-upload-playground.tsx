'use client';

import { Field, FileUpload } from '@artui/registry';

import {
  Playground,
  type PlaygroundCode,
  PlaygroundTextField,
  PlaygroundToggle,
} from '@/components/playground';
import { usePlaygroundState } from '@/components/preview/use-playground-state';

const BOOLEAN_OPTIONS = ['false', 'true'] as const;
const ACCEPTS = ['any', '.pdf', 'image/*'] as const;
const MAX_SIZES = ['none', '1 MB', '5 MB'] as const;
const MAX_FILES = ['none', '3'] as const;

const SIZE_BYTES: Record<(typeof MAX_SIZES)[number], number | undefined> = {
  none: undefined,
  '1 MB': 1_000_000,
  '5 MB': 5_000_000,
};

interface Settings {
  label: string;
  accept: (typeof ACCEPTS)[number];
  maxSize: (typeof MAX_SIZES)[number];
  multiple: boolean;
  maxFiles: (typeof MAX_FILES)[number];
  dropArea: boolean;
  required: boolean;
  disabled: boolean;
}

export function FileUploadPlayground() {
  const [settings, setSettings] = usePlaygroundState<Settings>('file-upload:settings', {
    label: 'Documents',
    accept: '.pdf',
    maxSize: '5 MB',
    multiple: true,
    maxFiles: 'none',
    dropArea: true,
    required: false,
    disabled: false,
  });
  const update = (next: Partial<Settings>) => setSettings((current) => ({ ...current, ...next }));

  const isUnnamed = settings.label.trim() === '';
  const hint = getHint(settings);
  const written = { ...settings, label: escapeHtml(settings.label) };
  const markup = getMarkup(written);
  const code: PlaygroundCode = {
    html: markup,
    react: getReactCode(written),
    vue: getVueCode(written),
    svelte: markup,
    angular: getAngularCode(markup),
  };
  const countProps = settings.multiple
    ? ({
        multiple: true,
        maxFiles: settings.maxFiles === 'none' ? undefined : Number(settings.maxFiles),
      } as const)
    : ({ multiple: false } as const);

  return (
    <Playground
      name="FileUploadPlayground"
      previewClass="bg-fd-card p-8 min-h-[240px] flex items-center justify-center"
      preview={
        <div className="w-full max-w-md">
          {/* A new field for each setting, so its files are checked again. */}
          <Field key={JSON.stringify(settings)} label={settings.label} hint={hint}>
            {(control) => (
              <FileUpload
                {...control}
                name="docs"
                accept={settings.accept === 'any' ? undefined : settings.accept}
                maxSize={SIZE_BYTES[settings.maxSize]}
                dropArea={settings.dropArea}
                required={settings.required}
                disabled={settings.disabled}
                {...countProps}
              />
            )}
          </Field>
        </div>
      }
      code={code}
      controls={
        <>
          <PlaygroundTextField
            label="label"
            value={settings.label}
            onChange={(label) => update({ label })}
            placeholder="Name the field…"
            hint={
              isUnnamed ? (
                <p className="text-xs text-amber-600 dark:text-amber-400">
                  &#9888; No name: the error overlay appears in development
                </p>
              ) : undefined
            }
          />
          <PlaygroundToggle
            label="accept"
            options={ACCEPTS}
            value={settings.accept}
            onChange={(accept) => update({ accept })}
          />
          <PlaygroundToggle
            label="maxSize"
            options={MAX_SIZES}
            value={settings.maxSize}
            onChange={(maxSize) => update({ maxSize })}
          />
          <PlaygroundToggle
            label="multiple"
            options={BOOLEAN_OPTIONS}
            value={settings.multiple ? 'true' : 'false'}
            onChange={(value) => update({ multiple: value === 'true', maxFiles: 'none' })}
          />
          {settings.multiple ? (
            <PlaygroundToggle
              label="maxFiles"
              options={MAX_FILES}
              value={settings.maxFiles}
              onChange={(maxFiles) => update({ maxFiles })}
            />
          ) : null}
          <PlaygroundToggle
            label="dropArea"
            options={BOOLEAN_OPTIONS}
            value={settings.dropArea ? 'true' : 'false'}
            onChange={(value) => update({ dropArea: value === 'true' })}
          />
          <PlaygroundToggle
            label="required"
            options={BOOLEAN_OPTIONS}
            value={settings.required ? 'true' : 'false'}
            onChange={(value) => update({ required: value === 'true' })}
          />
          <PlaygroundToggle
            label="disabled"
            options={BOOLEAN_OPTIONS}
            value={settings.disabled ? 'true' : 'false'}
            onChange={(value) => update({ disabled: value === 'true' })}
          />
        </>
      }
    />
  );
}

/** The hint says the limits, so nobody learns them only from an error. */
function getHint(settings: Settings): string | undefined {
  const parts = [
    settings.accept === '.pdf' ? 'PDF' : settings.accept === 'image/*' ? 'Images' : null,
    settings.maxSize === 'none'
      ? null
      : `up to ${settings.maxSize}${settings.multiple ? ' each' : ''}`,
    settings.multiple && settings.maxFiles !== 'none' ? `${settings.maxFiles} files at most` : null,
  ].filter((part) => part !== null);
  if (parts.length === 0) return undefined;
  const text = parts.join(', ');
  return `${text.charAt(0).toUpperCase()}${text.slice(1)}.`;
}

function getReactCode(settings: Settings): string {
  const hint = getHint(settings);
  const lines = ['<FileUpload', '  {...control}', '  name="docs"'];
  if (settings.accept !== 'any') lines.push(`  accept="${settings.accept}"`);
  if (settings.maxSize !== 'none') lines.push(`  maxSize={${SIZE_BYTES[settings.maxSize]}}`);
  if (settings.multiple) lines.push('  multiple');
  if (settings.multiple && settings.maxFiles !== 'none')
    lines.push(`  maxFiles={${settings.maxFiles}}`);
  if (settings.dropArea) lines.push('  dropArea');
  if (settings.required) lines.push('  required');
  if (settings.disabled) lines.push('  disabled');
  lines.push('/>');
  return [
    `<Field label="${settings.label}"${hint ? ` hint="${hint}"` : ''}>`,
    '  {(control) => (',
    indent(lines.join('\n'), 2),
    '  )}',
    '</Field>',
  ].join('\n');
}

function getVueCode(settings: Settings): string {
  const hint = getHint(settings);
  const lines = ['<FileUpload', '  v-bind="control"', '  name="docs"'];
  if (settings.accept !== 'any') lines.push(`  accept="${settings.accept}"`);
  if (settings.maxSize !== 'none') lines.push(`  :max-size="${SIZE_BYTES[settings.maxSize]}"`);
  if (settings.multiple) lines.push('  multiple');
  if (settings.multiple && settings.maxFiles !== 'none')
    lines.push(`  :max-files="${settings.maxFiles}"`);
  if (settings.dropArea) lines.push('  drop-area');
  if (settings.required) lines.push('  required');
  if (settings.disabled) lines.push('  disabled');
  lines.push('/>');
  return [
    '<script setup lang="ts">',
    "import Field from '@/components/ui/vue/field.vue';",
    "import FileUpload from '@/components/ui/vue/file-upload.vue';",
    '</script>',
    '',
    '<template>',
    `  <Field v-slot="{ control }" label="${settings.label}"${hint ? ` hint="${hint}"` : ''}>`,
    indent(lines.join('\n'), 2),
    '  </Field>',
    '</template>',
  ].join('\n');
}

/** The element markup, the same in plain HTML and in Svelte and Angular templates. */
function getMarkup(settings: Settings): string {
  const hint = getHint(settings);
  const hostAttributes = [
    ...(settings.dropArea ? ['drop-area'] : []),
    ...(settings.maxSize !== 'none' ? [`max-size="${SIZE_BYTES[settings.maxSize]}"`] : []),
    ...(settings.multiple && settings.maxFiles !== 'none'
      ? [`max-files="${settings.maxFiles}"`]
      : []),
  ];
  const inputAttributes = [
    'id="docs"',
    'type="file"',
    'name="docs"',
    ...(settings.accept !== 'any' ? [`accept="${settings.accept}"`] : []),
    ...(settings.multiple ? ['multiple'] : []),
    ...(settings.required ? ['required'] : []),
    ...(settings.disabled ? ['disabled'] : []),
  ];
  return [
    '<artui-field>',
    `  <label for="docs">${settings.label}</label>`,
    ...(hint ? [`  <p data-artui-hint>${hint}</p>`] : []),
    '  <p data-artui-error-message></p>',
    `  <artui-file-upload${hostAttributes.map((attribute) => ` ${attribute}`).join('')}>`,
    `    <input ${inputAttributes.join(' ')}>`,
    '    <ul data-artui-file-list></ul>',
    '  </artui-file-upload>',
    '</artui-field>',
  ].join('\n');
}

function getAngularCode(markup: string): string {
  return [
    "import { Component, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';",
    '',
    '@Component({',
    "  selector: 'app-documents-field',",
    '  schemas: [CUSTOM_ELEMENTS_SCHEMA],',
    '  template: `',
    indent(markup, 2),
    '  `,',
    '})',
    'export class DocumentsField {}',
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

'use client';

import { Breadcrumb } from '@artui/registry';

import {
  Playground,
  type PlaygroundCode,
  PlaygroundTextField,
  PlaygroundToggle,
} from '@/components/playground';
import { usePlaygroundState } from '@/components/preview/use-playground-state';

const BOOLEAN_OPTIONS = ['false', 'true'] as const;
const ROLE_NAMES = ['nav', 'navigation'];
const ITEMS = [
  { href: '/', text: 'Home' },
  { href: '/guides', text: 'Guides' },
  { href: '/guides/paint', text: 'Paint' },
] as const;

interface Settings {
  label: string;
  collapse: boolean;
}

export function BreadcrumbPlayground() {
  const [label, setLabel] = usePlaygroundState('breadcrumb:label', 'Breadcrumb');
  const [collapse, setCollapse] = usePlaygroundState('breadcrumb:collapse', false);

  const settings: Settings = { label: escapeHtml(label), collapse };
  const isUnnamed = label.trim() === '';
  const isRoleName = ROLE_NAMES.includes(label.trim().toLowerCase());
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
      name="BreadcrumbPlayground"
      previewClass="bg-fd-card p-8 min-h-[160px] flex items-center justify-center"
      preview={
        // The preview links lead nowhere, so a click on one does not leave the docs.
        <Breadcrumb aria-label={label as 'Breadcrumb'} collapse={collapse}>
          {ITEMS.map((item, index) => (
            <Breadcrumb.Item
              key={item.href}
              href={`#playground${item.href}`}
              current={index === ITEMS.length - 1}
            >
              {item.text}
            </Breadcrumb.Item>
          ))}
        </Breadcrumb>
      }
      code={code}
      controls={
        <>
          <PlaygroundTextField
            label="aria-label"
            value={label}
            onChange={setLabel}
            placeholder="Name the landmark…"
            hint={
              isUnnamed || isRoleName ? (
                <p className="text-xs text-amber-600 dark:text-amber-400">
                  &#9888; {isUnnamed ? 'No name' : 'The role as the name'}: the error overlay
                  appears in development
                </p>
              ) : undefined
            }
          />
          <PlaygroundToggle
            label="collapse"
            options={BOOLEAN_OPTIONS}
            value={collapse ? 'true' : 'false'}
            onChange={(value) => setCollapse(value === 'true')}
          />
        </>
      }
      codeNote={collapse ? 'collapse acts below 40rem.' : undefined}
    />
  );
}

function getReactCode(settings: Settings): string {
  const open = `<Breadcrumb aria-label="${settings.label}"${settings.collapse ? ' collapse' : ''}>`;
  const items = ITEMS.map(
    (item, index) =>
      `  <Breadcrumb.Item href="${item.href}"${index === ITEMS.length - 1 ? ' current' : ''}>${item.text}</Breadcrumb.Item>`,
  );
  return [open, ...items, '</Breadcrumb>'].join('\n');
}

function getVueCode(settings: Settings): string {
  const open = `<Breadcrumb aria-label="${settings.label}"${settings.collapse ? ' collapse' : ''}>`;
  const items = ITEMS.map(
    (item, index) =>
      `  <BreadcrumbItem href="${item.href}" label="${item.text}"${index === ITEMS.length - 1 ? ' current' : ''} />`,
  );
  return [
    '<script setup lang="ts">',
    "import Breadcrumb from '@/components/ui/vue/breadcrumb.vue';",
    "import BreadcrumbItem from '@/components/ui/vue/breadcrumb-item.vue';",
    '</script>',
    '',
    '<template>',
    indent([open, ...items, '</Breadcrumb>'].join('\n'), 1),
    '</template>',
  ].join('\n');
}

/** The element markup, the same in plain HTML and in Svelte and Angular templates. */
function getMarkup(settings: Settings): string {
  const items = ITEMS.map(
    (item, index) =>
      `      <li><a href="${item.href}"${index === ITEMS.length - 1 ? ' aria-current="page"' : ''}>${item.text}</a></li>`,
  );
  return [
    settings.collapse ? '<artui-breadcrumb collapse>' : '<artui-breadcrumb>',
    `  <nav aria-label="${settings.label}">`,
    '    <ol>',
    ...items,
    '    </ol>',
    '  </nav>',
    '</artui-breadcrumb>',
  ].join('\n');
}

function getAngularCode(markup: string): string {
  return [
    "import { Component, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';",
    '',
    '@Component({',
    "  selector: 'app-breadcrumb',",
    '  schemas: [CUSTOM_ELEMENTS_SCHEMA],',
    '  template: `',
    indent(markup, 2),
    '  `,',
    '})',
    'export class AppBreadcrumb {}',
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

'use client';

import { Button, Toggle, Toolbar, type ToolbarOrientation } from '@artui/registry';
import { useState } from 'react';

import { Playground, type PlaygroundCode, PlaygroundToggle } from '@/components/playground';

const ORIENTATIONS = ['horizontal', 'vertical'] as const;
const BOOLEAN_OPTIONS = ['false', 'true'] as const;

interface Settings {
  orientation: ToolbarOrientation;
  hasGroup: boolean;
  isPasteDisabled: boolean;
}

export function ToolbarPlayground() {
  const [orientation, setOrientation] = useState<ToolbarOrientation>('horizontal');
  const [hasGroup, setHasGroup] = useState(true);
  const [isPasteDisabled, setIsPasteDisabled] = useState(false);

  const settings: Settings = { orientation, hasGroup, isPasteDisabled };
  const markup = getMarkup(settings);
  const code: PlaygroundCode = {
    html: markup,
    react: getReactCode(settings),
    vue: getVueCode(settings),
    svelte: markup,
    angular: getAngularCode(markup),
  };

  const style = (
    <>
      <Toggle>Bold</Toggle>
      <Toggle>Italic</Toggle>
    </>
  );

  return (
    <Playground
      previewClass="bg-fd-card p-8 min-h-[200px] flex items-center justify-center"
      preview={
        <Toolbar aria-label="Text formatting" orientation={orientation}>
          {hasGroup ? <Toolbar.Group aria-label="Style">{style}</Toolbar.Group> : style}
          <Toolbar.Separator />
          <Button>Copy</Button>
          <Button disabled={isPasteDisabled} focusableWhenDisabled>
            Paste
          </Button>
        </Toolbar>
      }
      code={code}
      controls={
        <>
          <PlaygroundToggle
            label="orientation"
            options={ORIENTATIONS}
            value={orientation}
            onChange={setOrientation}
          />
          <PlaygroundToggle
            label="group"
            options={BOOLEAN_OPTIONS}
            value={hasGroup ? 'true' : 'false'}
            onChange={(value) => setHasGroup(value === 'true')}
          />
          <PlaygroundToggle
            label="Paste disabled"
            options={BOOLEAN_OPTIONS}
            value={isPasteDisabled ? 'true' : 'false'}
            onChange={(value) => setIsPasteDisabled(value === 'true')}
          />
        </>
      }
    />
  );
}

function getReactCode({ orientation, hasGroup, isPasteDisabled }: Settings): string {
  const style = ['<Toggle>Bold</Toggle>', '<Toggle>Italic</Toggle>'];
  return [
    orientation === 'vertical'
      ? '<Toolbar aria-label="Text formatting" orientation="vertical">'
      : '<Toolbar aria-label="Text formatting">',
    ...(hasGroup
      ? ['  <Toolbar.Group aria-label="Style">', ...indentLines(style, 2), '  </Toolbar.Group>']
      : indentLines(style, 1)),
    '  <Toolbar.Separator />',
    '  <Button onClick={copy}>Copy</Button>',
    isPasteDisabled
      ? '  <Button onClick={paste} disabled focusableWhenDisabled>Paste</Button>'
      : '  <Button onClick={paste}>Paste</Button>',
    '</Toolbar>',
  ].join('\n');
}

function getVueCode({ orientation, hasGroup, isPasteDisabled }: Settings): string {
  const style = ['<Toggle label="Bold" />', '<Toggle label="Italic" />'];
  const template = [
    orientation === 'vertical'
      ? '<Toolbar aria-label="Text formatting" orientation="vertical">'
      : '<Toolbar aria-label="Text formatting">',
    ...(hasGroup
      ? ['  <ToolbarGroup aria-label="Style">', ...indentLines(style, 2), '  </ToolbarGroup>']
      : indentLines(style, 1)),
    '  <ToolbarSeparator />',
    '  <Button label="Copy" @click="copy" />',
    isPasteDisabled
      ? '  <Button label="Paste" disabled focusable-when-disabled @click="paste" />'
      : '  <Button label="Paste" @click="paste" />',
    '</Toolbar>',
  ];
  return [
    '<script setup lang="ts">',
    "import Button from '@/components/ui/vue/button.vue';",
    "import Toggle from '@/components/ui/vue/toggle.vue';",
    "import Toolbar from '@/components/ui/vue/toolbar.vue';",
    ...(hasGroup ? ["import ToolbarGroup from '@/components/ui/vue/toolbar-group.vue';"] : []),
    "import ToolbarSeparator from '@/components/ui/vue/toolbar-separator.vue';",
    '</script>',
    '',
    '<template>',
    ...indentLines(template, 1),
    '</template>',
  ].join('\n');
}

/** The element markup, the same in plain HTML and in Svelte and Angular templates. */
function getMarkup({ orientation, hasGroup, isPasteDisabled }: Settings): string {
  const style = [
    '<artui-toggle><button type="button">Bold</button></artui-toggle>',
    '<artui-toggle><button type="button">Italic</button></artui-toggle>',
  ];
  return [
    orientation === 'vertical'
      ? '<artui-toolbar aria-label="Text formatting" orientation="vertical">'
      : '<artui-toolbar aria-label="Text formatting">',
    ...(hasGroup
      ? ['  <div role="group" aria-label="Style">', ...indentLines(style, 2), '  </div>']
      : indentLines(style, 1)),
    '  <div role="separator"></div>',
    '  <artui-button><button type="button">Copy</button></artui-button>',
    isPasteDisabled
      ? '  <artui-button><button type="button" aria-disabled="true">Paste</button></artui-button>'
      : '  <artui-button><button type="button">Paste</button></artui-button>',
    '</artui-toolbar>',
  ].join('\n');
}

function getAngularCode(markup: string): string {
  return [
    "import { Component, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';",
    '',
    '@Component({',
    "  selector: 'app-formatting-toolbar',",
    '  schemas: [CUSTOM_ELEMENTS_SCHEMA],',
    '  template: `',
    ...indentLines(markup.split('\n'), 2),
    '  `,',
    '})',
    'export class FormattingToolbar {}',
  ].join('\n');
}

function indentLines(lines: string[], depth: number): string[] {
  const prefix = '  '.repeat(depth);
  return lines.map((line) => prefix + line);
}

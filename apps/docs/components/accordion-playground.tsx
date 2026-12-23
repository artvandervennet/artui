'use client';

import { Accordion } from '@artui/registry';

import { Playground, type PlaygroundCode, PlaygroundToggle } from '@/components/playground';
import { usePlaygroundState } from '@/components/preview/use-playground-state';

type AccordionMode = 'single' | 'multiple';
type HeadingLevelOption = '2' | '3' | '4' | '5' | '6';

const ACCORDION_MODES: AccordionMode[] = ['single', 'multiple'];
const HEADING_LEVELS: HeadingLevelOption[] = ['2', '3', '4', '5', '6'];

const ITEMS = [
  {
    value: 'keyboard',
    label: 'Keyboard navigation',
    content:
      'Tab moves between the item buttons. Enter and Space open and close the focused item. The arrow keys scroll the page, as they do anywhere else.',
  },
  {
    value: 'focus',
    label: 'Focus stays on the button',
    content:
      'Opening an item does not move focus. Screen readers announce that the button is expanded, and the panel comes next in reading order.',
  },
  {
    value: 'headings',
    label: 'A real heading per item',
    content:
      'Each title is a heading with a button inside, so screen reader users can jump between items by heading. Closed panels use hidden="until-found", so find-in-page still finds their text.',
  },
];

export function AccordionPlayground() {
  const [mode, setMode] = usePlaygroundState<AccordionMode>('accordion:mode', 'single');
  const [headingLevel, setHeadingLevel] = usePlaygroundState<HeadingLevelOption>(
    'accordion:headingLevel',
    '3',
  );
  const [disableLast, setDisableLast] = usePlaygroundState('accordion:disableLast', false);

  const level = Number(headingLevel) as 2 | 3 | 4 | 5 | 6;
  const markup = getMarkup(mode, level, disableLast);
  const code: PlaygroundCode = {
    html: markup,
    react: getReactCode(mode, level, disableLast),
    vue: getVueCode(mode, level, disableLast),
    svelte: markup,
    angular: getAngularCode(markup),
  };

  const items = ITEMS.map((item) => (
    <Accordion.Item
      key={item.value}
      value={item.value}
      disabled={isDisabledItem(item.value, disableLast)}
    >
      <Accordion.Header>
        <Accordion.Trigger>{item.label}</Accordion.Trigger>
      </Accordion.Header>
      <Accordion.Panel>
        <p>{item.content}</p>
      </Accordion.Panel>
    </Accordion.Item>
  ));

  return (
    <Playground
      name="AccordionPlayground"
      previewClass="bg-fd-card p-6 min-h-[180px]"
      preview={
        mode === 'single' ? (
          <Accordion headingLevel={level}>{items}</Accordion>
        ) : (
          <Accordion type="multiple" headingLevel={level}>
            {items}
          </Accordion>
        )
      }
      code={code}
      controls={
        <>
          <PlaygroundToggle
            label="type"
            options={ACCORDION_MODES}
            value={mode}
            onChange={setMode}
          />
          <PlaygroundToggle
            label="heading level"
            options={HEADING_LEVELS}
            value={headingLevel}
            onChange={setHeadingLevel}
          />
          <PlaygroundToggle
            label="disabled item"
            options={['off', 'on'] as const}
            value={disableLast ? 'on' : 'off'}
            onChange={(v) => setDisableLast(v === 'on')}
          />
        </>
      }
    />
  );
}

function isDisabledItem(value: string, disableLast: boolean): boolean {
  return disableLast && value === ITEMS[ITEMS.length - 1]?.value;
}

function getReactCode(mode: AccordionMode, level: number, disableLast: boolean): string {
  const lines = [
    `<Accordion${mode === 'multiple' ? ' type="multiple"' : ''} headingLevel={${level}}>`,
  ];
  for (const item of ITEMS) {
    const disabled = isDisabledItem(item.value, disableLast) ? ' disabled' : '';
    lines.push(
      `  <Accordion.Item value="${item.value}"${disabled}>`,
      '    <Accordion.Header>',
      `      <Accordion.Trigger>${item.label}</Accordion.Trigger>`,
      '    </Accordion.Header>',
      '    <Accordion.Panel>',
      `      <p>${item.content}</p>`,
      '    </Accordion.Panel>',
      '  </Accordion.Item>',
    );
  }
  lines.push('</Accordion>');
  return lines.join('\n');
}

function getVueCode(mode: AccordionMode, level: number, disableLast: boolean): string {
  const lines = [
    '<script setup lang="ts">',
    "import Accordion from '@/components/ui/vue/accordion.vue';",
    "import AccordionHeader from '@/components/ui/vue/accordion-header.vue';",
    "import AccordionItem from '@/components/ui/vue/accordion-item.vue';",
    "import AccordionPanel from '@/components/ui/vue/accordion-panel.vue';",
    "import AccordionTrigger from '@/components/ui/vue/accordion-trigger.vue';",
    '</script>',
    '',
    '<template>',
    `  <Accordion${mode === 'multiple' ? ' type="multiple"' : ''} :heading-level="${level}">`,
  ];
  for (const item of ITEMS) {
    const disabled = isDisabledItem(item.value, disableLast) ? ' disabled' : '';
    lines.push(
      `    <AccordionItem value="${item.value}"${disabled}>`,
      '      <AccordionHeader>',
      `        <AccordionTrigger>${item.label}</AccordionTrigger>`,
      '      </AccordionHeader>',
      '      <AccordionPanel>',
      `        <p>${item.content}</p>`,
      '      </AccordionPanel>',
      '    </AccordionItem>',
    );
  }
  lines.push('  </Accordion>', '</template>');
  return lines.join('\n');
}

/** The element markup, the same in plain HTML and in Svelte and Angular templates. */
function getMarkup(mode: AccordionMode, level: number, disableLast: boolean): string {
  const lines = [`<artui-accordion${mode === 'multiple' ? ' type="multiple"' : ''}>`];
  for (const item of ITEMS) {
    const isDisabled = isDisabledItem(item.value, disableLast);
    const panelId = `${item.value}-panel`;
    lines.push(
      `  <h${level}>`,
      `    <button type="button" commandfor="${panelId}" command="--toggle"${isDisabled ? ' aria-disabled="true"' : ''}>${item.label}</button>`,
      `  </h${level}>`,
      // A disabled item's panel gets plain hidden: find-in-page must not open it.
      `  <div id="${panelId}" data-value="${item.value}" ${isDisabled ? 'hidden' : 'hidden="until-found"'}>`,
      `    <p>${item.content}</p>`,
      '  </div>',
    );
  }
  lines.push('</artui-accordion>');
  return lines.join('\n');
}

function getAngularCode(markup: string): string {
  return [
    "import { Component, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';",
    '',
    '@Component({',
    "  selector: 'app-faq',",
    '  schemas: [CUSTOM_ELEMENTS_SCHEMA],',
    '  template: `',
    indent(markup, 2),
    '  `,',
    '})',
    'export class Faq {}',
  ].join('\n');
}

function indent(code: string, depth: number): string {
  const prefix = '  '.repeat(depth);
  return code
    .split('\n')
    .map((line) => prefix + line)
    .join('\n');
}

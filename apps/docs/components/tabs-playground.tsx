'use client';

import { Tabs, type TabsActivation, type TabsOrientation } from '@artui/registry';

import { Playground, type PlaygroundCode, PlaygroundToggle } from '@/components/playground';
import { usePlaygroundState } from '@/components/preview/use-playground-state';

const DEFAULT_VALUE = 'keyboard';
const ORIENTATIONS: TabsOrientation[] = ['horizontal', 'vertical'];
const ACTIVATIONS: TabsActivation[] = ['automatic', 'manual'];

const TABS = [
  {
    value: 'keyboard',
    label: 'Keyboard',
    content:
      'Tab moves into the tab list and lands on the selected tab. The arrow keys move between tabs, Home and End go to the first and last. Tab again moves into the panel.',
  },
  {
    value: 'selection',
    label: 'Selection',
    content:
      'With automatic activation the arrow keys select the tab they focus. With manual activation they only move focus, and Enter or Space selects.',
  },
  {
    value: 'find',
    label: 'Find in page',
    content:
      'The other panels are hidden with hidden="until-found", so find-in-page searches them too and selects the tab of the panel it finds text in.',
  },
];

interface Settings {
  orientation: TabsOrientation;
  activation: TabsActivation;
  disableLast: boolean;
}

export function TabsPlayground() {
  const [orientation, setOrientation] = usePlaygroundState<TabsOrientation>(
    'tabs:orientation',
    'horizontal',
  );
  const [activation, setActivation] = usePlaygroundState<TabsActivation>(
    'tabs:activation',
    'automatic',
  );
  const [disableLast, setDisableLast] = usePlaygroundState('tabs:disableLast', false);

  const settings: Settings = { orientation, activation, disableLast };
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
      name="TabsPlayground"
      previewClass="bg-fd-card p-6 min-h-[220px]"
      preview={
        <div className="w-full">
          <Tabs defaultValue={DEFAULT_VALUE} orientation={orientation} activation={activation}>
            <Tabs.List aria-label="How tabs work">
              {TABS.map((tab) => (
                <Tabs.Tab
                  key={tab.value}
                  value={tab.value}
                  disabled={isDisabledTab(tab.value, disableLast)}
                >
                  {tab.label}
                </Tabs.Tab>
              ))}
            </Tabs.List>
            {TABS.map((tab) => (
              <Tabs.Panel key={tab.value} value={tab.value}>
                <p>{tab.content}</p>
              </Tabs.Panel>
            ))}
          </Tabs>
        </div>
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
            label="activation"
            options={ACTIVATIONS}
            value={activation}
            onChange={setActivation}
          />
          <PlaygroundToggle
            label="disabled tab"
            options={['off', 'on'] as const}
            value={disableLast ? 'on' : 'off'}
            onChange={(v) => setDisableLast(v === 'on')}
          />
        </>
      }
    />
  );
}

function isDisabledTab(value: string, disableLast: boolean): boolean {
  return disableLast && value === TABS[TABS.length - 1]?.value;
}

function getHostAttributes({ orientation, activation }: Settings): string {
  return (
    (orientation === 'vertical' ? ' orientation="vertical"' : '') +
    (activation === 'manual' ? ' activation="manual"' : '')
  );
}

function getReactCode(settings: Settings): string {
  const lines = [
    `<Tabs defaultValue="${DEFAULT_VALUE}"${getHostAttributes(settings)}>`,
    '  <Tabs.List aria-label="How tabs work">',
  ];
  for (const tab of TABS) {
    const disabled = isDisabledTab(tab.value, settings.disableLast) ? ' disabled' : '';
    lines.push(`    <Tabs.Tab value="${tab.value}"${disabled}>${tab.label}</Tabs.Tab>`);
  }
  lines.push('  </Tabs.List>');
  for (const tab of TABS) {
    lines.push(
      `  <Tabs.Panel value="${tab.value}">`,
      `    <p>${tab.content}</p>`,
      '  </Tabs.Panel>',
    );
  }
  lines.push('</Tabs>');
  return lines.join('\n');
}

function getVueCode(settings: Settings): string {
  const lines = [
    '<script setup lang="ts">',
    "import Tab from '@/components/ui/vue/tab.vue';",
    "import TabList from '@/components/ui/vue/tab-list.vue';",
    "import TabPanel from '@/components/ui/vue/tab-panel.vue';",
    "import Tabs from '@/components/ui/vue/tabs.vue';",
    '</script>',
    '',
    '<template>',
    `  <Tabs default-value="${DEFAULT_VALUE}"${getHostAttributes(settings)}>`,
    '    <TabList aria-label="How tabs work">',
  ];
  for (const tab of TABS) {
    const disabled = isDisabledTab(tab.value, settings.disableLast) ? ' disabled' : '';
    lines.push(`      <Tab value="${tab.value}"${disabled}>${tab.label}</Tab>`);
  }
  lines.push('    </TabList>');
  for (const tab of TABS) {
    lines.push(
      `    <TabPanel value="${tab.value}">`,
      `      <p>${tab.content}</p>`,
      '    </TabPanel>',
    );
  }
  lines.push('  </Tabs>', '</template>');
  return lines.join('\n');
}

/** The element markup, the same in plain HTML and in Svelte and Angular templates. */
function getMarkup(settings: Settings): string {
  const lines = [
    `<artui-tabs${getHostAttributes(settings)}>`,
    '  <div role="tablist" aria-label="How tabs work">',
  ];
  for (const tab of TABS) {
    const selected = tab.value === DEFAULT_VALUE ? ' aria-selected="true"' : '';
    const disabled = isDisabledTab(tab.value, settings.disableLast) ? ' aria-disabled="true"' : '';
    lines.push(
      `    <button type="button" role="tab" value="${tab.value}"${selected}${disabled}>${tab.label}</button>`,
    );
  }
  lines.push('  </div>');
  for (const tab of TABS) {
    // A disabled tab's panel gets plain hidden: find-in-page must not open it.
    const isDisabled = isDisabledTab(tab.value, settings.disableLast);
    const hidden =
      tab.value === DEFAULT_VALUE ? '' : isDisabled ? ' hidden' : ' hidden="until-found"';
    lines.push(
      `  <div role="tabpanel" data-value="${tab.value}"${hidden}>`,
      `    <p>${tab.content}</p>`,
      '  </div>',
    );
  }
  lines.push('</artui-tabs>');
  return lines.join('\n');
}

function getAngularCode(markup: string): string {
  return [
    "import { Component, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';",
    '',
    '@Component({',
    "  selector: 'app-help',",
    '  schemas: [CUSTOM_ELEMENTS_SCHEMA],',
    '  template: `',
    indent(markup, 2),
    '  `,',
    '})',
    'export class Help {}',
  ].join('\n');
}

function indent(code: string, depth: number): string {
  const prefix = '  '.repeat(depth);
  return code
    .split('\n')
    .map((line) => prefix + line)
    .join('\n');
}

'use client';

import { Select } from '@artui/registry';

import { Playground, type PlaygroundCode, PlaygroundToggle } from '@/components/playground';
import { usePlaygroundState } from '@/components/preview/use-playground-state';

type SelectMode = 'single' | 'multi';
type GroupMode = 'flat' | 'grouped';
type ClearAll = 'off' | 'on';
type Disabled = 'off' | 'on';

const SELECT_MODES: SelectMode[] = ['single', 'multi'];
const GROUP_MODES: GroupMode[] = ['flat', 'grouped'];
const CLEAR_ALL_MODES: ClearAll[] = ['off', 'on'];
const DISABLED_MODES: Disabled[] = ['off', 'on'];

const FLAT_OPTIONS = [
  { value: 'react', label: 'React' },
  { value: 'vue', label: 'Vue' },
  { value: 'svelte', label: 'Svelte' },
  { value: 'angular', label: 'Angular' },
  { value: 'solid', label: 'Solid' },
];

const GROUPED_OPTIONS = {
  'Component-based': [
    { value: 'react', label: 'React' },
    { value: 'vue', label: 'Vue' },
    { value: 'svelte', label: 'Svelte' },
  ],
  'Full-featured': [
    { value: 'angular', label: 'Angular' },
    { value: 'solid', label: 'Solid' },
  ],
};

export function SelectPlayground() {
  const [selectMode, setSelectMode] = usePlaygroundState<SelectMode>('select:selectMode', 'multi');
  const [groupMode, setGroupMode] = usePlaygroundState<GroupMode>('select:groupMode', 'flat');
  const [clearAll, setClearAll] = usePlaygroundState<ClearAll>('select:clearAll', 'off');
  const [disabled, setDisabled] = usePlaygroundState<Disabled>('select:disabled', 'off');

  const [multiValue, setMultiValue] = usePlaygroundState<readonly string[]>('select:multiValue', [
    'react',
  ]);
  const [singleValue, setSingleValue] = usePlaygroundState('select:singleValue', 'react');

  const isMulti = selectMode === 'multi';
  const isGrouped = groupMode === 'grouped';
  const hasClearAll = clearAll === 'on';
  const isDisabled = disabled === 'on';

  function buildReactCode(): string {
    const lines: string[] = [];

    if (isMulti) {
      const attrs = ['multiple', 'defaultValue={["react"]}', 'onValueChange={setFrameworks}'];
      if (isDisabled) attrs.push('disabled');

      lines.push('<Select');
      for (const attr of attrs) lines.push(`  ${attr}`);
      lines.push('>');

      const controlAttrs = ['placeholder="Select frameworks"'];
      if (hasClearAll) controlAttrs.push('showClearAll', 'clearAllLabel="Clear all"');
      lines.push(`  <Select.Control ${controlAttrs.join(' ')}>Frameworks</Select.Control>`);

      lines.push('  <Select.Content>');
      pushLayerOptions(lines, '    ', 'Select.Group', 'Select.Option');
      lines.push('  </Select.Content>');
      lines.push('</Select>');
      return lines.join('\n');
    }

    const attrs = ['label="Framework"', 'defaultValue="react"', 'onValueChange={setFramework}'];
    if (isDisabled) attrs.push('disabled');

    lines.push('<Select');
    for (const attr of attrs) lines.push(`  ${attr}`);
    lines.push('>');
    pushLayerOptions(lines, '  ', 'Select.Group', 'Select.Option');
    lines.push('</Select>');
    return lines.join('\n');
  }

  function buildVueCode(): string {
    const parts = isMulti
      ? ['Select', 'SelectContent', 'SelectControl', 'SelectOption']
      : ['Select', 'SelectOption'];
    if (isGrouped) parts.push('SelectGroup');
    parts.sort();
    const lines = [
      '<script setup lang="ts">',
      "import { ref } from 'vue';",
      '',
      ...parts.map((part) => `import ${part} from '@/components/ui/vue/${toFileName(part)}.vue';`),
      '',
      isMulti ? "const frameworks = ref<string[]>(['react']);" : "const framework = ref('react');",
      '</script>',
      '',
      '<template>',
    ];

    if (isMulti) {
      lines.push(`  <Select v-model="frameworks" multiple${isDisabled ? ' disabled' : ''}>`);
      const controlAttrs = ['placeholder="Select frameworks"'];
      if (hasClearAll) controlAttrs.push('show-clear-all', 'clear-all-label="Clear all"');
      lines.push(`    <SelectControl ${controlAttrs.join(' ')}>Frameworks</SelectControl>`);
      lines.push('    <SelectContent>');
      pushLayerOptions(lines, '      ', 'SelectGroup', 'SelectOption');
      lines.push('    </SelectContent>');
    } else {
      lines.push(
        `  <Select v-model="framework" label="Framework"${isDisabled ? ' disabled' : ''}>`,
      );
      pushLayerOptions(lines, '    ', 'SelectGroup', 'SelectOption');
    }
    lines.push('  </Select>', '</template>');
    return lines.join('\n');
  }

  /** The element markup, the same in plain HTML and in Svelte and Angular templates. */
  function buildMarkup(): string {
    const hostAttrs = isMulti ? ' placeholder="Select frameworks"' : '';
    const clearAllAttrs =
      isMulti && hasClearAll ? ' show-clear-all clear-all-label="Clear all"' : '';
    const selectAttrs = isMulti ? ' id="frameworks" multiple' : ' id="framework"';
    const lines = [
      `<artui-select${hostAttrs}${clearAllAttrs}>`,
      isMulti
        ? '  <label for="frameworks">Frameworks</label>'
        : '  <label for="framework">Framework</label>',
      `  <select${selectAttrs}${isDisabled ? ' disabled' : ''}>`,
    ];
    const pushOption = (option: { value: string; label: string }, indent: string) => {
      const selected = option.value === 'react' ? ' selected' : '';
      lines.push(`${indent}<option value="${option.value}"${selected}>${option.label}</option>`);
    };
    if (isGrouped) {
      for (const [group, opts] of Object.entries(GROUPED_OPTIONS)) {
        lines.push(`    <optgroup label="${group}">`);
        for (const opt of opts) pushOption(opt, '      ');
        lines.push('    </optgroup>');
      }
    } else {
      for (const opt of FLAT_OPTIONS) pushOption(opt, '    ');
    }
    lines.push('  </select>', '</artui-select>');
    return lines.join('\n');
  }

  function pushLayerOptions(lines: string[], indent: string, group: string, option: string) {
    if (isGrouped) {
      for (const [label, opts] of Object.entries(GROUPED_OPTIONS)) {
        lines.push(`${indent}<${group} label="${label}">`);
        for (const opt of opts) {
          lines.push(`${indent}  <${option} value="${opt.value}">${opt.label}</${option}>`);
        }
        lines.push(`${indent}</${group}>`);
      }
      return;
    }
    for (const opt of FLAT_OPTIONS) {
      lines.push(`${indent}<${option} value="${opt.value}">${opt.label}</${option}>`);
    }
  }

  function renderOptions() {
    if (isGrouped) {
      return Object.entries(GROUPED_OPTIONS).map(([group, opts]) => (
        <Select.Group key={group} label={group}>
          {opts.map((opt) => (
            <Select.Option key={opt.value} value={opt.value}>
              {opt.label}
            </Select.Option>
          ))}
        </Select.Group>
      ));
    }
    return FLAT_OPTIONS.map((opt) => (
      <Select.Option key={opt.value} value={opt.value}>
        {opt.label}
      </Select.Option>
    ));
  }

  const markup = buildMarkup();
  const code: PlaygroundCode = {
    html: markup,
    react: buildReactCode(),
    vue: buildVueCode(),
    svelte: markup,
    angular: getAngularCode(markup),
  };

  return (
    <Playground
      name="SelectPlayground"
      previewClass="bg-fd-card p-8 min-h-[220px] flex flex-col items-start justify-center gap-4"
      preview={
        <>
          {isMulti ? (
            <Select multiple value={multiValue} onValueChange={setMultiValue} disabled={isDisabled}>
              <Select.Control
                placeholder="Select frameworks"
                showClearAll={hasClearAll}
                clearAllLabel="Clear all"
              >
                Frameworks
              </Select.Control>
              <Select.Content>{renderOptions()}</Select.Content>
            </Select>
          ) : (
            <Select
              label="Framework"
              value={singleValue}
              onValueChange={setSingleValue}
              disabled={isDisabled}
            >
              {renderOptions()}
            </Select>
          )}
          {isMulti && (
            <p className="m-0 text-xs text-fd-muted-foreground">
              Try <kbd className="font-mono">Space</kbd> / <kbd className="font-mono">Enter</kbd> to
              toggle, <kbd className="font-mono">Backspace</kbd> on the trigger to remove the last
              tag, <kbd className="font-mono">Escape</kbd> to close.
            </p>
          )}
        </>
      }
      code={code}
      controls={
        <>
          <PlaygroundToggle
            label="mode"
            options={SELECT_MODES}
            value={selectMode}
            onChange={setSelectMode}
          />
          <PlaygroundToggle
            label="groups"
            options={GROUP_MODES}
            value={groupMode}
            onChange={setGroupMode}
          />
          <PlaygroundToggle
            label="clear-all"
            options={CLEAR_ALL_MODES}
            value={clearAll}
            onChange={setClearAll}
            disabled={!isMulti}
          />
          <PlaygroundToggle
            label="disabled"
            options={DISABLED_MODES}
            value={disabled}
            onChange={setDisabled}
          />
        </>
      }
    />
  );
}

function toFileName(part: string): string {
  return part.replace(/(?<!^)([A-Z])/g, '-$1').toLowerCase();
}

function getAngularCode(markup: string): string {
  return [
    "import { Component, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';",
    '',
    '@Component({',
    "  selector: 'app-framework-select',",
    '  schemas: [CUSTOM_ELEMENTS_SCHEMA],',
    '  template: `',
    indent(markup, 2),
    '  `,',
    '})',
    'export class FrameworkSelect {}',
  ].join('\n');
}

function indent(code: string, depth: number): string {
  const prefix = '  '.repeat(depth);
  return code
    .split('\n')
    .map((line) => prefix + line)
    .join('\n');
}

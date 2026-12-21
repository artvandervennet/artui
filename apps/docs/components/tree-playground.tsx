'use client';

import { Tree, type TreeSelectionMode } from '@artui/registry';

import { Playground, type PlaygroundCode, PlaygroundToggle } from '@/components/playground';
import { usePlaygroundState } from '@/components/preview/use-playground-state';

const MODES: TreeSelectionMode[] = ['none', 'single', 'multiple'];

export function TreePlayground() {
  const [mode, setMode] = usePlaygroundState<TreeSelectionMode>('tree:mode', 'none');
  const code: PlaygroundCode = {
    html: getMarkup(mode),
    react: getReactCode(mode),
    vue: getVueCode(mode),
    svelte: getMarkup(mode),
    angular: getAngularCode(getMarkup(mode)),
  };

  return (
    <Playground
      name="TreePlayground"
      previewClass="bg-fd-card p-6 min-h-[260px]"
      preview={
        <div className="w-full max-w-xs">
          {/* The mode changes the value's type, so each mode gets its own tree. */}
          <PreviewTree key={mode} mode={mode} />
        </div>
      }
      code={code}
      controls={
        <PlaygroundToggle label="selectionMode" options={MODES} value={mode} onChange={setMode} />
      }
    />
  );
}

function PreviewTree({ mode }: { mode: TreeSelectionMode }) {
  const items = (
    <>
      <Tree.Item value="src" label="src" defaultExpanded>
        <Tree.Item value="src/index.ts">index.ts</Tree.Item>
        <Tree.Item value="src/tree.ts">tree.ts</Tree.Item>
      </Tree.Item>
      <Tree.Item value="README.md">README.md</Tree.Item>
    </>
  );
  if (mode === 'single') {
    return (
      <Tree aria-label="Files" selectionMode="single">
        {items}
      </Tree>
    );
  }
  if (mode === 'multiple') {
    return (
      <Tree aria-label="Files" selectionMode="multiple">
        {items}
      </Tree>
    );
  }
  return <Tree aria-label="Files">{items}</Tree>;
}

function getMarkup(mode: TreeSelectionMode): string {
  const host =
    mode === 'none'
      ? '<artui-tree aria-label="Files">'
      : `<artui-tree aria-label="Files" selection-mode="${mode}">`;
  return [
    host,
    '  <ul>',
    '    <li aria-expanded="true">src',
    '      <ul>',
    '        <li>index.ts</li>',
    '        <li>tree.ts</li>',
    '      </ul>',
    '    </li>',
    '    <li>README.md</li>',
    '  </ul>',
    '</artui-tree>',
  ].join('\n');
}

function getReactCode(mode: TreeSelectionMode): string {
  const modeProps = {
    none: '',
    single: ' selectionMode="single" value={file} onValueChange={setFile}',
    multiple: ' selectionMode="multiple" value={files} onValueChange={setFiles}',
  }[mode];
  return [
    `<Tree aria-label="Files"${modeProps}>`,
    '  <Tree.Item value="src" label="src" defaultExpanded>',
    '    <Tree.Item value="src/index.ts">index.ts</Tree.Item>',
    '    <Tree.Item value="src/tree.ts">tree.ts</Tree.Item>',
    '  </Tree.Item>',
    '  <Tree.Item value="README.md">README.md</Tree.Item>',
    '</Tree>',
  ].join('\n');
}

function getVueCode(mode: TreeSelectionMode): string {
  const script = {
    none: [],
    single: ["const file = ref('');"],
    multiple: ['const files = ref<string[]>([]);'],
  }[mode];
  const modeProps = {
    none: '',
    single: ' v-model="file" selection-mode="single"',
    multiple: ' v-model="files" selection-mode="multiple"',
  }[mode];
  return [
    '<script setup lang="ts">',
    ...(script.length > 0 ? ["import { ref } from 'vue';", ''] : []),
    "import Tree from '@/components/ui/vue/tree.vue';",
    "import TreeItem from '@/components/ui/vue/tree-item.vue';",
    ...(script.length > 0 ? ['', ...script] : []),
    '</script>',
    '',
    '<template>',
    `  <Tree aria-label="Files"${modeProps}>`,
    '    <TreeItem value="src" label="src" default-expanded>',
    '      <TreeItem value="src/index.ts">index.ts</TreeItem>',
    '      <TreeItem value="src/tree.ts">tree.ts</TreeItem>',
    '    </TreeItem>',
    '    <TreeItem value="README.md">README.md</TreeItem>',
    '  </Tree>',
    '</template>',
  ].join('\n');
}

function getAngularCode(markup: string): string {
  return [
    "import { Component, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';",
    '',
    '@Component({',
    "  selector: 'app-files',",
    '  schemas: [CUSTOM_ELEMENTS_SCHEMA],',
    '  template: `',
    ...markup.split('\n').map((line) => `    ${line}`),
    '  `,',
    '})',
    'export class Files {}',
  ].join('\n');
}

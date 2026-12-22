'use client';

import { ToastProvider, useToast } from '@artui/registry';

import {
  Playground,
  type PlaygroundCode,
  PlaygroundSlider,
  PlaygroundToggle,
} from '@/components/playground';
import { usePlaygroundState } from '@/components/preview/use-playground-state';

type ToastVariant = 'info' | 'success' | 'warning' | 'error';
type DurationMode = 'auto' | 'persistent';
type ActionMode = 'none' | 'undo';
type DescriptionMode = 'off' | 'on';

const VARIANTS: ToastVariant[] = ['info', 'success', 'warning', 'error'];
const DURATION_MODES: DurationMode[] = ['auto', 'persistent'];
const ACTION_MODES: ActionMode[] = ['none', 'undo'];
const DESCRIPTION_MODES: DescriptionMode[] = ['off', 'on'];

const VARIANT_TITLES: Record<ToastVariant, string> = {
  info: 'Report exported successfully.',
  success: 'Changes saved.',
  warning: 'Your session expires in 5 minutes.',
  error: 'Upload failed.',
};

const VARIANT_DESCRIPTIONS: Record<ToastVariant, string> = {
  info: 'A copy was sent to your downloads folder.',
  success: 'All edits are now in sync across your devices.',
  warning: 'Save your work to avoid losing unsaved changes.',
  error: 'The file exceeded the 25 MB size limit.',
};

function PlaygroundInner({
  maxVisible,
  onMaxVisibleChange,
}: {
  maxVisible: number;
  onMaxVisibleChange: (v: number) => void;
}) {
  const [variant, setVariant] = usePlaygroundState<ToastVariant>('toast:variant', 'info');
  const [durationMode, setDurationMode] = usePlaygroundState<DurationMode>(
    'toast:durationMode',
    'auto',
  );
  const [actionMode, setActionMode] = usePlaygroundState<ActionMode>('toast:actionMode', 'none');
  const [descriptionMode, setDescriptionMode] = usePlaygroundState<DescriptionMode>(
    'toast:descriptionMode',
    'off',
  );

  const toast = useToast();

  const handleShow = () => {
    const title = VARIANT_TITLES[variant];
    const description = descriptionMode === 'on' ? VARIANT_DESCRIPTIONS[variant] : undefined;
    const duration = durationMode === 'persistent' ? null : undefined;
    const action =
      actionMode === 'undo' ? { label: 'Undo' as const, onAction: () => {} } : undefined;
    toast.show({ title, description, type: variant, duration, action });
  };

  const setup: ToastSetup = { variant, durationMode, actionMode, descriptionMode, maxVisible };
  const code: PlaygroundCode = {
    html: getHtmlCode(setup),
    react: getReactCode(setup),
    vue: getVueCode(setup),
    svelte: getSvelteCode(setup),
    angular: getAngularCode(setup),
  };

  return (
    <Playground
      name="ToastPlayground"
      previewClass="bg-fd-card p-8 min-h-[220px] flex flex-col items-center justify-center gap-4"
      preview={
        <>
          <button
            type="button"
            onClick={handleShow}
            className="px-4 py-2 rounded-md border-0 bg-fd-primary text-fd-primary-foreground font-medium text-sm cursor-pointer hover:opacity-90 transition-opacity"
          >
            Show toast
          </button>
          <p className="m-0 max-w-sm text-center text-xs text-fd-muted-foreground">
            Toasts render as neutral cards with a colored left accent border per type, and
            auto-dismiss after 10s. Press <kbd className="font-mono">Alt+T</kbd> to move focus into
            the newest toast, then <kbd className="font-mono">Esc</kbd> to dismiss it.
          </p>
        </>
      }
      code={code}
      controls={
        <>
          <PlaygroundToggle
            label="variant"
            options={VARIANTS}
            value={variant}
            onChange={setVariant}
          />
          <PlaygroundToggle
            label="duration"
            options={DURATION_MODES}
            value={durationMode}
            onChange={setDurationMode}
          />
          <PlaygroundToggle
            label="action"
            options={ACTION_MODES}
            value={actionMode}
            onChange={setActionMode}
          />
          <PlaygroundToggle
            label="description"
            options={DESCRIPTION_MODES}
            value={descriptionMode}
            onChange={setDescriptionMode}
          />
          <PlaygroundSlider
            label="maxVisible"
            min={1}
            max={5}
            step={1}
            value={maxVisible}
            onChange={onMaxVisibleChange}
          />
        </>
      }
    />
  );
}

export function ToastPlayground() {
  const [maxVisible, setMaxVisible] = usePlaygroundState('toast:maxVisible', 3);

  return (
    // Remount the provider when maxVisible changes so the limit applies to the live stack.
    <ToastProvider key={maxVisible} maxVisible={maxVisible}>
      <PlaygroundInner maxVisible={maxVisible} onMaxVisibleChange={setMaxVisible} />
    </ToastProvider>
  );
}

/** What the generated code needs to know; the same for every framework. */
interface ToastSetup {
  variant: ToastVariant;
  durationMode: DurationMode;
  actionMode: ActionMode;
  descriptionMode: DescriptionMode;
  maxVisible: number;
}

/** The `toast` call, the same in every framework. */
function getToastCall(setup: ToastSetup): string[] {
  const title = VARIANT_TITLES[setup.variant];
  const options: string[] = [];
  if (setup.descriptionMode === 'on') {
    options.push(`  description: '${VARIANT_DESCRIPTIONS[setup.variant]}',`);
  }
  if (setup.durationMode === 'persistent') options.push('  duration: null,');
  if (setup.actionMode === 'undo')
    options.push("  action: { label: 'Undo', onAction: handleUndo },");
  if (options.length === 0) return [`toast.${setup.variant}('${title}');`];
  return [`toast.${setup.variant}('${title}', {`, ...options, '});'];
}

function hasAction(setup: ToastSetup): boolean {
  return setup.actionMode === 'undo';
}

function indent(lines: string[], depth: number): string[] {
  return lines.map((line) => `${' '.repeat(depth)}${line}`);
}

const TOAST_IMPORT = "import { toast } from '@/components/ui/toast-element';";

function getHtmlCode(setup: ToastSetup): string {
  return [
    `<artui-toaster max-visible="${setup.maxVisible}"></artui-toaster>`,
    '',
    '<button type="button" id="show-toast">Show toast</button>',
    '',
    '<script type="module">',
    `  ${TOAST_IMPORT}`,
    '',
    ...(hasAction(setup)
      ? ['  function handleUndo() {', '    // Put the change back.', '  }', '']
      : []),
    "  document.getElementById('show-toast').addEventListener('click', () => {",
    ...indent(getToastCall(setup), 4),
    '  });',
    '</script>',
  ].join('\n');
}

function getReactCode(setup: ToastSetup): string {
  return [
    "import { ToastProvider } from '@/components/ui/react/toast';",
    TOAST_IMPORT,
    '',
    ...(hasAction(setup) ? ['function handleUndo() {', '  // Put the change back.', '}', ''] : []),
    'function showToast() {',
    ...indent(getToastCall(setup), 2),
    '}',
    '',
    'export function App() {',
    '  return (',
    `    <ToastProvider maxVisible={${setup.maxVisible}}>`,
    '      <button type="button" onClick={showToast}>',
    '        Show toast',
    '      </button>',
    '    </ToastProvider>',
    '  );',
    '}',
  ].join('\n');
}

function getVueCode(setup: ToastSetup): string {
  return [
    '<script setup lang="ts">',
    "import Toaster from '@/components/ui/vue/toaster.vue';",
    TOAST_IMPORT,
    '',
    ...(hasAction(setup) ? ['function handleUndo() {', '  // Put the change back.', '}', ''] : []),
    'function showToast() {',
    ...indent(getToastCall(setup), 2),
    '}',
    '</script>',
    '',
    '<template>',
    '  <button type="button" @click="showToast">Show toast</button>',
    `  <Toaster :max-visible="${setup.maxVisible}" />`,
    '</template>',
  ].join('\n');
}

function getSvelteCode(setup: ToastSetup): string {
  return [
    '<script lang="ts">',
    `  ${TOAST_IMPORT}`,
    '',
    ...(hasAction(setup)
      ? ['  function handleUndo() {', '    // Put the change back.', '  }', '']
      : []),
    '  function showToast() {',
    ...indent(getToastCall(setup), 4),
    '  }',
    '</script>',
    '',
    '<button type="button" onclick={showToast}>Show toast</button>',
    `<artui-toaster max-visible="${setup.maxVisible}"></artui-toaster>`,
  ].join('\n');
}

function getAngularCode(setup: ToastSetup): string {
  return [
    "import { Component, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';",
    '',
    TOAST_IMPORT,
    '',
    ...(hasAction(setup)
      ? ['function handleUndo(): void {', '  // Put the change back.', '}', '']
      : []),
    '@Component({',
    "  selector: 'app-root',",
    '  schemas: [CUSTOM_ELEMENTS_SCHEMA],',
    '  template: `',
    '    <button type="button" (click)="showToast()">Show toast</button>',
    `    <artui-toaster max-visible="${setup.maxVisible}"></artui-toaster>`,
    '  `,',
    '})',
    'export class App {',
    '  protected showToast(): void {',
    ...indent(getToastCall(setup), 4),
    '  }',
    '}',
  ].join('\n');
}

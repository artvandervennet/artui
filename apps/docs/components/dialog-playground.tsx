'use client';

import { Dialog, DialogTrigger } from '@artui/registry';
import { useRef, useState } from 'react';

import { Playground, type PlaygroundCode, PlaygroundToggle } from '@/components/playground';

type LabelMode = 'title' | 'aria-labelledby';
type DescriptionOption = 'none' | 'short' | 'long';
type InitialFocusOption = 'default' | 'cancel-button';
type ReturnFocusOption = 'default' | 'trigger';

const LABEL_MODES: LabelMode[] = ['title', 'aria-labelledby'];
const DESCRIPTIONS: DescriptionOption[] = ['none', 'short', 'long'];
const INITIAL_FOCUS: InitialFocusOption[] = ['default', 'cancel-button'];
const RETURN_FOCUS: ReturnFocusOption[] = ['default', 'trigger'];

const DESCRIPTION_TEXT: Record<DescriptionOption, string | undefined> = {
  none: undefined,
  short: 'This action cannot be undone.',
  long: 'Your account and all associated data will be permanently removed after a 30-day grace period.',
};

const LABEL_HEADING_ID = 'dialog-playground-heading';
const DIALOG_ID = 'dialog-playground';
const TITLE = 'Delete account';

type CodeOptions = {
  labelMode: LabelMode;
  description: string | undefined;
  focusesCancel: boolean;
  returnsToTrigger: boolean;
  closeOnBackdrop: boolean;
};

export function DialogPlayground() {
  const [open, setOpen] = useState(false);
  const [labelMode, setLabelMode] = useState<LabelMode>('title');
  const [description, setDescription] = useState<DescriptionOption>('short');
  const [initialFocus, setInitialFocus] = useState<InitialFocusOption>('default');
  const [returnFocus, setReturnFocus] = useState<ReturnFocusOption>('default');
  const [closeOnBackdrop, setCloseOnBackdrop] = useState(true);

  const cancelRef = useRef<HTMLButtonElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const initialFocusRef = initialFocus === 'cancel-button' ? cancelRef : undefined;
  const returnFocusRef = returnFocus === 'trigger' ? triggerRef : undefined;
  const descriptionValue = DESCRIPTION_TEXT[description];

  const options: CodeOptions = {
    labelMode,
    description: descriptionValue,
    focusesCancel: initialFocus === 'cancel-button',
    returnsToTrigger: returnFocus === 'trigger',
    closeOnBackdrop,
  };
  const markup = getMarkup(options);
  const code: PlaygroundCode = {
    html: markup,
    react: getReactCode(options),
    vue: getVueCode(options),
    svelte: getSvelteCode(markup),
    angular: getAngularCode(markup),
  };

  const dialogProps =
    labelMode === 'title'
      ? { title: 'Delete account' as const }
      : { 'aria-labelledby': 'dialog-playground-heading' as const };

  return (
    <Playground
      previewClass="bg-fd-card p-8 min-h-[220px] flex flex-col items-center justify-center gap-4"
      preview={
        <>
          {labelMode === 'aria-labelledby' && (
            <h2 id={LABEL_HEADING_ID} className="sr-only">
              Delete account
            </h2>
          )}
          <DialogTrigger
            ref={triggerRef}
            controls={DIALOG_ID}
            open={open}
            onClick={() => setOpen(true)}
            className="px-4 py-2 rounded-md bg-fd-primary text-fd-primary-foreground font-medium text-sm hover:opacity-90 transition-opacity"
          >
            Open dialog
          </DialogTrigger>
          <p className="text-xs text-fd-muted-foreground">
            Try <kbd className="font-mono">Esc</kbd>, <kbd className="font-mono">Tab</kbd>, and
            clicking the backdrop.
          </p>
          <p className="text-xs text-fd-muted-foreground">
            The dialog now uses the shared Artui tokens: a neutral surface, solid border, and the
            lighter <code className="font-mono">--artui-shadow-lg</code> elevation.
          </p>
          <Dialog
            {...dialogProps}
            id={DIALOG_ID}
            open={open}
            onClose={() => setOpen(false)}
            description={descriptionValue}
            initialFocusRef={initialFocusRef}
            returnFocusRef={returnFocusRef}
            closeOnBackdropClick={closeOnBackdrop}
          >
            <p className="m-0">
              You are about to delete your account. This is a playground; no real action is
              performed.
            </p>
            <div className="flex justify-end gap-2 mt-4">
              <button
                ref={cancelRef}
                type="button"
                onClick={() => setOpen(false)}
                className="px-4 py-2 rounded-md border border-[var(--artui-border)] bg-[var(--artui-bg)] text-[var(--artui-fg)] cursor-pointer hover:bg-[var(--artui-hover-bg)] transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="px-4 py-2 rounded-md border-none bg-[var(--artui-color-error)] text-white cursor-pointer"
              >
                Delete
              </button>
            </div>
          </Dialog>
        </>
      }
      code={code}
      controls={
        <>
          <PlaygroundToggle
            label="label source"
            options={LABEL_MODES}
            value={labelMode}
            onChange={setLabelMode}
          />
          <PlaygroundToggle
            label="description"
            options={DESCRIPTIONS}
            value={description}
            onChange={setDescription}
          />
          <PlaygroundToggle
            label="initial focus"
            options={INITIAL_FOCUS}
            value={initialFocus}
            onChange={setInitialFocus}
          />
          <PlaygroundToggle
            label="return focus"
            options={RETURN_FOCUS}
            value={returnFocus}
            onChange={setReturnFocus}
          />
          <PlaygroundToggle
            label="close on backdrop click"
            options={['true', 'false'] as const}
            value={closeOnBackdrop ? 'true' : 'false'}
            onChange={(v) => setCloseOnBackdrop(v === 'true')}
          />
        </>
      }
    />
  );
}

function getReactCode(options: CodeOptions): string {
  const { labelMode, description, focusesCancel, returnsToTrigger, closeOnBackdrop } = options;
  const lines = [
    "import { useRef, useState } from 'react';",
    '',
    "import { Dialog, DialogTrigger } from '@/components/ui/react/dialog';",
    '',
    'export function DeleteAccount() {',
    '  const [open, setOpen] = useState(false);',
  ];
  if (returnsToTrigger) lines.push('  const triggerRef = useRef<HTMLButtonElement>(null);');
  if (focusesCancel) lines.push('  const cancelRef = useRef<HTMLButtonElement>(null);');
  lines.push('', '  return (', '    <>');
  if (labelMode === 'aria-labelledby')
    lines.push(`      <h2 id="${LABEL_HEADING_ID}">${TITLE}</h2>`);
  lines.push(
    '      <DialogTrigger',
    ...(returnsToTrigger ? ['        ref={triggerRef}'] : []),
    `        controls="${DIALOG_ID}"`,
    '        open={open}',
    '        onClick={() => setOpen(true)}',
    '      >',
    '        Open dialog',
    '      </DialogTrigger>',
    '      <Dialog',
    `        id="${DIALOG_ID}"`,
    '        open={open}',
    '        onClose={() => setOpen(false)}',
    labelMode === 'title'
      ? `        title="${TITLE}"`
      : `        aria-labelledby="${LABEL_HEADING_ID}"`,
  );
  if (description) lines.push(`        description="${description}"`);
  if (focusesCancel) lines.push('        initialFocusRef={cancelRef}');
  if (returnsToTrigger) lines.push('        returnFocusRef={triggerRef}');
  if (!closeOnBackdrop) lines.push('        closeOnBackdropClick={false}');
  lines.push(
    '      >',
    `        <button type="button"${focusesCancel ? ' ref={cancelRef}' : ''} onClick={() => setOpen(false)}>`,
    '          Cancel',
    '        </button>',
    '        <button type="button" onClick={() => setOpen(false)}>',
    '          Delete',
    '        </button>',
    '      </Dialog>',
    '    </>',
    '  );',
    '}',
  );
  return lines.join('\n');
}

function getVueCode(options: CodeOptions): string {
  const { labelMode, description, focusesCancel, returnsToTrigger, closeOnBackdrop } = options;
  const lines = [
    '<script setup lang="ts">',
    `import { ref${returnsToTrigger ? ', useTemplateRef' : ''} } from 'vue';`,
    '',
    "import Dialog from '@/components/ui/vue/dialog.vue';",
    "import DialogTrigger from '@/components/ui/vue/dialog-trigger.vue';",
    '',
    'const open = ref(false);',
  ];
  if (returnsToTrigger) lines.push("const trigger = useTemplateRef('trigger');");
  lines.push('</script>', '', '<template>');
  if (labelMode === 'aria-labelledby') lines.push(`  <h2 id="${LABEL_HEADING_ID}">${TITLE}</h2>`);
  lines.push(
    '  <DialogTrigger',
    ...(returnsToTrigger ? ['    ref="trigger"'] : []),
    `    controls="${DIALOG_ID}"`,
    '    :open="open"',
    '    @click="open = true"',
    '  >',
    '    Open dialog',
    '  </DialogTrigger>',
    '  <Dialog',
    `    id="${DIALOG_ID}"`,
    '    :open="open"',
    labelMode === 'title' ? `    title="${TITLE}"` : `    aria-labelledby="${LABEL_HEADING_ID}"`,
  );
  if (description) lines.push(`    description="${description}"`);
  // The DialogTrigger component's root element is its <button>.
  if (returnsToTrigger) lines.push('    :return-focus-ref="trigger?.$el"');
  if (!closeOnBackdrop) lines.push('    :close-on-backdrop-click="false"');
  lines.push(
    '    @close="open = false"',
    '  >',
    `    <button type="button"${focusesCancel ? ' autofocus' : ''} @click="open = false">Cancel</button>`,
    '    <button type="button" @click="open = false">Delete</button>',
    '  </Dialog>',
    '</template>',
  );
  return lines.join('\n');
}

/** The element markup, the same in plain HTML and in Angular templates. */
function getMarkup(options: CodeOptions): string {
  const { labelMode, description, focusesCancel, closeOnBackdrop } = options;
  const lines: string[] = [];
  if (labelMode === 'aria-labelledby') lines.push(`<h2 id="${LABEL_HEADING_ID}">${TITLE}</h2>`);
  lines.push(
    `<button type="button" commandfor="${DIALOG_ID}" command="show-modal">Open dialog</button>`,
    '',
    `<artui-dialog${closeOnBackdrop ? '' : ' close-on-backdrop="false"'}>`,
    `  <dialog id="${DIALOG_ID}"${labelMode === 'aria-labelledby' ? ` aria-labelledby="${LABEL_HEADING_ID}"` : ''}>`,
  );
  if (labelMode === 'title') lines.push(`    <h2>${TITLE}</h2>`);
  if (description) lines.push(`    <p data-artui-description>${description}</p>`);
  lines.push(
    `    <button type="button" commandfor="${DIALOG_ID}" command="close" aria-label="Close">×</button>`,
    '    <form method="dialog">',
    `      <button value="cancel"${focusesCancel ? ' autofocus' : ''}>Cancel</button>`,
    '      <button value="delete">Delete</button>',
    '    </form>',
    '  </dialog>',
    '</artui-dialog>',
  );
  return lines.join('\n');
}

// Svelte warns about autofocus anywhere; in a modal dialog it picks the first focus.
function getSvelteCode(markup: string): string {
  return markup.replace(
    /^(\s*)(<button value="cancel" autofocus>)/m,
    '$1<!-- svelte-ignore a11y_autofocus -->\n$1$2',
  );
}

function getAngularCode(markup: string): string {
  return [
    "import { Component, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';",
    '',
    '@Component({',
    "  selector: 'app-delete-account',",
    '  schemas: [CUSTOM_ELEMENTS_SCHEMA],',
    '  template: `',
    indent(markup, 2),
    '  `,',
    '})',
    'export class DeleteAccount {}',
  ].join('\n');
}

function indent(code: string, depth: number): string {
  const prefix = '  '.repeat(depth);
  return code
    .split('\n')
    .map((line) => (line ? prefix + line : line))
    .join('\n');
}

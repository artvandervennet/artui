import { screen } from '@testing-library/dom';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { defineComponent, h, ref } from 'vue';

import Dialog from '../../../components/dialog/vue/dialog.vue';
import DialogTrigger from '../../../components/dialog/vue/dialog-trigger.vue';
import { flush } from '../../helpers';
import { installPlatformShims, pressEscape } from '../../platform-shims';
import { hydrateVue, mountVue, renderVueToString } from '../../vue-helpers';

import type { ComponentPublicInstance } from 'vue';

// jsdom lays nothing out, so every box is 0×0 at the origin: (10, 10) is outside it.
const OUTSIDE = { bubbles: true, clientX: 10, clientY: 10 };

function clickBackdrop(dialog: HTMLElement): void {
  dialog.dispatchEvent(new PointerEvent('pointerdown', OUTSIDE));
  dialog.dispatchEvent(new PointerEvent('pointerup', OUTSIDE));
}

function parse(html: string): Document {
  return new DOMParser().parseFromString(html, 'text/html');
}

const noop = (): void => {};
const actionButton = () => h('button', { type: 'button' }, 'Action');

describe('Dialog (Vue)', () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    installPlatformShims();
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    errorSpy.mockRestore();
    vi.restoreAllMocks();
    document.body.innerHTML = '';
  });

  // Accessible name: title prop

  it('renders an h2 heading when title is provided', async () => {
    await mountVue(() => h(Dialog, { open: true, onClose: noop, title: 'Confirm deletion' }, () => h('p', 'Are you sure?')));

    expect(screen.getByRole('heading', { level: 2, name: 'Confirm deletion' })).toBeInTheDocument();
  });

  it('wires aria-labelledby on the dialog to the generated title id', async () => {
    await mountVue(() => h(Dialog, { open: true, onClose: noop, title: 'Confirm deletion' }, () => h('p', 'Are you sure?')));

    const labelledBy = screen.getByRole('dialog').getAttribute('aria-labelledby');
    expect(document.getElementById(labelledBy as string)).toHaveTextContent('Confirm deletion');
  });

  // Accessible name: aria-labelledby prop

  it('uses the provided aria-labelledby value when title is absent', async () => {
    await mountVue(() => [
      h('h2', { id: 'external-heading' }, 'External heading'),
      h(Dialog, { open: true, onClose: noop, 'aria-labelledby': 'external-heading' }, () => h('p', 'Content')),
    ]);

    expect(screen.getByRole('dialog')).toHaveAttribute('aria-labelledby', 'external-heading');
  });

  // Description wiring

  it('renders description and wires aria-describedby when description is set', async () => {
    await mountVue(() =>
      h(Dialog, { open: true, onClose: noop, title: 'Settings', description: 'Adjust your preferences below.' }, () =>
        h('p', 'Content'),
      ),
    );

    const describedBy = screen.getByRole('dialog').getAttribute('aria-describedby');
    expect(document.getElementById(describedBy as string)).toHaveTextContent('Adjust your preferences below.');
  });

  it('does not set aria-describedby when description is absent', async () => {
    await mountVue(() => h(Dialog, { open: true, onClose: noop, title: 'Settings' }, () => h('p', 'Content')));

    expect(screen.getByRole('dialog')).not.toHaveAttribute('aria-describedby');
  });

  // ARIA attributes

  // showModal() makes the dialog modal for assistive technology; a second
  // aria-modal only goes stale when the dialog is not open as a modal.
  it('leaves aria-modal to the native modal dialog', async () => {
    await mountVue(() => h(Dialog, { open: true, onClose: noop, title: 'Modal' }, () => h('p', 'Content')));

    expect(screen.getByRole('dialog')).not.toHaveAttribute('aria-modal');
  });

  it('passes open to the element as an attribute', async () => {
    await mountVue(() => h(Dialog, { open: true, onClose: noop, title: 'Host' }, () => h('p', 'Content')));

    expect(document.querySelector('artui-dialog')).toHaveAttribute('open');
  });

  // Open / close lifecycle

  // The <dialog> stays in the DOM while closed, so dialog.close() runs
  // before any unmount and no screen reader is left stranded in modal mode.
  it('keeps a closed dialog in the DOM without the open attribute', async () => {
    await mountVue(() => h(Dialog, { open: false, onClose: noop, title: 'Hidden' }, () => h('p', 'Content')));

    expect(document.querySelector('dialog')).not.toHaveAttribute('open');
  });

  it('renders the dialog when open is true', async () => {
    await mountVue(() => h(Dialog, { open: true, onClose: noop, title: 'Visible' }, () => h('p', 'Content')));

    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('calls the close listener when the close button is clicked', async () => {
    const user = userEvent.setup();
    const handleClose = vi.fn();
    await mountVue(() => h(Dialog, { open: true, onClose: handleClose, title: 'Close test' }, () => h('p', 'Content')));

    await user.click(screen.getByRole('button', { name: 'Close' }));

    expect(handleClose).toHaveBeenCalledOnce();
  });

  it('calls the close listener when Escape is pressed', async () => {
    const handleClose = vi.fn();
    await mountVue(() => h(Dialog, { open: true, onClose: handleClose, title: 'Escape test' }, () => h('p', 'Content')));

    pressEscape(screen.getByRole<HTMLDialogElement>('dialog'));

    expect(handleClose).toHaveBeenCalledOnce();
  });

  it('calls the close listener when the backdrop is clicked and closeOnBackdropClick is true', async () => {
    const handleClose = vi.fn();
    await mountVue(() =>
      h(Dialog, { open: true, onClose: handleClose, title: 'Backdrop test', closeOnBackdropClick: true }, () =>
        h('p', 'Content'),
      ),
    );

    clickBackdrop(screen.getByRole('dialog'));

    expect(handleClose).toHaveBeenCalledOnce();
  });

  it('marks the host as a drawer', async () => {
    mountVue(() => h(Dialog, { drawer: true, open: false, onClose: noop, title: 'Drawer test' }, actionButton));
    await flush();
    expect(document.querySelector('artui-dialog')).toHaveAttribute('drawer', '');
  });

  it('closes on a backdrop click when closeOnBackdropClick is left out', async () => {
    const handleClose = vi.fn();
    await mountVue(() => h(Dialog, { open: true, onClose: handleClose, title: 'Backdrop default' }, () => h('p', 'Content')));

    clickBackdrop(screen.getByRole('dialog'));

    expect(handleClose).toHaveBeenCalledOnce();
  });

  it('does not call the close listener when the backdrop is clicked and closeOnBackdropClick is false', async () => {
    const handleClose = vi.fn();
    await mountVue(() =>
      h(Dialog, { open: true, onClose: handleClose, title: 'Backdrop disabled', closeOnBackdropClick: false }, () =>
        h('p', 'Content'),
      ),
    );

    clickBackdrop(screen.getByRole('dialog'));

    expect(handleClose).not.toHaveBeenCalled();
  });

  // Close button

  it('renders a close button with aria-label=Close', async () => {
    await mountVue(() => h(Dialog, { open: true, onClose: noop, title: 'Close button' }, () => h('p', 'Content')));

    expect(screen.getByRole('button', { name: 'Close' })).toBeInTheDocument();
  });

  it('close button has an SVG icon that is aria-hidden', async () => {
    await mountVue(() => h(Dialog, { open: true, onClose: noop, title: 'Icon test' }, () => h('p', 'Content')));

    const svg = screen.getByRole('button', { name: 'Close' }).querySelector('svg');
    expect(svg).toHaveAttribute('aria-hidden', 'true');
  });

  // Focus management

  it('moves focus to the first focusable child on open', async () => {
    await mountVue(() => h(Dialog, { open: true, onClose: noop, title: 'Focus test' }, actionButton));

    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Action' }));
  });

  // Vue renders `autofocus` as written, so it replaces React's initialFocusRef.
  it('moves focus to the element marked autofocus when it is not the first control', async () => {
    await mountVue(() =>
      h(Dialog, { open: true, onClose: noop, title: 'Initial focus' }, () => [
        h('button', { type: 'button' }, 'Delete'),
        h('button', { type: 'button', autofocus: true }, 'Keep'),
      ]),
    );

    expect(document.activeElement).toHaveTextContent('Keep');
  });

  it('restores focus to the previously focused element on close', async () => {
    const trigger = document.createElement('button');
    trigger.textContent = 'Open dialog';
    document.body.appendChild(trigger);
    trigger.focus();
    const open = ref(true);
    await mountVue(() => h(Dialog, { open: open.value, onClose: noop, title: 'Return focus' }, actionButton));

    open.value = false;
    await flush();

    expect(document.activeElement).toBe(trigger);
  });

  it('opens again after the close listener set open to false', async () => {
    const user = userEvent.setup();
    const Controlled = defineComponent(() => {
      const open = ref(false);
      return () => [
        h(DialogTrigger, { controls: 'again', open: open.value, onClick: () => (open.value = true) }, () => 'Open'),
        h(Dialog, { id: 'again', open: open.value, onClose: () => (open.value = false), title: 'Again' }, actionButton),
      ];
    });
    await mountVue(Controlled);
    await user.click(screen.getByRole('button', { name: 'Open' }));
    await flush();
    await user.click(screen.getByRole('button', { name: 'Close' }));
    await flush();

    await user.click(screen.getByRole('button', { name: 'Open' }));
    await flush();

    expect(screen.getByRole('dialog')).toHaveAttribute('open');
  });

  it('moves focus to returnFocusRef target on close', async () => {
    const user = userEvent.setup();
    const target = document.createElement('button');
    target.textContent = 'Next step';
    document.body.appendChild(target);
    await mountVue(() =>
      h(Dialog, { open: true, onClose: noop, title: 'Return focus', returnFocusRef: target }, actionButton),
    );

    await user.click(screen.getByRole('button', { name: 'Close' }));
    await flush();

    expect(document.activeElement).toBe(target);
  });

  // Runtime reports

  it('reports WCAG 1.3.1 for an open dialog without content', async () => {
    await mountVue(() => h(Dialog, { open: true, onClose: noop, title: 'Empty' }));

    const hit = errorSpy.mock.calls.find((call: unknown[]) => String(call[0]).includes('1.3.1'));
    expect(hit).toBeDefined();
  });

  it('reports WCAG 4.1.2 when aria-labelledby points to a nonexistent element', async () => {
    await mountVue(() => h(Dialog, { open: true, onClose: noop, 'aria-labelledby': 'does-not-exist' }, () => h('p', 'Content')));

    const hit = errorSpy.mock.calls.find((call: unknown[]) => String(call[0]).includes('4.1.2'));
    expect(hit).toBeDefined();
  });

  it('reports WCAG 2.1.1 when no focusable elements are in the dialog body', async () => {
    await mountVue(() => h(Dialog, { open: true, onClose: noop, title: 'No focusable' }, () => h('p', 'Just text, no buttons')));

    const hit = errorSpy.mock.calls.find((call: unknown[]) => String(call[0]).includes('2.1.1'));
    expect(hit).toBeDefined();
  });

  // Attributes

  it('appends a custom class to the dialog element', async () => {
    await mountVue(() => h(Dialog, { open: true, onClose: noop, title: 'Styled', class: 'my-dialog' }, () => h('p', 'Content')));

    expect(screen.getByRole('dialog')).toHaveClass('my-dialog');
  });

  it('always includes the artui-dialog base class', async () => {
    await mountVue(() => h(Dialog, { open: true, onClose: noop, title: 'Base class' }, () => h('p', 'Content')));

    expect(screen.getByRole('dialog')).toHaveClass('artui-dialog');
  });

  it('applies the provided id to the <dialog> element', async () => {
    await mountVue(() => h(Dialog, { open: true, onClose: noop, title: 'Id test', id: 'my-dialog' }, () => h('p', 'Content')));

    expect(screen.getByRole('dialog')).toHaveAttribute('id', 'my-dialog');
  });

  it('mounts without a Vue warning', async () => {
    const { warnings } = await mountVue(() => h(Dialog, { open: true, onClose: noop, title: 'Warnings' }, actionButton));

    expect(warnings).toEqual([]);
  });
});

describe('Dialog with alert (Vue)', () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;

  function alertDialog(onClose: () => void = noop) {
    return () =>
      h(
        Dialog,
        {
          alert: true,
          id: 'delete-project',
          open: true,
          onClose,
          title: 'Delete project?',
          description: 'Its files are removed for good.',
          cancelLabel: 'Keep project',
        },
        () => h('button', { type: 'button' }, 'Delete'),
      );
  }

  beforeEach(() => {
    installPlatformShims();
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    errorSpy.mockRestore();
    document.body.innerHTML = '';
  });

  it('renders the dialog with the alertdialog role', async () => {
    await mountVue(alertDialog());

    expect(screen.getByRole('alertdialog')).toBeInTheDocument();
  });

  it('describes the dialog with the description', async () => {
    await mountVue(alertDialog());

    expect(screen.getByRole('alertdialog')).toHaveAccessibleDescription('Its files are removed for good.');
  });

  it('renders no close button', async () => {
    await mountVue(alertDialog());

    expect(screen.queryByRole('button', { name: 'Close' })).toBeNull();
  });

  it('moves focus to the cancel button, after an action before it', async () => {
    await mountVue(alertDialog());

    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Keep project' }));
  });

  it('calls the close listener when the cancel button is clicked', async () => {
    const user = userEvent.setup();
    const handleClose = vi.fn();
    await mountVue(alertDialog(handleClose));

    await user.click(screen.getByRole('button', { name: 'Keep project' }));

    expect(handleClose).toHaveBeenCalledOnce();
  });

  it('does not call the close listener when the backdrop is clicked', async () => {
    const handleClose = vi.fn();
    await mountVue(alertDialog(handleClose));

    clickBackdrop(screen.getByRole('alertdialog'));

    expect(handleClose).not.toHaveBeenCalled();
  });

  it('reports no misuse', async () => {
    await mountVue(alertDialog());

    expect(errorSpy).not.toHaveBeenCalled();
  });

  it('mounts without a Vue warning', async () => {
    const { warnings } = await mountVue(alertDialog());

    expect(warnings).toEqual([]);
  });

  it('hydrates an open alert dialog without a mismatch', async () => {
    const { warnings } = await hydrateVue(alertDialog());

    expect(warnings).toEqual([]);
  });
});

describe('DialogTrigger (Vue)', () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    installPlatformShims();
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    errorSpy.mockRestore();
    vi.restoreAllMocks();
    document.body.innerHTML = '';
  });

  // ARIA attributes

  it('has aria-haspopup="dialog"', async () => {
    await mountVue(() => h(DialogTrigger, { controls: 'my-dialog', open: false }, () => 'Open'));

    expect(screen.getByRole('button', { name: 'Open' })).toHaveAttribute('aria-haspopup', 'dialog');
  });

  it('sets aria-controls to the provided controls id', async () => {
    await mountVue(() => h(DialogTrigger, { controls: 'my-dialog', open: false }, () => 'Open'));

    expect(screen.getByRole('button', { name: 'Open' })).toHaveAttribute('aria-controls', 'my-dialog');
  });

  it('has aria-expanded="false" when open is false', async () => {
    await mountVue(() => h(DialogTrigger, { controls: 'my-dialog', open: false }, () => 'Open'));

    expect(screen.getByRole('button', { name: 'Open' })).toHaveAttribute('aria-expanded', 'false');
  });

  it('has aria-expanded="true" when open is true', async () => {
    await mountVue(() => h(DialogTrigger, { controls: 'my-dialog', open: true }, () => 'Open'));

    expect(screen.getByRole('button', { name: 'Open' })).toHaveAttribute('aria-expanded', 'true');
  });

  it('updates aria-expanded when open toggles from false to true', async () => {
    const open = ref(false);
    await mountVue(() => h(DialogTrigger, { controls: 'my-dialog', open: open.value }, () => 'Open'));

    open.value = true;
    await flush();

    expect(screen.getByRole('button', { name: 'Open' })).toHaveAttribute('aria-expanded', 'true');
  });

  it('updates aria-expanded when open toggles from true to false', async () => {
    const open = ref(true);
    await mountVue(() => h(DialogTrigger, { controls: 'my-dialog', open: open.value }, () => 'Open'));

    open.value = false;
    await flush();

    expect(screen.getByRole('button', { name: 'Open' })).toHaveAttribute('aria-expanded', 'false');
  });

  // Native button behaviour

  it('has type="button" to prevent accidental form submission', async () => {
    await mountVue(() => h(DialogTrigger, { controls: 'my-dialog', open: false }, () => 'Open'));

    expect(screen.getByRole('button', { name: 'Open' })).toHaveAttribute('type', 'button');
  });

  it('keeps type="button" when a type is passed anyway', async () => {
    await mountVue(() => h(DialogTrigger, { controls: 'my-dialog', open: false, type: 'submit' as never }, () => 'Open'));

    expect(screen.getByRole('button', { name: 'Open' })).toHaveAttribute('type', 'button');
  });

  it('calls the click listener when clicked', async () => {
    const user = userEvent.setup();
    const handleClick = vi.fn();
    await mountVue(() => h(DialogTrigger, { controls: 'my-dialog', open: false, onClick: handleClick }, () => 'Open'));

    await user.click(screen.getByRole('button', { name: 'Open' }));

    expect(handleClick).toHaveBeenCalledOnce();
  });

  it('takes its name from aria-label', async () => {
    await mountVue(() => h(DialogTrigger, { controls: 'my-dialog', open: false, 'aria-label': 'Delete item' }));

    expect(screen.getByRole('button', { name: 'Delete item' })).toBeInTheDocument();
  });

  // aria-controls and dialog id wiring

  it('aria-controls matches the id on the Dialog element', async () => {
    await mountVue(() => [
      h(DialogTrigger, { controls: 'wired-dialog', open: false }, () => 'Open'),
      h(Dialog, { open: false, onClose: noop, title: 'Wired', id: 'wired-dialog' }, actionButton),
    ]);

    const controlsId = screen.getByRole('button', { name: 'Open' }).getAttribute('aria-controls');
    expect(document.getElementById(controlsId as string)).not.toBeNull();
  });

  it('applies class to the button element', async () => {
    await mountVue(() => h(DialogTrigger, { controls: 'my-dialog', open: false, class: 'custom-trigger' }, () => 'Open'));

    expect(screen.getByRole('button', { name: 'Open' })).toHaveClass('custom-trigger');
  });

  // React forwards a ref to the button; in Vue the button is the root, so it is $el.
  it('exposes the button as $el', async () => {
    const trigger = ref<ComponentPublicInstance | null>(null);
    await mountVue(() => h(DialogTrigger, { ref: trigger, controls: 'my-dialog', open: false }, () => 'Open'));

    expect(trigger.value?.$el).toBeInstanceOf(HTMLButtonElement);
  });

  // Dev guard: controls not resolving

  it('logs a WCAG 4.1.2 console.error when controls does not resolve to a DOM element', async () => {
    await mountVue(() => h(DialogTrigger, { controls: 'does-not-exist', open: false }, () => 'Open'));

    const hit = errorSpy.mock.calls.find((call: unknown[]) => String(call[0]).includes('4.1.2'));
    expect(hit).toBeDefined();
  });

  it('does not log a console.error when controls resolves to the Dialog element', async () => {
    await mountVue(() => [
      h(DialogTrigger, { controls: 'resolves-dialog', open: false }, () => 'Open'),
      h(Dialog, { open: false, onClose: noop, title: 'Resolves', id: 'resolves-dialog' }, actionButton),
    ]);

    const hit = errorSpy.mock.calls.find((call: unknown[]) => String(call[0]).startsWith('[artui] <button> [WCAG 4.1.2]'));
    expect(hit).toBeUndefined();
  });

  it('opens its dialog with a show-modal command', async () => {
    await mountVue(() => h(DialogTrigger, { controls: 'my-dialog', open: false }, () => 'Open'));

    expect(screen.getByRole('button', { name: 'Open' })).toHaveAttribute('command', 'show-modal');
  });

  it('points the command at the controlled dialog', async () => {
    await mountVue(() => h(DialogTrigger, { controls: 'my-dialog', open: false }, () => 'Open'));

    expect(screen.getByRole('button', { name: 'Open' })).toHaveAttribute('commandfor', 'my-dialog');
  });

  it('opens the Dialog when clicked', async () => {
    const user = userEvent.setup();
    await mountVue(() => [
      h(DialogTrigger, { controls: 'clicked-dialog', open: false }, () => 'Open'),
      h(Dialog, { open: false, onClose: noop, title: 'Clicked', id: 'clicked-dialog' }, actionButton),
    ]);

    await user.click(screen.getByRole('button', { name: 'Open' }));
    await flush();

    expect(screen.getByRole('dialog')).toHaveAttribute('open');
  });
});

describe('server rendering (Vue)', () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;

  function page(open: boolean) {
    return () => [
      h(DialogTrigger, { controls: 'confirm', open }, () => 'Delete item'),
      h(
        Dialog,
        { id: 'confirm', open, onClose: noop, title: 'Confirm deletion', description: 'This cannot be undone.' },
        () => h('button', { type: 'button' }, 'Delete'),
      ),
    ];
  }

  beforeEach(() => {
    installPlatformShims();
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    errorSpy.mockRestore();
    document.body.innerHTML = '';
  });

  // The same string as dialog.vue.server.test.ts, which renders the SSR build.
  it('renders the server HTML that the SSR build renders', async () => {
    const html = await renderVueToString(page(false));

    expect(html).toBe(
      '<!--[--><button type="button" aria-haspopup="dialog" aria-expanded="false" aria-controls="confirm" commandfor="confirm" command="show-modal"><!--[-->Delete item<!--]--></button>' +
        '<artui-dialog><dialog id="confirm" class="artui-dialog" aria-labelledby="v-0-title" aria-describedby="v-0-description" closedby="any">' +
        '<h2 id="v-0-title" class="artui-dialog-title">Confirm deletion</h2>' +
        '<p id="v-0-description" class="artui-dialog-description" data-artui-description>This cannot be undone.</p>' +
        '<button type="button" class="artui-dialog-close" aria-label="Close" commandfor="confirm" command="close">' +
        '<svg aria-hidden="true" focusable="false" width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
        '<line x1="4" y1="4" x2="16" y2="16"></line><line x1="16" y1="4" x2="4" y2="16"></line></svg></button>' +
        '<div class="artui-dialog-body"><!--[--><button type="button">Delete</button><!--]--></div></dialog></artui-dialog><!--]-->',
    );
  });

  it("renders the trigger's show-modal command into the server HTML", async () => {
    const html = await renderVueToString(page(false));

    expect(parse(html).querySelector('button[command="show-modal"]')?.getAttribute('commandfor')).toBe('confirm');
  });

  it('renders the close command into the server HTML', async () => {
    const html = await renderVueToString(page(false));

    expect(parse(html).querySelector('artui-dialog > dialog > button[command="close"]')?.getAttribute('commandfor')).toBe(
      'confirm',
    );
  });

  it('renders the dialog title into the server HTML', async () => {
    const html = await renderVueToString(page(false));

    expect(parse(html).querySelector('artui-dialog > dialog > h2')?.textContent).toBe('Confirm deletion');
  });

  it('hydrates a closed dialog without a mismatch', async () => {
    const { warnings } = await hydrateVue(page(false));

    expect(warnings).toEqual([]);
  });

  it('hydrates an open dialog without a mismatch', async () => {
    const { warnings } = await hydrateVue(page(true));

    expect(warnings).toEqual([]);
  });

  it('hydrates an open dialog without a console error', async () => {
    await hydrateVue(page(true));

    expect(errorSpy).not.toHaveBeenCalled();
  });

  it('calls the close listener after hydration when the close button is clicked', async () => {
    const user = userEvent.setup();
    const handleClose = vi.fn();
    await hydrateVue(() =>
      h(Dialog, { id: 'confirm', open: true, onClose: handleClose, title: 'Confirm deletion' }, actionButton),
    );

    await user.click(screen.getByRole('button', { name: 'Close' }));

    expect(handleClose).toHaveBeenCalledOnce();
  });
});

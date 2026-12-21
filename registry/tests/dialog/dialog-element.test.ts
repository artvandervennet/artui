import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import '../../components/dialog/dialog-element';
import { flush, mount } from '../helpers';
import { installPlatformShims } from '../platform-shims';

const ERROR = 'data-artui-error';
const CLOSE = '<button type="button" id="close" commandfor="d1" command="close" aria-label="Close">×</button>';
const BODY = '<input id="name" aria-label="Name"><button type="button" id="save">Save</button>';
// jsdom lays nothing out, so every box is 0×0 at the origin: (10, 10) is outside it.
const OUTSIDE = { clientX: 10, clientY: 10 };
const INSIDE = { clientX: 0, clientY: 0 };

interface PageParts {
  host?: string;
  dialog?: string;
  head?: string;
  close?: string;
  body?: string;
  trigger?: string;
}

function page({
  host = '',
  dialog = '',
  head = '<h2>Settings</h2><p data-artui-description>Change how the app looks.</p>',
  close = CLOSE,
  body = BODY,
  trigger = 'Open settings',
}: PageParts = {}): string {
  return `
    <button type="button" id="trigger" commandfor="d1" command="show-modal">${trigger}</button>
    <button type="button" id="outside">Elsewhere</button>
    <artui-dialog ${host}><dialog id="d1" ${dialog}>${head}${close}${body}</dialog></artui-dialog>`;
}

function getDialog(): HTMLDialogElement {
  return document.getElementById('d1') as HTMLDialogElement;
}

function getButton(id: string): HTMLButtonElement {
  return document.getElementById(id) as HTMLButtonElement;
}

function pointer(target: Element, type: string, position: { clientX: number; clientY: number }): void {
  target.dispatchEvent(new PointerEvent(type, { bubbles: true, ...position }));
}

async function openWithTrigger(): Promise<void> {
  getButton('trigger').click();
  await flush();
}

/** Whether the next `command` event at `dialog` was cancelled, read after the host's handler ran. */
function recordCancel(dialog: HTMLDialogElement): () => boolean | null {
  let isCancelled: boolean | null = null;
  dialog.addEventListener('command', (event) => {
    isCancelled = event.defaultPrevented;
  });
  return () => isCancelled;
}

describe('<artui-dialog>', () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    installPlatformShims();
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    errorSpy.mockRestore();
    document.body.innerHTML = '';
  });

  describe('naming the dialog', () => {
    it('points aria-labelledby at the heading', async () => {
      await mount(page(), 'artui-dialog');

      const labelledBy = getDialog().getAttribute('aria-labelledby') ?? '';

      expect(document.getElementById(labelledBy)).toHaveTextContent('Settings');
    });

    it('keeps an aria-labelledby the page set', async () => {
      await mount(`<h2 id="outer">Account</h2>${page({ dialog: 'aria-labelledby="outer"' })}`, 'artui-dialog');

      expect(getDialog()).toHaveAttribute('aria-labelledby', 'outer');
    });

    it('follows the heading when it is replaced', async () => {
      await mount(page(), 'artui-dialog');

      getDialog().querySelector('h2')?.replaceWith(Object.assign(document.createElement('h2'), { id: 'new-title', textContent: 'Profile' }));
      await flush();

      expect(getDialog()).toHaveAttribute('aria-labelledby', 'new-title');
    });

    it('points aria-describedby at the description', async () => {
      await mount(page(), 'artui-dialog');

      const describedBy = getDialog().getAttribute('aria-describedby') ?? '';

      expect(document.getElementById(describedBy)).toHaveTextContent('Change how the app looks.');
    });

    it('leaves aria-describedby off without a description', async () => {
      await mount(page({ head: '<h2>Settings</h2>' }), 'artui-dialog');

      expect(getDialog()).not.toHaveAttribute('aria-describedby');
    });
  });

  describe('opening and closing', () => {
    it('stays closed by default', async () => {
      await mount(page(), 'artui-dialog');

      expect(getDialog()).not.toHaveAttribute('open');
    });

    it('opens when it is mounted with open', async () => {
      await mount(page({ host: 'open' }), 'artui-dialog');

      expect(getDialog()).toHaveAttribute('open');
    });

    it('opens when the host gets open', async () => {
      const host = await mount(page(), 'artui-dialog');

      host.setAttribute('open', '');
      await flush();

      expect(getDialog()).toHaveAttribute('open');
    });

    it('closes when the host loses open', async () => {
      const host = await mount(page({ host: 'open' }), 'artui-dialog');

      host.removeAttribute('open');
      await flush();

      expect(getDialog()).not.toHaveAttribute('open');
    });

    it('stays open when a trigger opened it without the host attribute', async () => {
      await mount(page(), 'artui-dialog');

      await openWithTrigger();

      expect(getDialog()).toHaveAttribute('open');
    });

    it('stays closed when the user closes it while the host still says open', async () => {
      await mount(page({ host: 'open' }), 'artui-dialog');

      getButton('close').click();
      await flush();

      expect(getDialog()).not.toHaveAttribute('open');
    });
  });

  // A framework click handler (Vue's @click="open = true", React's onClick)
  // can open or close the dialog before the button's command runs. Chrome
  // warns about a command that finds the dialog already in that state.
  describe('commands that would change nothing', () => {
    it('cancels a show-modal command for a dialog that is already open', async () => {
      await mount(page({ host: 'open' }), 'artui-dialog');
      const isCancelled = recordCancel(getDialog());

      getButton('trigger').click();

      expect(isCancelled()).toBe(true);
    });

    it('cancels a close command for a dialog that is already closed', async () => {
      await mount(page(), 'artui-dialog');
      const isCancelled = recordCancel(getDialog());

      getButton('close').click();

      expect(isCancelled()).toBe(true);
    });

    it('cancels a request-close command for a dialog that is already closed', async () => {
      await mount(page({ close: CLOSE.replace('command="close"', 'command="request-close"') }), 'artui-dialog');
      const isCancelled = recordCancel(getDialog());

      getButton('close').click();

      expect(isCancelled()).toBe(true);
    });

    it('lets a show-modal command open a closed dialog', async () => {
      await mount(page(), 'artui-dialog');
      const isCancelled = recordCancel(getDialog());

      getButton('trigger').click();

      expect(isCancelled()).toBe(false);
    });

    it('returns focus to a trigger whose own click handler opened the dialog first', async () => {
      const host = await mount(page(), 'artui-dialog');
      host.setAttribute('open', '');
      await flush();
      getButton('trigger').click();

      getButton('close').click();
      await flush();

      expect(document.activeElement).toBe(getButton('trigger'));
    });
  });

  describe('backdrop', () => {
    it('allows light dismiss by default', async () => {
      await mount(page(), 'artui-dialog');

      expect(getDialog()).toHaveAttribute('closedby', 'any');
    });

    it('leaves only Escape when close-on-backdrop is false', async () => {
      await mount(page({ host: 'close-on-backdrop="false"' }), 'artui-dialog');

      expect(getDialog()).toHaveAttribute('closedby', 'closerequest');
    });

    it('keeps a closedby the page set', async () => {
      await mount(page({ dialog: 'closedby="none"' }), 'artui-dialog');

      expect(getDialog()).toHaveAttribute('closedby', 'none');
    });

    it('closes on a press and release on the backdrop', async () => {
      await mount(page({ host: 'open' }), 'artui-dialog');

      pointer(getDialog(), 'pointerdown', OUTSIDE);
      pointer(getDialog(), 'pointerup', OUTSIDE);

      expect(getDialog()).not.toHaveAttribute('open');
    });

    it('stays open when a press inside ends on the backdrop', async () => {
      await mount(page({ host: 'open' }), 'artui-dialog');

      pointer(getDialog(), 'pointerdown', INSIDE);
      pointer(getDialog(), 'pointerup', OUTSIDE);

      expect(getDialog()).toHaveAttribute('open');
    });

    it('stays open on a press on its content', async () => {
      await mount(page({ host: 'open' }), 'artui-dialog');

      pointer(getButton('save'), 'pointerdown', OUTSIDE);
      pointer(getButton('save'), 'pointerup', OUTSIDE);

      expect(getDialog()).toHaveAttribute('open');
    });

    it('stays open on the backdrop when close-on-backdrop is false', async () => {
      await mount(page({ host: 'open close-on-backdrop="false"' }), 'artui-dialog');

      pointer(getDialog(), 'pointerdown', OUTSIDE);
      pointer(getDialog(), 'pointerup', OUTSIDE);

      expect(getDialog()).toHaveAttribute('open');
    });
  });

  describe('focus', () => {
    it('moves focus to the first control after the close button', async () => {
      await mount(page(), 'artui-dialog');

      await openWithTrigger();

      expect(document.activeElement).toBe(document.getElementById('name'));
    });

    it('moves focus to an autofocus control first', async () => {
      await mount(page({ body: '<input aria-label="Name"><button type="button" id="save" autofocus>Save</button>' }), 'artui-dialog');

      await openWithTrigger();

      expect(document.activeElement).toBe(getButton('save'));
    });

    it('moves focus to the close button when nothing else can take it', async () => {
      await mount(page({ body: '<p>Saved.</p>' }), 'artui-dialog');

      await openWithTrigger();

      expect(document.activeElement).toBe(getButton('close'));
    });

    it('returns focus to the trigger that opened it, even when the click did not focus it', async () => {
      await mount(page(), 'artui-dialog');
      await openWithTrigger();

      getButton('close').click();
      await flush();

      expect(document.activeElement).toBe(getButton('trigger'));
    });

    it('returns focus to the element focused before the host opened it', async () => {
      const host = await mount(page(), 'artui-dialog');
      getButton('outside').focus();
      host.setAttribute('open', '');
      await flush();

      host.removeAttribute('open');
      await flush();

      expect(document.activeElement).toBe(getButton('outside'));
    });

    it('leaves focus where the page moved it on close', async () => {
      await mount(page(), 'artui-dialog');
      await openWithTrigger();

      getButton('outside').focus();
      getDialog().close();
      await flush();

      expect(document.activeElement).toBe(getButton('outside'));
    });
  });

  describe('triggers', () => {
    it('marks a trigger as opening a dialog', async () => {
      await mount(page(), 'artui-dialog');

      expect(getButton('trigger')).toHaveAttribute('aria-haspopup', 'dialog');
    });

    it('marks a trigger collapsed while the dialog is closed', async () => {
      await mount(page(), 'artui-dialog');

      expect(getButton('trigger')).toHaveAttribute('aria-expanded', 'false');
    });

    it('marks a trigger expanded while the dialog is open', async () => {
      await mount(page(), 'artui-dialog');

      await openWithTrigger();

      expect(getButton('trigger')).toHaveAttribute('aria-expanded', 'true');
    });

    it('marks a trigger collapsed again after the dialog closes', async () => {
      await mount(page(), 'artui-dialog');
      await openWithTrigger();

      getButton('close').click();
      await flush();

      expect(getButton('trigger')).toHaveAttribute('aria-expanded', 'false');
    });

    it('leaves a button for another dialog alone', async () => {
      await mount(`<button type="button" id="other" commandfor="d2" command="show-modal">Other</button>${page()}`, 'artui-dialog');

      expect(getButton('other')).not.toHaveAttribute('aria-expanded');
    });
  });

  describe('misuse in development', () => {
    it('accepts a complete dialog', async () => {
      const host = await mount(page({ host: 'open' }), 'artui-dialog');

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('accepts an aria-labelledby the page set', async () => {
      const host = await mount(`<h2 id="outer">Account</h2>${page({ dialog: 'aria-labelledby="outer"' })}`, 'artui-dialog');

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('accepts a <form method="dialog"> button as the close button', async () => {
      const host = await mount(page({ close: '', body: `${BODY}<form method="dialog"><button>Cancel</button></form>` }), 'artui-dialog');

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('reports a host without a <dialog>', async () => {
      const host = await mount('<artui-dialog></artui-dialog>', 'artui-dialog');

      expect(host).toHaveAttribute(ERROR, 'Put a <dialog> directly inside <artui-dialog>.');
    });

    it('reports a dialog without a heading or aria-labelledby', async () => {
      const host = await mount(page({ head: '' }), 'artui-dialog');

      expect(host).toHaveAttribute(ERROR, 'The dialog has no title. Add a heading inside the <dialog>, or point aria-labelledby at its title.');
    });

    it('reports an aria-labelledby that resolves to nothing', async () => {
      const host = await mount(page({ dialog: 'aria-labelledby="missing"' }), 'artui-dialog');

      expect(host).toHaveAttribute(ERROR, 'The dialog has aria-labelledby="missing", but no element has that id. Use the id of the element that holds its name.');
    });

    it('reports an empty heading', async () => {
      const host = await mount(page({ head: '<h2> </h2>' }), 'artui-dialog');

      expect(host).toHaveAttribute(ERROR, 'The dialog is named "" by its aria-labelledby target, which says nothing. Write a name that says what it is for.');
    });

    it('reports a placeholder heading', async () => {
      const host = await mount(page({ head: '<h2>Icon</h2>' }), 'artui-dialog');

      expect(host).toHaveAttribute(ERROR, 'The dialog is named "Icon" by its aria-labelledby target, which says nothing. Write a name that says what it is for.');
    });

    it('reports an empty description', async () => {
      const host = await mount(page({ head: '<h2>Settings</h2><p data-artui-description></p>' }), 'artui-dialog');

      expect(host).toHaveAttribute(ERROR, 'The description says nothing. Write it, or remove data-artui-description.');
    });

    it('reports a dialog without a close button', async () => {
      const host = await mount(page({ close: '' }), 'artui-dialog');

      expect(host).toHaveAttribute(
        ERROR,
        'The dialog has no close button. Add <button type="button" commandfor="d1" command="close" aria-label="Close"> inside it, with commandfor set to the dialog\'s id.',
      );
    });

    it('reports a close button that closes another dialog', async () => {
      const host = await mount(page({ close: '<button type="button" commandfor="d2" command="close" aria-label="Close">×</button>' }), 'artui-dialog');

      expect(host).toHaveAttribute(
        ERROR,
        'The dialog has no close button. Add <button type="button" commandfor="d1" command="close" aria-label="Close"> inside it, with commandfor set to the dialog\'s id.',
      );
    });

    it('reports a trigger without a name', async () => {
      const host = await mount(page({ trigger: '' }), 'artui-dialog');

      expect(host).toHaveAttribute(ERROR, 'A button that opens the dialog has no accessible name. Add text, aria-label or aria-labelledby.');
    });

    it('reports an open dialog without content', async () => {
      const host = await mount(page({ host: 'open', body: '<div></div>' }), 'artui-dialog');

      expect(host).toHaveAttribute(ERROR, 'The dialog has no content. Add what it is about after the close button.');
    });

    it('reports an open dialog where only the close button can take focus', async () => {
      const host = await mount(page({ host: 'open', body: '<p>Saved.</p>' }), 'artui-dialog');

      expect(host).toHaveAttribute(ERROR, 'Only the close button can take focus. Add the control the dialog is for, such as a button.');
    });

    it('leaves the content of a closed dialog unchecked', async () => {
      const host = await mount(page({ body: '' }), 'artui-dialog');

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('logs the WCAG criterion', async () => {
      await mount(page({ head: '' }), 'artui-dialog');

      expect(errorSpy).toHaveBeenCalledWith(
        '[artui] <artui-dialog> [WCAG 4.1.2]: The dialog has no title. Add a heading inside the <dialog>, or point aria-labelledby at its title.',
      );
    });

    it('clears the report once a heading is added', async () => {
      const host = await mount(page({ head: '' }), 'artui-dialog');

      getDialog().prepend(Object.assign(document.createElement('h2'), { textContent: 'Settings' }));
      await flush();

      expect(host).not.toHaveAttribute(ERROR);
    });
  });

  describe('alert', () => {
    const ALERT_HEAD = '<h2>Delete project?</h2><p data-artui-description>Its files are removed for good.</p>';
    const ACTIONS =
      '<form method="dialog"><button id="delete" value="delete">Delete</button><button id="cancel" value="cancel" data-artui-cancel>Keep project</button></form>';

    function alertPage(parts: PageParts = {}): string {
      return page({ head: ALERT_HEAD, close: '', body: ACTIONS, ...parts, host: `alert ${parts.host ?? ''}` });
    }

    it('gives the dialog the alertdialog role', async () => {
      await mount(alertPage(), 'artui-dialog');

      expect(getDialog()).toHaveAttribute('role', 'alertdialog');
    });

    it('leaves the role to the <dialog> without alert', async () => {
      await mount(page(), 'artui-dialog');

      expect(getDialog()).not.toHaveAttribute('role');
    });

    it('takes the role away again when alert is removed', async () => {
      const host = await mount(alertPage(), 'artui-dialog');

      host.removeAttribute('alert');
      await flush();

      expect(getDialog()).not.toHaveAttribute('role');
    });

    it('leaves only Escape and its buttons to close it', async () => {
      await mount(alertPage(), 'artui-dialog');

      expect(getDialog()).toHaveAttribute('closedby', 'closerequest');
    });

    it('stays open on a backdrop press', async () => {
      await mount(alertPage({ host: 'open' }), 'artui-dialog');

      pointer(getDialog(), 'pointerdown', OUTSIDE);
      pointer(getDialog(), 'pointerup', OUTSIDE);

      expect(getDialog()).toHaveAttribute('open');
    });

    it('closes on a backdrop press again when alert is removed', async () => {
      const host = await mount(alertPage({ host: 'open' }), 'artui-dialog');
      host.removeAttribute('alert');
      await flush();

      pointer(getDialog(), 'pointerdown', OUTSIDE);
      pointer(getDialog(), 'pointerup', OUTSIDE);

      expect(getDialog()).not.toHaveAttribute('open');
    });

    it('moves focus to the cancel button, even when an action comes before it', async () => {
      await mount(alertPage(), 'artui-dialog');

      await openWithTrigger();

      expect(document.activeElement).toBe(getButton('cancel'));
    });

    it('moves focus to the cancel button over an autofocus action', async () => {
      await mount(alertPage({ body: ACTIONS.replace('value="delete"', 'value="delete" autofocus') }), 'artui-dialog');

      await openWithTrigger();

      expect(document.activeElement).toBe(getButton('cancel'));
    });

    it('accepts a complete open alert dialog', async () => {
      const host = await mount(alertPage({ host: 'open' }), 'artui-dialog');

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('accepts a lone cancel button that closes it with a command', async () => {
      const host = await mount(
        alertPage({ host: 'open', body: '<button type="button" commandfor="d1" command="close" data-artui-cancel>OK</button>' }),
        'artui-dialog',
      );

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('accepts an aria-describedby the page set', async () => {
      const host = await mount(
        `<p id="outer">Its files are removed for good.</p>${alertPage({ head: '<h2>Delete project?</h2>', dialog: 'aria-describedby="outer"' })}`,
        'artui-dialog',
      );

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('reports an alert dialog without a description', async () => {
      const host = await mount(alertPage({ head: '<h2>Delete project?</h2>' }), 'artui-dialog');

      expect(host).toHaveAttribute(
        ERROR,
        'An alert dialog needs a description. Add a <p data-artui-description> that says what will happen.',
      );
    });

    it('logs the WCAG criterion of a missing description', async () => {
      await mount(alertPage({ head: '<h2>Delete project?</h2>' }), 'artui-dialog');

      expect(errorSpy).toHaveBeenCalledWith(
        '[artui] <artui-dialog> [WCAG 1.3.1]: An alert dialog needs a description. Add a <p data-artui-description> that says what will happen.',
      );
    });

    it('reports an aria-describedby that resolves to nothing', async () => {
      const host = await mount(
        alertPage({ head: '<h2>Delete project?</h2>', dialog: 'aria-describedby="missing"' }),
        'artui-dialog',
      );

      expect(host).toHaveAttribute(
        ERROR,
        'The dialog has aria-describedby="missing", but no element has that id. Use the id of the element that says what will happen.',
      );
    });

    it('reports an alert dialog without a cancel button', async () => {
      const host = await mount(alertPage({ body: ACTIONS.replace(' data-artui-cancel', '') }), 'artui-dialog');

      expect(host).toHaveAttribute(
        ERROR,
        'An alert dialog needs a cancel button. Put data-artui-cancel on the least destructive action, such as Cancel: focus starts there.',
      );
    });

    it('logs the WCAG criterion of a missing cancel button', async () => {
      await mount(alertPage({ body: ACTIONS.replace(' data-artui-cancel', '') }), 'artui-dialog');

      expect(errorSpy).toHaveBeenCalledWith(
        '[artui] <artui-dialog> [WCAG 2.4.3]: An alert dialog needs a cancel button. Put data-artui-cancel on the least destructive action, such as Cancel: focus starts there.',
      );
    });

    it('reports a cancel mark on something other than a button', async () => {
      const host = await mount(alertPage({ body: `${ACTIONS.replace(' data-artui-cancel', '')}<p data-artui-cancel>Keep</p>` }), 'artui-dialog');

      expect(host).toHaveAttribute(ERROR, 'data-artui-cancel is on a <p>. Put it on the enabled <button> that cancels.');
    });

    it('reports a cancel mark on a disabled button', async () => {
      const host = await mount(alertPage({ body: ACTIONS.replace('data-artui-cancel', 'data-artui-cancel disabled') }), 'artui-dialog');

      expect(host).toHaveAttribute(ERROR, 'data-artui-cancel is on a disabled <button>. Put it on the enabled <button> that cancels.');
    });

    it('reports two cancel marks', async () => {
      const host = await mount(alertPage({ body: ACTIONS.replace('value="delete"', 'value="delete" data-artui-cancel') }), 'artui-dialog');

      expect(host).toHaveAttribute(ERROR, 'More than one element has data-artui-cancel. Mark only the least destructive action.');
    });

    it('reports a backdrop press the page allowed', async () => {
      const host = await mount(alertPage({ dialog: 'closedby="any"' }), 'artui-dialog');

      expect(host).toHaveAttribute(
        ERROR,
        'An alert dialog waits for an answer, so a backdrop press must not close it. Remove closedby="any".',
      );
    });

    it('reports a role the page set', async () => {
      const host = await mount(alertPage({ dialog: 'role="dialog"' }), 'artui-dialog');

      expect(host).toHaveAttribute(ERROR, 'role="dialog" hides the alert. Remove the role: alert sets role="alertdialog".');
    });
  });

  describe('registration', () => {
    it('can be loaded a second time without throwing', async () => {
      vi.resetModules();

      await expect(import('../../components/dialog/dialog-element')).resolves.toBeDefined();
    });
  });
});

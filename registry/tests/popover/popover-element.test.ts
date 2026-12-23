import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import '../../components/popover/popover-element';
import { flush, mount } from '../helpers';
import { POPOVER_OPEN, installPlatformShims } from '../platform-shims';

const ERROR = 'data-artui-error';
const FORM = '<label>Note <input id="note"></label><button type="button" id="save">Save</button>';
const CLOSE = '<button type="button" id="close" commandfor="p1" command="hide-popover" aria-label="Close">×</button>';

interface PageParts {
  host?: string;
  panel?: string;
  tag?: string;
  content?: string;
  trigger?: string;
}

function page({ host = '', panel = '', tag = 'div', content = FORM, trigger = 'Add a note' }: PageParts = {}): string {
  return `
    <button type="button" id="trigger" popovertarget="p1">${trigger}</button>
    <artui-popover ${host}><${tag} id="p1" popover ${panel}>${content}</${tag}></artui-popover>
    <button type="button" id="outside">Elsewhere</button>`;
}

function getPanel(): HTMLElement {
  return document.getElementById('p1') as HTMLElement;
}

function getButton(id: string): HTMLButtonElement {
  return document.getElementById(id) as HTMLButtonElement;
}

function isOpen(): boolean {
  return getPanel().hasAttribute(POPOVER_OPEN);
}

function recordOpenChanges(host: HTMLElement): boolean[] {
  const changes: boolean[] = [];
  host.addEventListener('artui-open-change', (event) => {
    changes.push((event as CustomEvent<{ open: boolean }>).detail.open);
  });
  return changes;
}

// The shared shim opens popovers without `beforetoggle`. A browser fires it
// first, synchronously, which is where the element anchors the panel.
function fireBeforeToggle(): () => void {
  const proto = HTMLElement.prototype;
  const show = proto.showPopover;
  proto.showPopover = function showPopover(this: HTMLElement): void {
    if (!this.hasAttribute(POPOVER_OPEN)) {
      this.dispatchEvent(Object.assign(new Event('beforetoggle'), { oldState: 'closed', newState: 'open' }));
    }
    show.call(this);
  };
  return () => {
    proto.showPopover = show;
  };
}

describe('<artui-popover>', () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;
  let warnSpy: ReturnType<typeof vi.spyOn>;
  let restoreShow: () => void;

  beforeEach(() => {
    installPlatformShims();
    restoreShow = fireBeforeToggle();
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    restoreShow();
    errorSpy.mockRestore();
    warnSpy.mockRestore();
    document.body.innerHTML = '';
  });

  describe('trigger state', () => {
    it('marks a popovertarget trigger collapsed', async () => {
      await mount(page(), 'artui-popover');

      expect(getButton('trigger')).toHaveAttribute('aria-expanded', 'false');
    });

    it('marks a commandfor trigger collapsed', async () => {
      await mount(
        '<button type="button" id="t" commandfor="p1" command="toggle-popover">Note</button><artui-popover><div id="p1" popover>Text</div></artui-popover>',
        'artui-popover',
      );

      expect(getButton('t')).toHaveAttribute('aria-expanded', 'false');
    });

    it('marks the trigger expanded while the popover is open', async () => {
      await mount(page(), 'artui-popover');

      getButton('trigger').click();
      await flush();

      expect(getButton('trigger')).toHaveAttribute('aria-expanded', 'true');
    });

    it('marks the trigger collapsed again once the popover closes', async () => {
      await mount(page(), 'artui-popover');
      getButton('trigger').click();
      await flush();

      getButton('trigger').click();
      await flush();

      expect(getButton('trigger')).toHaveAttribute('aria-expanded', 'false');
    });

    it('gives the trigger of a <dialog popover> aria-haspopup="dialog"', async () => {
      await mount(page({ tag: 'dialog', panel: 'aria-label="Add a note"', content: FORM + CLOSE }), 'artui-popover');

      expect(getButton('trigger')).toHaveAttribute('aria-haspopup', 'dialog');
    });

    it('gives the trigger of a role="dialog" panel aria-haspopup="dialog"', async () => {
      await mount(page({ panel: 'role="dialog" aria-label="Add a note"', content: FORM + CLOSE }), 'artui-popover');

      expect(getButton('trigger')).toHaveAttribute('aria-haspopup', 'dialog');
    });

    it('takes aria-haspopup off the trigger of a group, which is no popup role', async () => {
      await mount(page().replace('popovertarget="p1"', 'popovertarget="p1" aria-haspopup="true"'), 'artui-popover');

      expect(getButton('trigger')).not.toHaveAttribute('aria-haspopup');
    });
  });

  describe('placement', () => {
    it('writes the offset attribute to --artui-popover-offset', async () => {
      const host = await mount(page({ host: 'offset="12"' }), 'artui-popover');

      expect(host.style.getPropertyValue('--artui-popover-offset')).toBe('12px');
    });

    it('anchors the panel to the trigger that opened it', async () => {
      await mount(page(), 'artui-popover');

      getButton('trigger').click();
      await flush();

      expect(getPanel().style.getPropertyValue('position-anchor')).toBe(
        getButton('trigger').style.getPropertyValue('anchor-name'),
      );
    });

    it('names the anchor after this popover alone', async () => {
      await mount(`${page()}<button type="button" id="t2" popovertarget="p2">Other</button><artui-popover><div id="p2" popover>Text</div></artui-popover>`, 'artui-popover');

      getButton('trigger').click();
      getButton('t2').click();
      await flush();

      expect(getButton('t2').style.getPropertyValue('anchor-name')).not.toBe(
        getButton('trigger').style.getPropertyValue('anchor-name'),
      );
    });

    it('moves the anchor to a second trigger when that one opens the panel', async () => {
      await mount(`${page()}<button type="button" id="t2" popovertarget="p1">Also a note</button>`, 'artui-popover');
      getButton('trigger').click();
      getButton('trigger').click();

      getButton('t2').click();
      await flush();

      expect(getButton('trigger').style.getPropertyValue('anchor-name')).toBe('');
    });

    it('anchors a panel that script opens to its first trigger', async () => {
      await mount(page(), 'artui-popover');

      getPanel().showPopover();
      await flush();

      expect(getButton('trigger').style.getPropertyValue('anchor-name')).not.toBe('');
    });
  });

  describe('focus', () => {
    it('moves focus to the first control of a panel with controls', async () => {
      await mount(page(), 'artui-popover');

      await userEvent.click(getButton('trigger'));

      expect(document.activeElement).toBe(getButton('note'));
    });

    it('moves focus to the control marked autofocus', async () => {
      await mount(page({ content: FORM.replace('id="save"', 'id="save" autofocus') }), 'artui-popover');

      await userEvent.click(getButton('trigger'));

      expect(document.activeElement).toBe(getButton('save'));
    });

    it('keeps focus on the trigger when the panel holds only text', async () => {
      await mount(page({ content: '<p>Delivered on Tuesday.</p>' }), 'artui-popover');

      await userEvent.click(getButton('trigger'));

      expect(document.activeElement).toBe(getButton('trigger'));
    });

    it('moves focus past the close button of a dialog to its content', async () => {
      await mount(page({ panel: 'role="dialog" aria-label="Add a note"', content: CLOSE + FORM }), 'artui-popover');

      await userEvent.click(getButton('trigger'));

      expect(document.activeElement).toBe(getButton('note'));
    });

    it('focuses a dialog panel that has no control besides its close button', async () => {
      await mount(page({ panel: 'role="dialog" aria-label="Delivery"', content: '<p>Tuesday</p>' }), 'artui-popover');

      await userEvent.click(getButton('trigger'));

      expect(document.activeElement).toBe(getPanel());
    });

    it('returns focus to the trigger when it was lost as the panel closed', async () => {
      await mount(page(), 'artui-popover');
      await userEvent.click(getButton('trigger'));
      getButton('note').blur();

      await userEvent.keyboard('{Escape}');

      expect(document.activeElement).toBe(getButton('trigger'));
    });

    it('closes the panel when focus moves outside it', async () => {
      await mount(page(), 'artui-popover');
      await userEvent.click(getButton('trigger'));

      getButton('outside').focus();
      await flush();

      expect(isOpen()).toBe(false);
    });

    it('leaves focus where the user moved it', async () => {
      await mount(page(), 'artui-popover');
      await userEvent.click(getButton('trigger'));

      getButton('outside').focus();
      await flush();

      expect(document.activeElement).toBe(getButton('outside'));
    });

    it('stays open when focus moves back to the trigger', async () => {
      await mount(page(), 'artui-popover');
      await userEvent.click(getButton('trigger'));

      getButton('trigger').focus();
      await flush();

      expect(isOpen()).toBe(true);
    });

    it('keeps a manual popover open when focus moves outside it', async () => {
      await mount(page({ panel: '', content: FORM + CLOSE }).replace('id="p1" popover', 'id="p1" popover="manual"'), 'artui-popover');
      await userEvent.click(getButton('trigger'));

      getButton('outside').focus();
      await flush();

      expect(isOpen()).toBe(true);
    });
  });

  describe('the open attribute', () => {
    it('opens the popover', async () => {
      await mount(page({ host: 'open' }), 'artui-popover');

      expect(isOpen()).toBe(true);
    });

    it('moves focus into the popover it opens', async () => {
      await mount(page({ host: 'open="true"' }), 'artui-popover');

      expect(document.activeElement).toBe(getButton('note'));
    });

    it('closes the popover when it turns "false"', async () => {
      const host = await mount(page({ host: 'open' }), 'artui-popover');

      host.setAttribute('open', 'false');
      await flush();

      expect(isOpen()).toBe(false);
    });

    it('reports a change the user makes', async () => {
      const host = await mount(page(), 'artui-popover');
      const changes = recordOpenChanges(host);

      await userEvent.click(getButton('trigger'));

      expect(changes).toEqual([true]);
    });

    it('does not report a change the attribute asked for', async () => {
      const host = await mount(page(), 'artui-popover');
      const changes = recordOpenChanges(host);

      host.setAttribute('open', 'true');
      await flush();

      expect(changes).toEqual([]);
    });

    it('reports a user closing a popover the attribute holds open', async () => {
      const host = await mount(page({ host: 'open' }), 'artui-popover');
      const changes = recordOpenChanges(host);

      await userEvent.keyboard('{Escape}');

      expect(changes).toEqual([false]);
    });

    it('stays closed after the user closes a popover the attribute still holds open', async () => {
      const host = await mount(page({ host: 'open' }), 'artui-popover');
      await userEvent.keyboard('{Escape}');

      host.setAttribute('offset', '8');
      await flush();

      expect(isOpen()).toBe(false);
    });
  });

  describe('misuse in development', () => {
    it('accepts a group of controls', async () => {
      const host = await mount(page(), 'artui-popover');

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('accepts a named <dialog popover> with a close button', async () => {
      const host = await mount(page({ tag: 'dialog', panel: 'aria-label="Add a note"', content: FORM + CLOSE }), 'artui-popover');
      await userEvent.click(getButton('trigger'));

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('accepts a named role="group" panel', async () => {
      const host = await mount(page({ panel: 'role="group" aria-label="Note"' }), 'artui-popover');

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('reports a host without a panel', async () => {
      const host = await mount('<button type="button" popovertarget="p1">Note</button><artui-popover></artui-popover>', 'artui-popover');

      expect(host.getAttribute(ERROR)).toContain('Put the panel directly inside');
    });

    it('reports a panel without the popover attribute', async () => {
      const host = await mount('<button type="button" popovertarget="p1">Note</button><artui-popover><div id="p1">Text</div></artui-popover>', 'artui-popover');

      expect(host.getAttribute(ERROR)).toContain('needs the popover attribute');
    });

    it('reports a second panel', async () => {
      const host = await mount(
        `${page()}`.replace('</artui-popover>', '<div id="p2" popover>More</div></artui-popover>'),
        'artui-popover',
      );

      expect(host.getAttribute(ERROR)).toContain('one panel');
    });

    it('reports a panel without an id', async () => {
      const host = await mount('<artui-popover><div popover>Text</div></artui-popover>', 'artui-popover');

      expect(host.getAttribute(ERROR)).toContain('Give the panel an id');
    });

    it('reports a panel no button opens', async () => {
      const host = await mount('<artui-popover><div id="p1" popover>Text</div></artui-popover>', 'artui-popover');

      expect(host.getAttribute(ERROR)).toContain('No button opens the popover');
    });

    it('reports a trigger that is not a button', async () => {
      const host = await mount(page().replace('<button type="button" id="trigger" popovertarget="p1">Add a note</button>', '<a href="#p1" popovertarget="p1">Add a note</a>'), 'artui-popover');

      expect(host.getAttribute(ERROR)).toContain('only a <button>');
    });

    it('reports a commandfor trigger whose command does not open a popover', async () => {
      const host = await mount(page().replace('popovertarget="p1"', 'commandfor="p1" command="show-modal"'), 'artui-popover');

      expect(host.getAttribute(ERROR)).toContain('command="toggle-popover"');
    });

    it('reports a trigger without an accessible name', async () => {
      const host = await mount(page({ trigger: '<svg aria-hidden="true"></svg>' }), 'artui-popover');

      expect(host.getAttribute(ERROR)).toContain('no accessible name');
    });

    it('reports an open dialog without a name', async () => {
      const host = await mount(page({ panel: 'role="dialog"', content: FORM + CLOSE }), 'artui-popover');

      await userEvent.click(getButton('trigger'));

      expect(host.getAttribute(ERROR)).toContain('The popover dialog has no accessible name');
    });

    it('leaves the name of a closed dialog unchecked', async () => {
      const host = await mount(page({ panel: 'role="dialog"', content: FORM + CLOSE }), 'artui-popover');

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('reports a role="group" panel without a name', async () => {
      const host = await mount(page({ panel: 'role="group"' }), 'artui-popover');

      expect(host.getAttribute(ERROR)).toContain('The popover group has no accessible name');
    });

    it('points a role="menu" panel to dropdown-menu', async () => {
      const host = await mount(page({ panel: 'role="menu"' }), 'artui-popover');

      expect(host.getAttribute(ERROR)).toContain('dropdown-menu');
    });

    it('points a panel holding menu items to dropdown-menu', async () => {
      const host = await mount(page({ content: '<button type="button" role="menuitem">Rename</button>' }), 'artui-popover');

      expect(host.getAttribute(ERROR)).toContain('dropdown-menu');
    });

    it('reports a hint popover, which makes a tooltip', async () => {
      const host = await mount(page().replace('id="p1" popover', 'id="p1" popover="hint"'), 'artui-popover');

      expect(host.getAttribute(ERROR)).toContain('tooltip');
    });

    it('reports a panel role that is neither group nor dialog', async () => {
      const host = await mount(page({ panel: 'role="listbox"' }), 'artui-popover');

      expect(host.getAttribute(ERROR)).toContain('role="listbox"');
    });

    it('reports a panel inside another popover that its trigger is not in', async () => {
      const host = await mount(
        `<button type="button" popovertarget="p1">Add a note</button>
         <div id="outer" popover><artui-popover><div id="p1" popover>${FORM}</div></artui-popover></div>`,
        'artui-popover',
      );

      expect(host.getAttribute(ERROR)).toContain('light dismiss');
    });

    it('accepts a panel inside another popover that also holds its trigger', async () => {
      const host = await mount(`<div id="outer" popover>${page()}</div>`, 'artui-popover');

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('reports a panel inside its own trigger', async () => {
      const host = await mount('<button type="button" popovertarget="p1">Note<artui-popover><div id="p1" popover>Text</div></artui-popover></button>', 'artui-popover');

      expect(host.getAttribute(ERROR)).toContain('inside the button that opens it');
    });

    it('reports a manual popover that nothing inside closes', async () => {
      const host = await mount(page().replace('id="p1" popover', 'id="p1" popover="manual"'), 'artui-popover');

      expect(host.getAttribute(ERROR)).toContain('Nothing closes');
    });

    it('accepts a manual popover with a close button', async () => {
      const host = await mount(page({ content: FORM + CLOSE }).replace('id="p1" popover', 'id="p1" popover="manual"'), 'artui-popover');

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('reports an unknown placement', async () => {
      const host = await mount(page({ host: 'placement="below"' }), 'artui-popover');

      expect(host.getAttribute(ERROR)).toContain('placement="below"');
    });

    it('reports an offset that is not a number', async () => {
      const host = await mount(page({ host: 'offset="8px"' }), 'artui-popover');

      expect(host.getAttribute(ERROR)).toContain('offset="8px"');
    });
  });

  describe('advice in development', () => {
    it('warns about a dialog without a close button', async () => {
      await mount(page({ panel: 'role="dialog" aria-label="Add a note"' }), 'artui-popover');

      expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('close button'));
    });

    it('warns about an open text panel that does not follow its trigger', async () => {
      await mount(`<button type="button" id="trigger" popovertarget="p1">Delivery</button><p>Between</p><artui-popover><div id="p1" popover>Tuesday</div></artui-popover>`, 'artui-popover');

      await userEvent.click(getButton('trigger'));

      expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('right after'));
    });

    it('stays quiet about a text panel right after its trigger', async () => {
      await mount(page({ content: 'Tuesday' }), 'artui-popover');

      await userEvent.click(getButton('trigger'));

      expect(warnSpy).not.toHaveBeenCalled();
    });
  });

  describe('registration', () => {
    it('defines <artui-popover>', () => {
      expect(customElements.get('artui-popover')).toBeDefined();
    });
  });
});

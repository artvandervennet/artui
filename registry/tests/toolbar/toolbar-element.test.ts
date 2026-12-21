import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { flush, mount } from '../helpers';
import { installPlatformShims } from '../platform-shims';

import '../../components/toolbar/toolbar-element';
import '../../components/button/button-element';
import '../../components/dropdown-menu/dropdown-menu-element';
import '../../components/toggle/toggle-group-element';

const ERROR = 'data-artui-error';
const TAG = 'artui-toolbar';

function button(text: string, attributes = ''): string {
  return `<button type="button"${attributes}>${text}</button>`;
}

const THREE = button('Bold') + button('Italic') + button('Underline');

function toolbar(content: string, attributes = ' aria-label="Formatting"'): string {
  return `<artui-toolbar${attributes}>${content}</artui-toolbar><button type="button">After</button>`;
}

function getControl(host: HTMLElement, name: string): HTMLElement {
  return Array.from(host.querySelectorAll<HTMLElement>('button, input, select, a, [tabindex]')).find(
    (control) => control.textContent === name || control.getAttribute('aria-label') === name,
  ) as HTMLElement;
}

function getTabIndexes(host: HTMLElement): (string | null)[] {
  return Array.from(host.querySelectorAll('button, input, select, a')).map((control) => control.getAttribute('tabindex'));
}

async function press(element: HTMLElement, key: string): Promise<void> {
  const user = userEvent.setup();
  element.focus();
  await user.keyboard(key);
  await flush();
}

function getFocusedName(): string {
  const focused = document.activeElement as HTMLElement;
  return focused.getAttribute('aria-label') ?? focused.textContent ?? '';
}

describe('<artui-toolbar>', () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;
  let warnSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    installPlatformShims();
    // jsdom has no layout, so nothing would be visible: treat what is not hidden as visible.
    HTMLElement.prototype.checkVisibility = function (this: HTMLElement) {
      return this.closest('[hidden]') === null;
    };
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    errorSpy.mockRestore();
    warnSpy.mockRestore();
    Reflect.deleteProperty(HTMLElement.prototype, 'checkVisibility');
    document.body.innerHTML = '';
  });

  describe('roles and the Tab stop', () => {
    it('gives the host role="toolbar"', async () => {
      const host = await mount(toolbar(THREE), TAG);

      expect(host).toHaveAttribute('role', 'toolbar');
    });

    it('says the toolbar is horizontal by default', async () => {
      const host = await mount(toolbar(THREE), TAG);

      expect(host).toHaveAttribute('aria-orientation', 'horizontal');
    });

    it('says the toolbar is vertical with orientation="vertical"', async () => {
      const host = await mount(toolbar(THREE, ' aria-label="Tools" orientation="vertical"'), TAG);

      expect(host).toHaveAttribute('aria-orientation', 'vertical');
    });

    it('makes the first control the only Tab stop', async () => {
      const host = await mount(toolbar(THREE), TAG);

      expect(getTabIndexes(host)).toEqual(['0', '-1', '-1']);
    });

    it('starts on the first control that is not aria-disabled', async () => {
      const host = await mount(toolbar(button('Undo', ' aria-disabled="true"') + button('Redo') + button('Copy')), TAG);

      expect(getTabIndexes(host)).toEqual(['-1', '0', '-1']);
    });

    it('never makes a natively disabled control the Tab stop', async () => {
      const host = await mount(toolbar(button('Undo', ' disabled') + button('Redo') + button('Copy')), TAG);

      expect(getControl(host, 'Redo')).toHaveAttribute('tabindex', '0');
    });

    it('moves the Tab stop to the control that takes focus', async () => {
      const host = await mount(toolbar(THREE), TAG);

      getControl(host, 'Underline').focus();
      await flush();

      expect(getTabIndexes(host)).toEqual(['-1', '-1', '0']);
    });

    it('moves the Tab stop to a control that is clicked', async () => {
      const host = await mount(toolbar(THREE), TAG);

      getControl(host, 'Italic').click();
      await flush();

      expect(getTabIndexes(host)).toEqual(['-1', '0', '-1']);
    });

    it('moves the Tab stop to the first control when the one that had it is removed', async () => {
      const host = await mount(toolbar(THREE + button('Strike')), TAG);
      getControl(host, 'Underline').focus();
      await flush();

      getControl(host, 'Underline').remove();
      await flush();

      expect(getTabIndexes(host)).toEqual(['0', '-1', '-1']);
    });

    it('moves the Tab stop to the first control when the one that had it gets disabled', async () => {
      const host = await mount(toolbar(THREE), TAG);
      getControl(host, 'Underline').focus();
      await flush();

      getControl(host, 'Underline').setAttribute('disabled', '');
      await flush();

      expect(getControl(host, 'Bold')).toHaveAttribute('tabindex', '0');
    });

    it('moves the Tab stop back to the first control when focus leaves a text field', async () => {
      const host = await mount(toolbar(`${THREE}<input aria-label="Find">`), TAG);
      getControl(host, 'Find').focus();
      await flush();

      (document.body.querySelector('artui-toolbar + button') as HTMLElement).focus();
      await flush();

      expect(getControl(host, 'Bold')).toHaveAttribute('tabindex', '0');
    });

    it('keeps the Tab stop on a select that leaves the toolbar its arrow keys', async () => {
      const host = await mount(toolbar(`${THREE}<select aria-label="Font"><option>Serif</option></select>`), TAG);
      getControl(host, 'Font').focus();
      await flush();

      (document.body.querySelector('artui-toolbar + button') as HTMLElement).focus();
      await flush();

      expect(getControl(host, 'Font')).toHaveAttribute('tabindex', '0');
    });

    it('moves focus from a link to the next control', async () => {
      const host = await mount(toolbar(`<a href="#help">Help</a>${THREE}`), TAG);

      await press(getControl(host, 'Help'), '{ArrowRight}');

      expect(getFocusedName()).toBe('Bold');
    });

    it('leaves the controls in a menu inside the toolbar alone', async () => {
      const host = await mount(
        toolbar(
          `${THREE}<artui-menu><button type="button" commandfor="more" command="toggle-popover">More</button>` +
            `<div id="more" popover><div focusgroup="menu nomemory">${button('Paste')}</div></div></artui-menu>`,
        ),
        TAG,
      );

      expect(getControl(host, 'Paste').getAttribute('tabindex')).not.toBe('0');
    });

    it('tells a separator it is vertical in a horizontal toolbar', async () => {
      const host = await mount(toolbar(`${button('Bold')}<div role="separator"></div>${button('Italic')}${button('Link')}`), TAG);

      expect(host.querySelector('[role="separator"]')).toHaveAttribute('aria-orientation', 'vertical');
    });

    it('tells a separator it is horizontal in a vertical toolbar', async () => {
      const host = await mount(
        toolbar(`${button('Pen')}<div role="separator"></div>${button('Eraser')}${button('Fill')}`, ' aria-label="Tools" orientation="vertical"'),
        TAG,
      );

      expect(host.querySelector('[role="separator"]')).toHaveAttribute('aria-orientation', 'horizontal');
    });

    it('writes nothing on the controls while the framework hydrates', async () => {
      const host = await mount(toolbar(THREE, ' aria-label="Formatting" data-artui-hydrating'), TAG);

      expect(getTabIndexes(host)).toEqual([null, null, null]);
    });

    it('sets the Tab stop once hydration is done', async () => {
      const host = await mount(toolbar(THREE, ' aria-label="Formatting" data-artui-hydrating'), TAG);

      host.removeAttribute('data-artui-hydrating');
      await flush();

      expect(getTabIndexes(host)).toEqual(['0', '-1', '-1']);
    });
  });

  describe('keyboard', () => {
    it('moves focus to the next control with ArrowRight', async () => {
      const host = await mount(toolbar(THREE), TAG);

      await press(getControl(host, 'Bold'), '{ArrowRight}');

      expect(getFocusedName()).toBe('Italic');
    });

    it('moves focus to the previous control with ArrowLeft', async () => {
      const host = await mount(toolbar(THREE), TAG);

      await press(getControl(host, 'Italic'), '{ArrowLeft}');

      expect(getFocusedName()).toBe('Bold');
    });

    it('wraps from the last control to the first', async () => {
      const host = await mount(toolbar(THREE), TAG);

      await press(getControl(host, 'Underline'), '{ArrowRight}');

      expect(getFocusedName()).toBe('Bold');
    });

    it('moves focus to the first control with Home', async () => {
      const host = await mount(toolbar(THREE), TAG);

      await press(getControl(host, 'Underline'), '{Home}');

      expect(getFocusedName()).toBe('Bold');
    });

    it('moves focus to the last control with End', async () => {
      const host = await mount(toolbar(THREE), TAG);

      await press(getControl(host, 'Bold'), '{End}');

      expect(getFocusedName()).toBe('Underline');
    });

    it('leaves ArrowDown alone in a horizontal toolbar', async () => {
      const host = await mount(toolbar(THREE), TAG);

      await press(getControl(host, 'Bold'), '{ArrowDown}');

      expect(getFocusedName()).toBe('Bold');
    });

    it('moves focus with ArrowDown in a vertical toolbar', async () => {
      const host = await mount(toolbar(THREE, ' aria-label="Formatting" orientation="vertical"'), TAG);

      await press(getControl(host, 'Bold'), '{ArrowDown}');

      expect(getFocusedName()).toBe('Italic');
    });

    it('leaves ArrowRight alone in a vertical toolbar', async () => {
      const host = await mount(toolbar(THREE, ' aria-label="Formatting" orientation="vertical"'), TAG);

      await press(getControl(host, 'Bold'), '{ArrowRight}');

      expect(getFocusedName()).toBe('Bold');
    });

    it('swaps Left and Right in right-to-left text', async () => {
      const host = await mount(toolbar(THREE, ' aria-label="Formatting" dir="rtl"'), TAG);

      await press(getControl(host, 'Bold'), '{ArrowLeft}');

      expect(getFocusedName()).toBe('Italic');
    });

    it('moves across groups and past separators', async () => {
      const host = await mount(
        toolbar(
          `<div role="group" aria-label="Style">${button('Bold')}${button('Italic')}</div><div role="separator"></div>` +
            `<div role="group" aria-label="Align">${button('Left')}${button('Right')}</div>`,
        ),
        TAG,
      );

      await press(getControl(host, 'Italic'), '{ArrowRight}');

      expect(getFocusedName()).toBe('Left');
    });

    it('skips a natively disabled control', async () => {
      const host = await mount(toolbar(button('Bold') + button('Italic', ' disabled') + button('Underline')), TAG);

      await press(getControl(host, 'Bold'), '{ArrowRight}');

      expect(getFocusedName()).toBe('Underline');
    });

    it('stops on an aria-disabled control', async () => {
      const host = await mount(toolbar(button('Bold') + button('Italic', ' aria-disabled="true"') + button('Underline')), TAG);

      await press(getControl(host, 'Bold'), '{ArrowRight}');

      expect(getFocusedName()).toBe('Italic');
    });

    it('skips a hidden control', async () => {
      const host = await mount(toolbar(button('Bold') + button('Italic', ' hidden') + button('Underline')), TAG);

      await press(getControl(host, 'Bold'), '{ArrowRight}');

      expect(getFocusedName()).toBe('Underline');
    });

    it('does not move focus to a control whose name starts with a typed letter', async () => {
      const host = await mount(toolbar(THREE), TAG);

      await press(getControl(host, 'Bold'), 'u');

      expect(getFocusedName()).toBe('Bold');
    });

    it('leaves an arrow key with a modifier alone', async () => {
      const host = await mount(toolbar(THREE), TAG);

      await press(getControl(host, 'Bold'), '{Alt>}{ArrowRight}{/Alt}');

      expect(getFocusedName()).toBe('Bold');
    });

    it('leaves Left and Right to a text field', async () => {
      const host = await mount(toolbar(THREE + '<input aria-label="Font size" value="12">'), TAG);

      await press(getControl(host, 'Font size'), '{ArrowRight}');

      expect(getFocusedName()).toBe('Font size');
    });

    it('leaves End to a text field', async () => {
      const host = await mount(toolbar('<input aria-label="Font size" value="12">' + THREE), TAG);

      await press(getControl(host, 'Font size'), '{End}');

      expect(getFocusedName()).toBe('Font size');
    });

    it('moves on from a select with ArrowRight in a horizontal toolbar', async () => {
      const host = await mount(
        toolbar('<select aria-label="Font"><option>Serif</option><option>Sans</option></select>' + THREE),
        TAG,
      );

      await press(getControl(host, 'Font'), '{ArrowRight}');

      expect(getFocusedName()).toBe('Bold');
    });

    it('leaves ArrowDown to a select in a vertical toolbar', async () => {
      const host = await mount(
        toolbar(THREE + '<select aria-label="Font"><option>Serif</option></select>', ' aria-label="Formatting" orientation="vertical"'),
        TAG,
      );

      await press(getControl(host, 'Font'), '{ArrowDown}');

      expect(getFocusedName()).toBe('Font');
    });

    it('leaves a key that a control already handled', async () => {
      const host = await mount(toolbar(THREE), TAG);
      getControl(host, 'Bold').addEventListener('keydown', (event) => event.preventDefault());

      await press(getControl(host, 'Bold'), '{ArrowRight}');

      expect(getFocusedName()).toBe('Bold');
    });

    it('ignores keys pressed in a popover inside the toolbar', async () => {
      const host = await mount(
        toolbar(`${THREE}<div popover="manual" id="tip">${button('Inside')}${button('Second')}</div>`),
        TAG,
      );

      await press(getControl(host, 'Inside'), '{ArrowRight}');

      expect(getFocusedName()).toBe('Inside');
    });
  });

  describe('artui controls inside', () => {
    it('moves from an <artui-button> to the next control', async () => {
      const host = await mount(
        toolbar(`<artui-button>${button('Undo')}</artui-button><artui-button>${button('Redo')}</artui-button>${button('Copy')}`),
        TAG,
      );

      await press(getControl(host, 'Undo'), '{ArrowRight}');

      expect(getFocusedName()).toBe('Redo');
    });

    it('moves through the buttons of a toggle group', async () => {
      const host = await mount(
        toolbar(
          `<artui-toggle-group type="single" aria-label="Align"><artui-toggle value="left">${button('Left')}</artui-toggle>` +
            `<artui-toggle value="right">${button('Right')}</artui-toggle></artui-toggle-group>${button('Copy')}`,
        ),
        TAG,
      );

      await press(getControl(host, 'Left'), '{ArrowRight}');

      expect(getFocusedName()).toBe('Right');
    });

    it('moves from a menu button to the next control in a horizontal toolbar', async () => {
      const host = await mount(
        toolbar(
          `${button('Bold')}<artui-menu><button type="button" commandfor="m" command="toggle-popover">Font</button>` +
            `<div id="m" popover><div focusgroup="menu nomemory">${button('Serif')}</div></div></artui-menu>${button('Italic')}`,
        ),
        TAG,
      );

      await press(getControl(host, 'Font'), '{ArrowRight}');

      expect(getFocusedName()).toBe('Italic');
    });
  });

  describe('aria-disabled controls', () => {
    it('ignores a click on an aria-disabled control', async () => {
      const host = await mount(toolbar(button('Bold') + button('Italic', ' aria-disabled="true"') + button('Underline')), TAG);
      let clicks = 0;
      getControl(host, 'Italic').addEventListener('click', () => {
        clicks += 1;
      });

      getControl(host, 'Italic').click();

      expect(clicks).toBe(0);
    });
  });

  describe('misuse', () => {
    it('reports nothing when used correctly', async () => {
      const host = await mount(toolbar(THREE), TAG);

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('reports a toolbar without a name', async () => {
      const host = await mount(toolbar(THREE, ''), TAG);

      expect(host.getAttribute(ERROR)).toContain('no accessible name');
    });

    it('reports a toolbar with both aria-label and aria-labelledby', async () => {
      const host = await mount(
        `<h2 id="h">Formatting</h2>${toolbar(THREE, ' aria-label="Formatting" aria-labelledby="h"')}`,
        TAG,
      );

      expect(host.getAttribute(ERROR)).toContain('both aria-label and aria-labelledby');
    });

    it('reports an orientation that does not exist', async () => {
      const host = await mount(toolbar(THREE, ' aria-label="Formatting" orientation="diagonal"'), TAG);

      expect(host.getAttribute(ERROR)).toContain('orientation="diagonal"');
    });

    it('reports a role other than toolbar on the host', async () => {
      const host = await mount(toolbar(THREE, ' aria-label="Formatting" role="menubar"'), TAG);

      expect(host.getAttribute(ERROR)).toContain('role="menubar"');
    });

    it('reports a group without a name', async () => {
      const host = await mount(toolbar(`<div role="group">${THREE}</div>`), TAG);

      expect(host.getAttribute(ERROR)).toContain('group');
    });
  });

  describe('development warnings', () => {
    function getWarning(): string {
      return String(warnSpy.mock.calls.at(-1)?.[0] ?? '');
    }

    it('warns about a toolbar with fewer than three controls', async () => {
      await mount(toolbar(button('Bold') + button('Italic')), TAG);

      expect(getWarning()).toContain('3 or more controls');
    });

    it('does not warn about a toolbar with three controls', async () => {
      await mount(toolbar(THREE), TAG);

      expect(warnSpy).not.toHaveBeenCalled();
    });

    it('warns about a natively disabled control', async () => {
      await mount(toolbar(THREE + button('Strike', ' disabled')), TAG);

      expect(getWarning()).toContain('aria-disabled');
    });

    it('warns about a text field in the middle of the arrow keys', async () => {
      await mount(toolbar(`${button('Bold')}<input aria-label="Font size">${button('Italic')}${button('Link')}`), TAG);

      expect(getWarning()).toContain('last control');
    });

    it('does not warn about a text field as the last control', async () => {
      await mount(toolbar(`${THREE}<input aria-label="Font size">`), TAG);

      expect(warnSpy).not.toHaveBeenCalled();
    });

    it('warns about two controls that take the arrow keys', async () => {
      await mount(toolbar(`${THREE}<input aria-label="Font size"><input aria-label="Line height">`), TAG);

      expect(getWarning()).toContain('2 controls');
    });

    it('does not warn about a select in the middle of a horizontal toolbar', async () => {
      await mount(toolbar(`${button('Bold')}<select aria-label="Font"><option>Serif</option></select>${button('Italic')}`), TAG);

      expect(warnSpy).not.toHaveBeenCalled();
    });

    it('warns about a select in the middle of a vertical toolbar', async () => {
      await mount(
        toolbar(`${button('Bold')}<select aria-label="Font"><option>Serif</option></select>${button('Italic')}`, ' aria-label="Tools" orientation="vertical"'),
        TAG,
      );

      expect(getWarning()).toContain('Up and Down');
    });

    it('warns about a menu button in the middle of a vertical toolbar', async () => {
      await mount(
        toolbar(
          `${button('Pen')}<artui-menu><button type="button" commandfor="m" command="toggle-popover">Shapes</button>` +
            `<div id="m" popover><div focusgroup="menu nomemory">${button('Circle')}</div></div></artui-menu>${button('Fill')}`,
          ' aria-label="Tools" orientation="vertical"',
        ),
        TAG,
      );

      expect(getWarning()).toContain('Shapes');
    });
  });
});

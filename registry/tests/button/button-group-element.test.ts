import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import '../../components/button/button-group-element';
import { VALUE_CHANGE_EVENT } from '../../components/button/button-group-element';
import { flush, mount } from '../helpers';

import type { ValueChangeDetail } from '../../components/button/button-group-element';

const ERROR = 'data-artui-error';
const BUTTONS =
  '<artui-button value="left"><button type="button" aria-pressed="false">Left</button></artui-button>' +
  '<artui-button value="center" pressed><button type="button" aria-pressed="true">Center</button></artui-button>' +
  '<artui-button value="right"><button type="button" aria-pressed="false">Right</button></artui-button>';

function page(host = 'type="single" aria-label="Text alignment"', inner = BUTTONS): string {
  return `<artui-button-group ${host}>${inner}</artui-button-group>`;
}

function getButton(name: string): HTMLButtonElement {
  return [...document.querySelectorAll('button')].find((button) => button.textContent === name) as HTMLButtonElement;
}

function getPressedValues(): string[] {
  return [...document.querySelectorAll('artui-button[pressed]')].map((host) => host.getAttribute('value') ?? '');
}

async function click(target: HTMLElement): Promise<void> {
  target.click();
  await flush();
}

describe('<artui-button-group>', () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    errorSpy.mockRestore();
    document.body.innerHTML = '';
  });

  describe('semantics', () => {
    it('is a group', async () => {
      const host = await mount(page(), 'artui-button-group');

      expect(host).toHaveAttribute('role', 'group');
    });

    it('is named by its aria-label', async () => {
      const host = await mount(page(), 'artui-button-group');

      expect(host).toHaveAccessibleName('Text alignment');
    });

    it('leaves every button in the tab order', async () => {
      await mount(page(), 'artui-button-group');

      const tabIndexes = [...document.querySelectorAll('button')].map((button) => button.tabIndex);
      expect(tabIndexes).toEqual([0, 0, 0]);
    });
  });

  describe('type="single"', () => {
    it('releases the pressed button when another is pressed', async () => {
      await mount(page(), 'artui-button-group');

      await click(getButton('Left'));

      expect(getPressedValues()).toEqual(['left']);
    });

    it('keeps the pressed button pressed when it is pressed again', async () => {
      await mount(page(), 'artui-button-group');

      await click(getButton('Center'));

      expect(getPressedValues()).toEqual(['center']);
    });

    it('says the released state on its button', async () => {
      await mount(page(), 'artui-button-group');

      await click(getButton('Left'));

      expect(getButton('Center')).toHaveAttribute('aria-pressed', 'false');
    });
  });

  describe('type="multiple"', () => {
    it('leaves the other buttons alone', async () => {
      await mount(page('type="multiple" aria-label="Style"'), 'artui-button-group');

      await click(getButton('Left'));

      expect(getPressedValues()).toEqual(['left', 'center']);
    });

    it('releases a pressed button', async () => {
      await mount(page('type="multiple" aria-label="Style"'), 'artui-button-group');

      await click(getButton('Center'));

      expect(getPressedValues()).toEqual([]);
    });
  });

  describe('artui-value-change', () => {
    it('reports the values of the pressed buttons after a press', async () => {
      const host = await mount(page(), 'artui-button-group');
      const details: ValueChangeDetail[] = [];
      host.addEventListener(VALUE_CHANGE_EVENT, (event) => details.push((event as CustomEvent).detail));

      await click(getButton('Right'));

      expect(details).toEqual([{ value: ['right'] }]);
    });

    it('stays silent when a press changed nothing', async () => {
      const host = await mount(page(), 'artui-button-group');
      const details: ValueChangeDetail[] = [];
      host.addEventListener(VALUE_CHANGE_EVENT, (event) => details.push((event as CustomEvent).detail));

      await click(getButton('Center'));

      expect(details).toEqual([]);
    });
  });

  describe('controlled', () => {
    it('leaves every button to the app', async () => {
      await mount(
        page(
          'type="single" aria-label="Text alignment" controlled',
          BUTTONS.replaceAll('<artui-button ', '<artui-button controlled '),
        ),
        'artui-button-group',
      );

      await click(getButton('Left'));

      expect(getPressedValues()).toEqual(['center']);
    });
  });

  describe('misuse', () => {
    it('reports nothing on correct markup', async () => {
      const host = await mount(page(), 'artui-button-group');

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('reports a group without a name', async () => {
      const host = await mount(page('type="single"'), 'artui-button-group');

      expect(host.getAttribute(ERROR)).toContain('has no accessible name');
    });

    it('cites WCAG 1.3.1 for a group without a name', async () => {
      await mount(page('type="single"'), 'artui-button-group');

      expect(errorSpy).toHaveBeenCalledWith(expect.stringContaining('[WCAG 1.3.1]'));
    });

    it('reports a type it does not know', async () => {
      const host = await mount(page('type="radio" aria-label="Text alignment"'), 'artui-button-group');

      expect(host.getAttribute(ERROR)).toContain('type="radio"');
    });

    it('reports a button without a value', async () => {
      const host = await mount(
        page(undefined, '<artui-button><button type="button" aria-pressed="false">Left</button></artui-button>'),
        'artui-button-group',
      );

      expect(host.getAttribute(ERROR)).toContain('needs a value');
    });

    it('reports a plain button in the group', async () => {
      const host = await mount(
        page(undefined, '<artui-button value="left"><button type="button">Left</button></artui-button>'),
        'artui-button-group',
      );

      expect(host.getAttribute(ERROR)).toContain('aria-pressed');
    });

    it('reports two pressed buttons in a single group', async () => {
      const host = await mount(page(undefined, BUTTONS.replace('value="left"', 'value="left" pressed')), 'artui-button-group');

      expect(host.getAttribute(ERROR)).toContain('2 buttons are pressed');
    });
  });
});

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import '../../components/toggle/toggle-group-element';
import { VALUE_CHANGE_EVENT } from '../../components/toggle/toggle-group-element';
import { flush, mount } from '../helpers';

import type { ValueChangeDetail } from '../../components/toggle/toggle-group-element';

const ERROR = 'data-artui-error';
const TOGGLES =
  '<artui-toggle value="left"><button type="button">Left</button></artui-toggle>' +
  '<artui-toggle value="center" pressed><button type="button">Center</button></artui-toggle>' +
  '<artui-toggle value="right"><button type="button">Right</button></artui-toggle>';

function page(host = 'type="single" aria-label="Text alignment"', inner = TOGGLES): string {
  return `<artui-toggle-group ${host}>${inner}</artui-toggle-group>`;
}

function getButton(name: string): HTMLButtonElement {
  return [...document.querySelectorAll('button')].find((button) => button.textContent === name) as HTMLButtonElement;
}

function getPressedValues(): string[] {
  return [...document.querySelectorAll('artui-toggle[pressed]')].map((toggle) => toggle.getAttribute('value') ?? '');
}

async function click(target: HTMLElement): Promise<void> {
  target.click();
  await flush();
}

describe('<artui-toggle-group>', () => {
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
      const host = await mount(page(), 'artui-toggle-group');

      expect(host).toHaveAttribute('role', 'group');
    });

    it('is named by its aria-label', async () => {
      const host = await mount(page(), 'artui-toggle-group');

      expect(host).toHaveAccessibleName('Text alignment');
    });

    it('leaves every toggle in the tab order', async () => {
      await mount(page(), 'artui-toggle-group');

      const tabIndexes = [...document.querySelectorAll('button')].map((button) => button.tabIndex);
      expect(tabIndexes).toEqual([0, 0, 0]);
    });
  });

  describe('type="single"', () => {
    it('releases the pressed toggle when another is pressed', async () => {
      await mount(page(), 'artui-toggle-group');

      await click(getButton('Left'));

      expect(getPressedValues()).toEqual(['left']);
    });

    it('keeps the pressed toggle pressed when it is pressed again', async () => {
      await mount(page(), 'artui-toggle-group');

      await click(getButton('Center'));

      expect(getPressedValues()).toEqual(['center']);
    });

    it('says the released state on its button', async () => {
      await mount(page(), 'artui-toggle-group');

      await click(getButton('Left'));

      expect(getButton('Center')).toHaveAttribute('aria-pressed', 'false');
    });
  });

  describe('type="multiple"', () => {
    it('leaves the other toggles alone', async () => {
      await mount(page('type="multiple" aria-label="Style"'), 'artui-toggle-group');

      await click(getButton('Left'));

      expect(getPressedValues()).toEqual(['left', 'center']);
    });

    it('releases a pressed toggle', async () => {
      await mount(page('type="multiple" aria-label="Style"'), 'artui-toggle-group');

      await click(getButton('Center'));

      expect(getPressedValues()).toEqual([]);
    });
  });

  describe('artui-value-change', () => {
    it('reports the values of the pressed toggles after a press', async () => {
      const host = await mount(page(), 'artui-toggle-group');
      const details: ValueChangeDetail[] = [];
      host.addEventListener(VALUE_CHANGE_EVENT, (event) => details.push((event as CustomEvent).detail));

      await click(getButton('Right'));

      expect(details).toEqual([{ value: ['right'] }]);
    });

    it('stays silent when a press changed nothing', async () => {
      const host = await mount(page(), 'artui-toggle-group');
      const details: ValueChangeDetail[] = [];
      host.addEventListener(VALUE_CHANGE_EVENT, (event) => details.push((event as CustomEvent).detail));

      await click(getButton('Center'));

      expect(details).toEqual([]);
    });
  });

  describe('controlled', () => {
    it('leaves every toggle to the app', async () => {
      await mount(
        page(
          'type="single" aria-label="Text alignment" controlled',
          TOGGLES.replaceAll('<artui-toggle ', '<artui-toggle controlled '),
        ),
        'artui-toggle-group',
      );

      await click(getButton('Left'));

      expect(getPressedValues()).toEqual(['center']);
    });
  });

  describe('misuse', () => {
    it('reports nothing on correct markup', async () => {
      const host = await mount(page(), 'artui-toggle-group');

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('reports a group without a name', async () => {
      const host = await mount(page('type="single"'), 'artui-toggle-group');

      expect(host.getAttribute(ERROR)).toContain('has no accessible name');
    });

    it('cites WCAG 1.3.1 for a group without a name', async () => {
      await mount(page('type="single"'), 'artui-toggle-group');

      expect(errorSpy).toHaveBeenCalledWith(expect.stringContaining('[WCAG 1.3.1]'));
    });

    it('reports a type it does not know', async () => {
      const host = await mount(page('type="radio" aria-label="Text alignment"'), 'artui-toggle-group');

      expect(host.getAttribute(ERROR)).toContain('type="radio"');
    });

    it('reports a toggle without a value', async () => {
      const host = await mount(
        page(undefined, '<artui-toggle><button type="button">Left</button></artui-toggle>'),
        'artui-toggle-group',
      );

      expect(host.getAttribute(ERROR)).toContain('needs a value');
    });

    it('reports two pressed toggles in a single group', async () => {
      const host = await mount(page(undefined, TOGGLES.replace('value="left"', 'value="left" pressed')), 'artui-toggle-group');

      expect(host.getAttribute(ERROR)).toContain('2 toggles are pressed');
    });
  });
});

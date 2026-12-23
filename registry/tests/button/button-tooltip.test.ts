import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import '../../components/button/button-element';
import '../../components/tooltip/tooltip-element';
import { mount } from '../helpers';

const ERROR = 'data-artui-error';
const ICON = '<svg viewBox="0 0 24 24"><path d="M0 0h24v24H0z"/></svg>';
const TIP = '<span role="tooltip" popover="manual">Delete list</span>';

const LABEL_TOOLTIP_AROUND = `<artui-tooltip kind="label"><artui-button><button type="button">${ICON}</button></artui-button>${TIP}</artui-tooltip>`;
const TOOLTIP_INSIDE_HOST = `<artui-button><artui-tooltip kind="label"><button type="button">${ICON}</button>${TIP}</artui-tooltip></artui-button>`;
const TOOLTIP_INSIDE_BUTTON = `<artui-button><button type="button"><artui-tooltip kind="label">${ICON}${TIP}</artui-tooltip></button></artui-button>`;

describe('<artui-button> with <artui-tooltip>', () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;
  let warnSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    errorSpy.mockRestore();
    warnSpy.mockRestore();
    document.body.innerHTML = '';
  });

  describe('as the trigger of a label tooltip', () => {
    it('names the icon button by the tooltip', async () => {
      await mount(LABEL_TOOLTIP_AROUND, 'artui-tooltip');

      expect(document.querySelector('artui-button button')).toHaveAccessibleName('Delete list');
    });

    it('reports nothing on the button', async () => {
      await mount(LABEL_TOOLTIP_AROUND, 'artui-tooltip');

      expect(document.querySelector('artui-button')).not.toHaveAttribute(ERROR);
    });

    it('reports nothing on the tooltip', async () => {
      const tooltip = await mount(LABEL_TOOLTIP_AROUND, 'artui-tooltip');

      expect(tooltip).not.toHaveAttribute(ERROR);
    });

    it('logs no error', async () => {
      await mount(LABEL_TOOLTIP_AROUND, 'artui-tooltip');

      expect(errorSpy).not.toHaveBeenCalled();
    });

    it('lets the tooltip show on a button disabled but focusable', async () => {
      const tooltip = await mount(
        `<artui-tooltip kind="label"><artui-button><button type="button" aria-disabled="true">${ICON}</button></artui-button>${TIP}</artui-tooltip>`,
        'artui-tooltip',
      );

      expect(tooltip).not.toHaveAttribute(ERROR);
    });

    it('reports a placeholder tooltip text as the button name', async () => {
      await mount(
        `<artui-tooltip kind="label"><artui-button><button type="button">${ICON}</button></artui-button><span role="tooltip" popover="manual">Click here</span></artui-tooltip>`,
        'artui-tooltip',
      );

      expect(document.querySelector('artui-button')?.getAttribute(ERROR)).toContain('says nothing');
    });
  });

  describe('as the trigger of a description tooltip', () => {
    it('describes the button by the tooltip', async () => {
      await mount(
        '<artui-tooltip kind="description"><artui-button><button type="button">Delete</button></artui-button><span role="tooltip" popover="manual">Removes the list for everyone</span></artui-tooltip>',
        'artui-tooltip',
      );

      expect(document.querySelector('artui-button button')).toHaveAccessibleDescription('Removes the list for everyone');
    });
  });

  describe('the tooltip inside <artui-button>', () => {
    it('tells the author to put the tooltip around <artui-button>', async () => {
      const host = await mount(TOOLTIP_INSIDE_HOST, 'artui-button');

      expect(host.getAttribute(ERROR)).toContain('Put <artui-tooltip> around <artui-button>');
    });

    it('leaves the tooltip without an error of its own', async () => {
      await mount(TOOLTIP_INSIDE_HOST, 'artui-button');

      expect(document.querySelector('artui-tooltip')).not.toHaveAttribute(ERROR);
    });

    it('tells the author to put a tooltip inside the button around <artui-button>', async () => {
      const host = await mount(TOOLTIP_INSIDE_BUTTON, 'artui-button');

      expect(host.getAttribute(ERROR)).toContain('Put <artui-tooltip> around <artui-button>');
    });
  });
});

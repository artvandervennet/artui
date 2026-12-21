import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import '../../components/switch/switch-element';
import { flush, mount } from '../helpers';

const ERROR = 'data-artui-error';
const INPUT = '<input id="sw" name="notifications" type="checkbox" role="switch">';

function page(inner = INPUT, host = ''): string {
  return `<label for="sw">Notifications</label><artui-switch ${host}>${inner}</artui-switch>`;
}

function getInput(): HTMLInputElement {
  return document.getElementById('sw') as HTMLInputElement;
}

async function setPending(isPending: boolean): Promise<void> {
  if (isPending) getInput().setAttribute('aria-busy', 'true');
  else getInput().removeAttribute('aria-busy');
  await flush();
}

describe('<artui-switch>', () => {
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

  describe('switching', () => {
    it('leaves a click to the native checkbox', async () => {
      await mount(page(), 'artui-switch');

      getInput().click();

      expect(getInput().checked).toBe(true);
    });

    it('writes nothing on the input', async () => {
      await mount(page(), 'artui-switch');

      getInput().click();
      await flush();

      expect(getInput().getAttributeNames()).toEqual(['id', 'name', 'type', 'role']);
    });
  });

  describe('pending', () => {
    it('ignores a click while the input is aria-busy', async () => {
      await mount(page(), 'artui-switch');
      await setPending(true);

      getInput().click();

      expect(getInput().checked).toBe(false);
    });

    it('fires no change event for a click while pending', async () => {
      await mount(page(), 'artui-switch');
      await setPending(true);
      const listener = vi.fn();
      getInput().addEventListener('change', listener);

      getInput().click();

      expect(listener).not.toHaveBeenCalled();
    });

    // Frameworks listen high up: React derives onChange from the click itself.
    it('keeps a click while pending from reaching listeners above the host', async () => {
      await mount(page(), 'artui-switch');
      await setPending(true);
      const listener = vi.fn();
      document.body.addEventListener('click', listener);

      getInput().click();

      expect(listener).not.toHaveBeenCalled();
    });

    it('ignores a click on the label while pending', async () => {
      await mount(page(), 'artui-switch');
      await setPending(true);

      (document.querySelector('label') as HTMLLabelElement).click();

      expect(getInput().checked).toBe(false);
    });

    it('keeps the input focusable while pending', async () => {
      await mount(page(), 'artui-switch');
      await setPending(true);

      getInput().focus();

      expect(document.activeElement).toBe(getInput());
    });

    it('takes a click again once pending ends', async () => {
      await mount(page(), 'artui-switch');
      await setPending(true);
      await setPending(false);

      getInput().click();

      expect(getInput().checked).toBe(true);
    });

    it('takes a click on the input while aria-busy is "false"', async () => {
      await mount(page(INPUT.replace('>', ' aria-busy="false">')), 'artui-switch');

      getInput().click();

      expect(getInput().checked).toBe(true);
    });

    it('stops ignoring clicks once it leaves the page', async () => {
      const host = await mount(page(), 'artui-switch');
      await setPending(true);
      const input = getInput();

      host.remove();
      input.click();

      expect(input.checked).toBe(true);
    });
  });

  describe('correct markup', () => {
    it('reports nothing for a switch named by a <label for>', async () => {
      const host = await mount(page(), 'artui-switch');

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('reports nothing for a switch inside its <label>', async () => {
      const host = await mount(
        `<label>Notifications <artui-switch><input type="checkbox" role="switch"></artui-switch></label>`,
        'artui-switch',
      );

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('reports nothing for a switch named by aria-label', async () => {
      const host = await mount(
        '<artui-switch><input type="checkbox" role="switch" aria-label="Dark mode"></artui-switch>',
        'artui-switch',
      );

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('reports nothing for a switch that also has the switch attribute', async () => {
      const host = await mount(page(INPUT.replace('>', ' switch>')), 'artui-switch');

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('reports nothing for a disabled switch', async () => {
      const host = await mount(page(INPUT.replace('>', ' disabled>')), 'artui-switch');

      expect(host).not.toHaveAttribute(ERROR);
    });
  });

  describe('misuse', () => {
    it('reports a host without an input', async () => {
      const host = await mount('<artui-switch></artui-switch>', 'artui-switch');

      expect(host.getAttribute(ERROR)).toBe(
        'Put one <input type="checkbox" role="switch"> directly inside <artui-switch>.',
      );
    });

    it('reports two inputs', async () => {
      const host = await mount(
        page(`${INPUT}<input type="checkbox" role="switch" aria-label="Sounds">`),
        'artui-switch',
      );

      expect(host.getAttribute(ERROR)).toBe(
        'It wraps one switch. Give each <input type="checkbox" role="switch"> its own <artui-switch>.',
      );
    });

    it('reports an input that is not a checkbox', async () => {
      const host = await mount(page('<input id="sw" type="text" role="switch">'), 'artui-switch');

      expect(host.getAttribute(ERROR)).toBe(
        'The input has type="text". A switch is an <input type="checkbox" role="switch">.',
      );
    });

    it('reports an input without a type', async () => {
      const host = await mount(page('<input id="sw" role="switch">'), 'artui-switch');

      expect(host.getAttribute(ERROR)).toBe(
        'The input has type="text". A switch is an <input type="checkbox" role="switch">.',
      );
    });

    it('reports a checkbox without role="switch"', async () => {
      const host = await mount(page('<input id="sw" type="checkbox">'), 'artui-switch');

      expect(host.getAttribute(ERROR)).toBe(
        'The checkbox has no role="switch", so screen readers call it a checkbox. Add role="switch".',
      );
    });

    it('reports a checkbox with only the switch attribute', async () => {
      const host = await mount(page('<input id="sw" type="checkbox" switch>'), 'artui-switch');

      expect(host.getAttribute(ERROR)).toBe(
        'The checkbox has no role="switch", so screen readers call it a checkbox. Add role="switch".',
      );
    });

    it('reports another role', async () => {
      const host = await mount(page('<input id="sw" type="checkbox" role="button">'), 'artui-switch');

      expect(host.getAttribute(ERROR)).toBe(
        'The checkbox has role="button". Use role="switch": the browser then reads its checked state as on or off.',
      );
    });

    it('reports aria-checked on the input', async () => {
      const host = await mount(page(INPUT.replace('>', ' aria-checked="true">')), 'artui-switch');

      expect(host.getAttribute(ERROR)).toBe(
        'Remove aria-checked. The browser reads the state from checked, and an aria-checked that is not kept in step contradicts it.',
      );
    });

    it('reports a switch without a name', async () => {
      const host = await mount(`<artui-switch>${INPUT}</artui-switch>`, 'artui-switch');

      expect(host.getAttribute(ERROR)).toBe(
        'The switch has no accessible name. Add a <label>, aria-label or aria-labelledby.',
      );
    });

    it('reports a <label> next to an aria-label', async () => {
      const host = await mount(page(INPUT.replace('>', ' aria-label="Alerts">')), 'artui-switch');

      expect(host.getAttribute(ERROR)).toBe(
        'The switch has both a <label> and aria-label. Keep one: aria-label replaces the visible label for screen readers.',
      );
    });

    it('reports a switch named "On"', async () => {
      const host = await mount(
        '<artui-switch><input type="checkbox" role="switch" aria-label="On"></artui-switch>',
        'artui-switch',
      );

      expect(host.getAttribute(ERROR)).toBe(
        'The switch is named "On", which is a state, not what it switches. Name what it turns on or off, such as "Notifications": screen readers say "on" or "off" themselves.',
      );
    });

    it('reports a switch named "off" in any case', async () => {
      const host = await mount(
        '<artui-switch><input type="checkbox" role="switch" aria-label="OFF"></artui-switch>',
        'artui-switch',
      );

      expect(host).toHaveAttribute(ERROR);
    });

    it('reports a switch named after its own text-on', async () => {
      const host = await mount(
        '<artui-switch state-text text-on="Aan" text-off="Uit"><input type="checkbox" role="switch" aria-label="Aan"></artui-switch>',
        'artui-switch',
      );

      expect(host).toHaveAttribute(ERROR);
    });

    it('reports a switch named after its own text-off', async () => {
      const host = await mount(
        '<artui-switch state-text text-on="Aan" text-off="Uit"><input type="checkbox" role="switch" aria-label="uit"></artui-switch>',
        'artui-switch',
      );

      expect(host).toHaveAttribute(ERROR);
    });

    it('reports a name that changes with the state', async () => {
      const host = await mount(
        '<artui-switch><input id="sw" type="checkbox" role="switch" aria-label="Sound is off"></artui-switch>',
        'artui-switch',
      );

      getInput().checked = true;
      getInput().setAttribute('aria-label', 'Sound is on');
      await flush();

      expect(host.getAttribute(ERROR)).toBe(
        'The switch\'s name changed from "Sound is off" to "Sound is on" when it switched. Keep one name that says what it switches: screen readers say "on" or "off" themselves.',
      );
    });

    it('accepts a name that changes while the state stays', async () => {
      const host = await mount(
        '<artui-switch><input id="sw" type="checkbox" role="switch" aria-label="Sound"></artui-switch>',
        'artui-switch',
      );

      getInput().setAttribute('aria-label', 'Sounds');
      await flush();

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('accepts a state change that keeps the name', async () => {
      const host = await mount(
        '<artui-switch><input id="sw" type="checkbox" role="switch" aria-label="Sound"></artui-switch>',
        'artui-switch',
      );

      getInput().checked = true;
      getInput().setAttribute('aria-describedby', 'nothing');
      await flush();

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('logs the problem with its WCAG criterion', async () => {
      await mount(page('<input id="sw" type="checkbox">'), 'artui-switch');

      expect(errorSpy).toHaveBeenCalledWith(
        '[artui] <artui-switch> [WCAG 4.1.2]: The checkbox has no role="switch", so screen readers call it a checkbox. Add role="switch".',
      );
    });

    it('clears the report once the markup is fixed', async () => {
      const host = await mount(page('<input id="sw" type="checkbox">'), 'artui-switch');

      getInput().setAttribute('role', 'switch');
      await flush();

      expect(host).not.toHaveAttribute(ERROR);
    });
  });

  describe('a switch in a form with a submit button', () => {
    const WARNING =
      '[artui] <artui-switch>: The switch is in a form with a submit button. A switch takes effect at once; for a setting that applies on submit, use a checkbox (leave out role="switch").';

    it('warns', async () => {
      await mount(`<form>${page()}<button>Save</button></form>`, 'artui-switch');

      expect(warnSpy).toHaveBeenCalledWith(WARNING);
    });

    it('warns about a submit button outside the form that points at it', async () => {
      await mount(
        `<form id="settings">${page()}</form><button type="submit" form="settings">Save</button>`,
        'artui-switch',
      );

      expect(warnSpy).toHaveBeenCalledWith(WARNING);
    });

    it('does not mark the host as misused', async () => {
      const host = await mount(`<form>${page()}<button>Save</button></form>`, 'artui-switch');

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('does not warn in a form without a submit button', async () => {
      await mount(`<form>${page()}<button type="button">Help</button></form>`, 'artui-switch');

      expect(warnSpy).not.toHaveBeenCalled();
    });
  });
});

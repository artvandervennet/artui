import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import '../../components/radio-group/radio-group-element';
import { flush, mount } from '../helpers';

import type { ArtuiRadioGroupElement, RadioGroupChangeDetail } from '../../components/radio-group/radio-group-element';

const ERROR = 'data-artui-error';
const LEGEND = '<legend>Delivery</legend>';
const RADIOS =
  '<label><input type="radio" name="delivery" value="standard"> Standard</label>' +
  '<label><input type="radio" name="delivery" value="express"> Express</label>' +
  '<label><input type="radio" name="delivery" value="pickup"> Pick up</label>';
const REQUIRED_RADIOS =
  '<label><input type="radio" name="delivery" value="standard" required> Standard</label>' +
  '<label><input type="radio" name="delivery" value="express" required> Express</label>';
const MESSAGE = '<p data-artui-error-message id="delivery-error"></p>';

function group(host = '', content = `${LEGEND}${RADIOS}`, fieldset = ''): string {
  return `<form><artui-radio-group ${host}><fieldset ${fieldset}>${content}</fieldset></artui-radio-group></form>`;
}

function getRadio(value: string): HTMLInputElement {
  return document.querySelector(`input[value="${value}"]`) as HTMLInputElement;
}

function getFieldset(): HTMLFieldSetElement {
  return document.querySelector('fieldset') as HTMLFieldSetElement;
}

function getMessage(): HTMLElement {
  return document.querySelector('[data-artui-error-message]') as HTMLElement;
}

function getForm(): HTMLFormElement {
  return document.querySelector('form') as HTMLFormElement;
}

async function choose(value: string): Promise<void> {
  getRadio(value).click();
  await flush();
}

async function submitEmpty(): Promise<void> {
  getForm().checkValidity();
  await flush();
}

function options(count: number): string {
  return Array.from(
    { length: count },
    (_, index) => `<label><input type="radio" name="n" value="v${index}"> Option ${index + 1}</label>`,
  ).join('');
}

describe('<artui-radio-group>', () => {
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

  describe('value', () => {
    it('reflects the checked radio in the value attribute', async () => {
      const host = await mount(
        group('', `${LEGEND}${RADIOS.replace('value="express"', 'value="express" checked')}`),
        'artui-radio-group',
      );

      expect(host).toHaveAttribute('value', 'express');
    });

    it('reflects an empty value when no radio is checked', async () => {
      const host = await mount(group(), 'artui-radio-group');

      expect(host).toHaveAttribute('value', '');
    });

    it('reads the checked radio through the value property', async () => {
      const host = await mount<ArtuiRadioGroupElement>(group(), 'artui-radio-group');
      getRadio('pickup').checked = true;

      expect(host.value).toBe('pickup');
    });

    it('reflects the radio the user checks', async () => {
      const host = await mount(group(), 'artui-radio-group');

      await choose('express');

      expect(host).toHaveAttribute('value', 'express');
    });

    it('checks the radio a value attribute in the markup names', async () => {
      await mount(group('value="pickup"'), 'artui-radio-group');

      expect(getRadio('pickup').checked).toBe(true);
    });

    it('lets a value attribute in the markup win over a checked radio', async () => {
      await mount(
        group('value="pickup"', `${LEGEND}${RADIOS.replace('value="express"', 'value="express" checked')}`),
        'artui-radio-group',
      );

      expect(getRadio('express').checked).toBe(false);
    });

    it('checks the radio a later value attribute names', async () => {
      const host = await mount(group(), 'artui-radio-group');

      host.setAttribute('value', 'express');
      await flush();

      expect(getRadio('express').checked).toBe(true);
    });

    it('checks the radio the value property names', async () => {
      const host = await mount<ArtuiRadioGroupElement>(group(), 'artui-radio-group');

      host.value = 'standard';
      await flush();

      expect(getRadio('standard').checked).toBe(true);
    });

    it('unchecks every radio for an empty value', async () => {
      const host = await mount<ArtuiRadioGroupElement>(group('value="express"'), 'artui-radio-group');

      host.value = '';
      await flush();

      expect(document.querySelector('input:checked')).toBeNull();
    });

    it('fires artui-change with the value the user checks', async () => {
      const host = await mount(group(), 'artui-radio-group');
      const values: string[] = [];
      host.addEventListener('artui-change', (event) =>
        values.push((event as CustomEvent<RadioGroupChangeDetail>).detail.value),
      );

      await choose('pickup');

      expect(values).toEqual(['pickup']);
    });

    it('does not fire artui-change when the page sets the value', async () => {
      const host = await mount<ArtuiRadioGroupElement>(group(), 'artui-radio-group');
      const listener = vi.fn();
      host.addEventListener('artui-change', listener);

      host.value = 'pickup';
      await flush();

      expect(listener).not.toHaveBeenCalled();
    });

    it('reflects the radio a framework puts back after a change it refused', async () => {
      const host = await mount(group('value="standard"'), 'artui-radio-group');
      // As React does for a controlled radio whose parent keeps the old value.
      document.body.addEventListener(
        'change',
        () => {
          getRadio('standard').checked = true;
        },
        { once: true },
      );

      await choose('express');

      expect(host).toHaveAttribute('value', 'standard');
    });
  });

  describe('a required group', () => {
    it('starts every radio at aria-invalid="false"', async () => {
      await mount(group('', `${LEGEND}${MESSAGE}${REQUIRED_RADIOS}`), 'artui-radio-group');

      expect(getRadio('express')).toHaveAttribute('aria-invalid', 'false');
    });

    it('shows no error before the form is submitted', async () => {
      const host = await mount(group('', `${LEGEND}${MESSAGE}${REQUIRED_RADIOS}`), 'artui-radio-group');

      expect(host).not.toHaveAttribute('data-invalid');
    });

    it('marks the host invalid after a submit with nothing chosen', async () => {
      const host = await mount(group('', `${LEGEND}${MESSAGE}${REQUIRED_RADIOS}`), 'artui-radio-group');

      await submitEmpty();

      expect(host).toHaveAttribute('data-invalid');
    });

    it('marks the radios invalid after a submit with nothing chosen', async () => {
      await mount(group('', `${LEGEND}${MESSAGE}${REQUIRED_RADIOS}`), 'artui-radio-group');

      await submitEmpty();

      expect(getRadio('standard')).toHaveAttribute('aria-invalid', 'true');
    });

    it('writes "Choose an option." into an empty error message', async () => {
      await mount(group('', `${LEGEND}${MESSAGE}${REQUIRED_RADIOS}`), 'artui-radio-group');

      await submitEmpty();

      expect(getMessage()).toHaveTextContent('Choose an option.');
    });

    it('writes required-message into an empty error message', async () => {
      await mount(
        group('required-message="Choose how we deliver."', `${LEGEND}${MESSAGE}${REQUIRED_RADIOS}`),
        'artui-radio-group',
      );

      await submitEmpty();

      expect(getMessage()).toHaveTextContent('Choose how we deliver.');
    });

    it('keeps the text an author wrote in the error message', async () => {
      await mount(
        group('', `${LEGEND}<p data-artui-error-message>Pick a delivery.</p>${REQUIRED_RADIOS}`),
        'artui-radio-group',
      );

      await submitEmpty();

      expect(getMessage()).toHaveTextContent('Pick a delivery.');
    });

    it('describes the group with the error message after a failed submit', async () => {
      await mount(
        group('', `${LEGEND}<p id="hint">We ship from Ghent.</p>${MESSAGE}${REQUIRED_RADIOS}`, 'aria-describedby="hint"'),
        'artui-radio-group',
      );

      await submitEmpty();

      expect(getFieldset()).toHaveAttribute('aria-describedby', 'hint delivery-error');
    });

    it('does not describe the group with the hidden error message', async () => {
      await mount(
        group('', `${LEGEND}<p id="hint">We ship from Ghent.</p>${MESSAGE}${REQUIRED_RADIOS}`, 'aria-describedby="hint"'),
        'artui-radio-group',
      );

      expect(getFieldset()).toHaveAttribute('aria-describedby', 'hint');
    });

    it('clears the error once a radio is checked', async () => {
      const host = await mount(group('', `${LEGEND}${MESSAGE}${REQUIRED_RADIOS}`), 'artui-radio-group');
      await submitEmpty();

      await choose('express');

      expect(host).not.toHaveAttribute('data-invalid');
    });

    it('stops describing the group with the error once a radio is checked', async () => {
      await mount(group('', `${LEGEND}${MESSAGE}${REQUIRED_RADIOS}`), 'artui-radio-group');
      await submitEmpty();

      await choose('express');

      expect(getFieldset()).not.toHaveAttribute('aria-describedby');
    });

    it('clears the error when the form is reset', async () => {
      const host = await mount(group('', `${LEGEND}${MESSAGE}${REQUIRED_RADIOS}`), 'artui-radio-group');
      await submitEmpty();

      getForm().reset();
      await flush();

      expect(host).not.toHaveAttribute('data-invalid');
    });
  });

  describe('the error attribute', () => {
    it('marks the host invalid', async () => {
      const host = await mount(group('error="Choose a delivery."', `${LEGEND}${MESSAGE}${RADIOS}`), 'artui-radio-group');

      expect(host).toHaveAttribute('data-invalid');
    });

    it('marks the radios invalid', async () => {
      await mount(group('error="Choose a delivery."', `${LEGEND}${MESSAGE}${RADIOS}`), 'artui-radio-group');

      expect(getRadio('pickup')).toHaveAttribute('aria-invalid', 'true');
    });

    it('writes its text into an empty error message', async () => {
      await mount(group('error="Choose a delivery."', `${LEGEND}${MESSAGE}${RADIOS}`), 'artui-radio-group');

      expect(getMessage()).toHaveTextContent('Choose a delivery.');
    });

    it('describes the group with the error message', async () => {
      await mount(group('error="Choose a delivery."', `${LEGEND}${MESSAGE}${RADIOS}`), 'artui-radio-group');

      expect(getFieldset()).toHaveAttribute('aria-describedby', 'delivery-error');
    });

    it('gives an error message without an id one', async () => {
      await mount(
        group('error="Choose a delivery."', `${LEGEND}<p data-artui-error-message></p>${RADIOS}`),
        'artui-radio-group',
      );

      expect(getFieldset().getAttribute('aria-describedby')).toBe(getMessage().id);
    });

    it('follows a change of the error text', async () => {
      const host = await mount(group('error="Choose a delivery."', `${LEGEND}${MESSAGE}${RADIOS}`), 'artui-radio-group');

      host.setAttribute('error', 'Express is sold out.');
      await flush();

      expect(getMessage()).toHaveTextContent('Express is sold out.');
    });

    it('clears the error when the attribute is removed', async () => {
      const host = await mount(group('error="Choose a delivery."', `${LEGEND}${MESSAGE}${RADIOS}`), 'artui-radio-group');

      host.removeAttribute('error');
      await flush();

      expect(getRadio('pickup')).toHaveAttribute('aria-invalid', 'false');
    });
  });

  describe('development checks', () => {
    it('accepts a fieldset with a legend and labelled radios', async () => {
      const host = await mount(group(), 'artui-radio-group');

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('accepts option cards whose description is wired to the radio', async () => {
      const card =
        '<label><input type="radio" name="d" value="a" aria-labelledby="a-label" aria-describedby="a-desc">' +
        '<span id="a-label">Standard</span><span id="a-desc" data-artui-description>3 to 5 days</span></label>' +
        '<label><input type="radio" name="d" value="b"> Express</label>';
      const host = await mount(group('variant="cards"', `${LEGEND}${card}`), 'artui-radio-group');

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('accepts a fieldset named by aria-labelledby', async () => {
      const host = await mount(
        `<h2 id="title">Delivery</h2>${group('', RADIOS, 'aria-labelledby="title"')}`,
        'artui-radio-group',
      );

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('reports a host without a fieldset', async () => {
      const host = await mount(`<artui-radio-group>${RADIOS}</artui-radio-group>`, 'artui-radio-group');

      expect(host.getAttribute(ERROR)).toContain('<fieldset>');
    });

    it('reports a fieldset without a group name', async () => {
      const host = await mount(group('', RADIOS), 'artui-radio-group');

      expect(host.getAttribute(ERROR)).toContain('<legend>');
    });

    it('reports an empty legend', async () => {
      const host = await mount(group('', `<legend> </legend>${RADIOS}`), 'artui-radio-group');

      expect(host.getAttribute(ERROR)).toContain('<legend>');
    });

    it('reports a group without radios', async () => {
      const host = await mount(group('', LEGEND), 'artui-radio-group');

      expect(host.getAttribute(ERROR)).toContain('no radios');
    });

    it('reports radios that do not share a name', async () => {
      const host = await mount(
        group('', `${LEGEND}${RADIOS.replace('name="delivery" value="pickup"', 'name="other" value="pickup"')}`),
        'artui-radio-group',
      );

      expect(host.getAttribute(ERROR)).toContain('same name');
    });

    it('reports a radio without a name', async () => {
      const host = await mount(
        group('', `${LEGEND}${RADIOS.replace('name="delivery" value="pickup"', 'value="pickup"')}`),
        'artui-radio-group',
      );

      expect(host.getAttribute(ERROR)).toContain('same name');
    });

    it('reports a radio without a label', async () => {
      const host = await mount(
        group('', `${LEGEND}${RADIOS}<input type="radio" name="delivery" value="drone">`),
        'artui-radio-group',
      );

      expect(host.getAttribute(ERROR)).toContain('"drone"');
    });

    it('reports two radios with the same value', async () => {
      const host = await mount(
        group('', `${LEGEND}${RADIOS.replace('value="pickup"', 'value="express"')}`),
        'artui-radio-group',
      );

      expect(host.getAttribute(ERROR)).toContain('value="express"');
    });

    it('reports a link inside an option label', async () => {
      const host = await mount(
        group('', `${LEGEND}${RADIOS.replace('Pick up', 'Pick up (<a href="/shops">shops</a>)')}`),
        'artui-radio-group',
      );

      expect(host.getAttribute(ERROR)).toContain('interactive');
    });

    it('reports a description that is not wired to its radio', async () => {
      const host = await mount(
        group('', `${LEGEND}${RADIOS.replace('Pick up', 'Pick up <span data-artui-description>In one of our shops</span>')}`),
        'artui-radio-group',
      );

      expect(host.getAttribute(ERROR)).toContain('aria-describedby');
    });

    it('reports an error attribute with nowhere to show it', async () => {
      const host = await mount(group('error="Choose a delivery."'), 'artui-radio-group');

      expect(host.getAttribute(ERROR)).toContain('data-artui-error-message');
    });

    it('warns about a group with one radio', async () => {
      await mount(group('', `${LEGEND}<label><input type="radio" name="a" value="yes"> Yes</label>`), 'artui-radio-group');

      expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('checkbox'));
    });

    it('does not mark a group with one radio as misused', async () => {
      const host = await mount(
        group('', `${LEGEND}<label><input type="radio" name="a" value="yes"> Yes</label>`),
        'artui-radio-group',
      );

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('warns about a group with more than seven radios', async () => {
      await mount(group('', `${LEGEND}${options(8)}`), 'artui-radio-group');

      expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('<select>'));
    });

    it('does not warn about a group with seven radios', async () => {
      await mount(group('', `${LEGEND}${options(7)}`), 'artui-radio-group');

      expect(warnSpy).not.toHaveBeenCalled();
    });

    it('logs the WCAG criterion with the error', async () => {
      await mount(group('', RADIOS), 'artui-radio-group');

      expect(errorSpy).toHaveBeenCalledWith(expect.stringContaining('[WCAG 1.3.1]'));
    });
  });

  describe('cleanup', () => {
    it('stops reflecting the value once removed from the page', async () => {
      const host = await mount(group(), 'artui-radio-group');
      const fieldset = getFieldset();
      host.remove();
      document.body.append(fieldset);

      getRadio('express').click();
      await flush();

      expect(host).toHaveAttribute('value', '');
    });
  });
});

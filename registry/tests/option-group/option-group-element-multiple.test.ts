// Several choices: <artui-option-group multiple>, around checkboxes.
// option-group-element.test.ts covers the radios.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import '../../components/option-group/option-group-element';
import { flush, mount } from '../helpers';

import type { ArtuiOptionGroupElement } from '../../components/option-group/option-group-element';

const ERROR = 'data-artui-error';
const LEGEND = '<legend>Toppings</legend>';

function option(value: string, extra = '', description = ''): string {
  const describe = description ? `<p data-artui-description>${description}</p>` : '';
  return `<div><input type="checkbox" id="${value}" name="toppings" value="${value}" ${extra}><label for="${value}">${value}</label>${describe}</div>`;
}

const OPTIONS = option('cheese') + option('ham') + option('olives');
const SELECT_ALL = '<div data-artui-select-all><input type="checkbox" id="all"><label for="all">Select all</label></div>';

function page(host = '', inner = OPTIONS, legend = LEGEND): string {
  return `<form><artui-option-group multiple ${host}><fieldset>${legend}${inner}</fieldset></artui-option-group><button type="button" id="after">After</button></form>`;
}

function mountGroup(host = '', inner = OPTIONS, legend = LEGEND): Promise<ArtuiOptionGroupElement> {
  return mount<ArtuiOptionGroupElement>(page(host, inner, legend), 'artui-option-group');
}

function box(id: string): HTMLInputElement {
  return document.getElementById(id) as HTMLInputElement;
}

function fieldset(): HTMLFieldSetElement {
  return document.querySelector('fieldset') as HTMLFieldSetElement;
}

function form(): HTMLFormElement {
  return document.querySelector('form') as HTMLFormElement;
}

function validationMessage(): Element | null {
  return document.querySelector('[data-artui-validation-message]');
}

async function click(target: HTMLElement): Promise<void> {
  target.click();
  await flush();
}

function liveRegion(host: Element): Element {
  return host.shadowRoot?.querySelector('[role="status"]') as Element;
}

async function announced(host: Element): Promise<string> {
  await flush();
  return liveRegion(host).textContent ?? '';
}

function describedBy(element: Element): string[] {
  return (element.getAttribute('aria-describedby') ?? '').split(/\s+/).filter(Boolean);
}

describe('<artui-option-group multiple>', () => {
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

  describe('descriptions and messages', () => {
    it("points a checkbox's aria-describedby at its description", async () => {
      await mountGroup('', option('cheese', '', 'Aged cheddar'));

      expect(box('cheese')).toHaveAccessibleDescription('Aged cheddar');
    });

    it('keeps an aria-describedby the page wrote next to the description', async () => {
      await mountGroup('', `<p id="note">Note</p>${option('cheese', 'aria-describedby="note"', 'Aged cheddar')}`);

      expect(box('cheese')).toHaveAccessibleDescription('Note Aged cheddar');
    });

    it("points the fieldset's aria-describedby at the hint", async () => {
      await mountGroup('', `<p data-artui-hint>Choose any.</p>${OPTIONS}`);

      expect(fieldset()).toHaveAccessibleDescription('Choose any.');
    });

    it("points the fieldset's aria-describedby at an error message with text", async () => {
      await mountGroup('', `<p data-artui-hint>Choose any.</p><p data-artui-error-message>Pick again.</p>${OPTIONS}`);

      expect(fieldset()).toHaveAccessibleDescription('Choose any. Pick again.');
    });

    it('leaves an empty error message out of the description', async () => {
      await mountGroup('', `<p data-artui-hint>Choose any.</p><p data-artui-error-message></p>${OPTIONS}`);

      expect(describedBy(fieldset())).toHaveLength(1);
    });

    it('marks the host data-invalid while an error message has text', async () => {
      const host = await mountGroup('', `<p data-artui-error-message>Pick again.</p>${OPTIONS}`);

      expect(host).toHaveAttribute('data-invalid');
    });

    it('marks the checkboxes aria-invalid while an error message has text', async () => {
      await mountGroup('', `<p data-artui-error-message>Pick again.</p>${OPTIONS}`);

      expect(box('ham')).toHaveAttribute('aria-invalid', 'true');
    });

    it('clears aria-invalid once the error message is emptied', async () => {
      await mountGroup('', `<p data-artui-error-message>Pick again.</p>${OPTIONS}`);

      (document.querySelector('[data-artui-error-message]') as Element).textContent = '';
      await flush();

      expect(box('ham')).not.toHaveAttribute('aria-invalid');
    });

    it('writes the error attribute into an empty error message', async () => {
      await mountGroup('error="We are out of olives."', `<p data-artui-error-message></p>${OPTIONS}`);

      expect(document.querySelector('[data-artui-error-message]')).toHaveTextContent('We are out of olives.');
    });

    it('marks the checkboxes aria-invalid for the error attribute', async () => {
      await mountGroup('error="We are out of olives."', `<p data-artui-error-message></p>${OPTIONS}`);

      expect(box('ham')).toHaveAttribute('aria-invalid', 'true');
    });
  });

  describe('value', () => {
    it('lists the checked values in document order', async () => {
      const host = await mountGroup('', option('cheese', 'checked') + option('ham') + option('olives', 'checked'));

      expect(host.value).toEqual(['cheese', 'olives']);
    });

    it('leaves the select-all checkbox out of the value', async () => {
      const host = await mountGroup('', SELECT_ALL + option('cheese', 'checked'));

      expect(host.value).toEqual(['cheese']);
    });

    it('checks exactly the listed boxes when value is set', async () => {
      const host = await mountGroup('', option('cheese', 'checked') + option('ham'));

      host.value = ['ham'];

      expect([box('cheese').checked, box('ham').checked]).toEqual([false, true]);
    });

    it('fires artui-change with the checked values when the user ticks a box', async () => {
      const host = await mountGroup();
      const listener = vi.fn();
      host.addEventListener('artui-change', (event) => listener((event as CustomEvent).detail));

      await click(box('ham'));

      expect(listener).toHaveBeenCalledWith({ value: ['ham'] });
    });

    it('checks the boxes the host value lists', async () => {
      await mountGroup(`value='["olives"]'`);

      expect(box('olives').checked).toBe(true);
    });

    it('puts a box back when the host value does not follow a click', async () => {
      await mountGroup(`value='["olives"]'`);

      await click(box('ham'));

      expect(box('ham').checked).toBe(false);
    });

    // React rewrites name and type on a clicked box before input and change fire.
    it('keeps a click when another attribute changes before the change event', async () => {
      await mountGroup(`value='["olives"]'`);

      box('ham').checked = true;
      box('ham').setAttribute('name', 'toppings');
      await flush();

      expect(box('ham').checked).toBe(true);
    });

    it('follows a new host value', async () => {
      const host = await mountGroup(`value='["olives"]'`);

      host.setAttribute('value', '["cheese"]');
      await flush();

      expect([box('cheese').checked, box('olives').checked]).toEqual([true, false]);
    });

    it('still submits the checked boxes with the form', async () => {
      await mountGroup('', option('cheese', 'checked') + option('ham'));

      expect(new FormData(form()).getAll('toppings')).toEqual(['cheese']);
    });
  });

  describe('select all', () => {
    function selectAll(): HTMLInputElement {
      return box('all');
    }

    it('leaves select-all unchecked while no box is checked', async () => {
      await mountGroup('', SELECT_ALL + OPTIONS);

      expect([selectAll().checked, selectAll().indeterminate]).toEqual([false, false]);
    });

    it('makes select-all mixed while some boxes are checked', async () => {
      await mountGroup('', SELECT_ALL + option('cheese', 'checked') + option('ham'));

      expect(selectAll().indeterminate).toBe(true);
    });

    it('checks select-all while every box is checked', async () => {
      await mountGroup('', SELECT_ALL + option('cheese', 'checked') + option('ham', 'checked'));

      expect([selectAll().checked, selectAll().indeterminate]).toEqual([true, false]);
    });

    it('follows a box the user ticks', async () => {
      await mountGroup('', SELECT_ALL + option('cheese') + option('ham'));

      await click(box('cheese'));

      expect(selectAll().indeterminate).toBe(true);
    });

    // React rewrites name and type on a clicked box before input and change fire.
    it('keeps a click on select-all when another attribute changes before the change event', async () => {
      await mountGroup('', SELECT_ALL + OPTIONS);

      selectAll().checked = true;
      selectAll().setAttribute('type', 'checkbox');
      await flush();

      expect(selectAll().checked).toBe(true);
    });

    it('checks every box when it is ticked', async () => {
      const host = await mountGroup('', SELECT_ALL + OPTIONS);

      await click(selectAll());

      expect(host.value).toEqual(['cheese', 'ham', 'olives']);
    });

    it('checks every box when it is ticked while mixed', async () => {
      const host = await mountGroup('', SELECT_ALL + option('cheese', 'checked') + option('ham'));

      await click(selectAll());

      expect(host.value).toEqual(['cheese', 'ham']);
    });

    it('unchecks every box when it is unticked', async () => {
      const host = await mountGroup('', SELECT_ALL + option('cheese', 'checked') + option('ham', 'checked'));

      await click(selectAll());

      expect(host.value).toEqual([]);
    });

    it('leaves a disabled box alone', async () => {
      await mountGroup('', SELECT_ALL + option('cheese') + option('ham', 'disabled'));

      await click(selectAll());

      expect(box('ham').checked).toBe(false);
    });

    it('counts only enabled boxes for its own state', async () => {
      await mountGroup('', SELECT_ALL + option('cheese', 'checked') + option('ham', 'disabled'));

      expect(selectAll().checked).toBe(true);
    });

    it('fires one artui-change with every value', async () => {
      const host = await mountGroup('', SELECT_ALL + OPTIONS);
      const listener = vi.fn();
      host.addEventListener('artui-change', (event) => listener((event as CustomEvent).detail));

      await click(selectAll());

      expect(listener.mock.calls).toEqual([[{ value: ['cheese', 'ham', 'olives'] }]]);
    });

    it('fires change on each box it ticks', async () => {
      await mountGroup('', SELECT_ALL + OPTIONS);
      const changed: string[] = [];
      fieldset().addEventListener('change', (event) => changed.push((event.target as HTMLInputElement).id));

      await click(selectAll());

      expect(changed).toEqual(['all', 'cheese', 'ham', 'olives']);
    });

    it('is not submitted with the form', async () => {
      await mountGroup('', SELECT_ALL + option('cheese', 'checked'));

      expect([...new FormData(form()).keys()]).toEqual(['toppings']);
    });
  });

  describe('how many to choose', () => {
    it('makes the form invalid while a required group has nothing checked', async () => {
      await mountGroup('required');

      expect(form().checkValidity()).toBe(false);
    });

    it('says "Select at least 1." on the first box of a required group', async () => {
      await mountGroup('required');

      expect(box('cheese').validationMessage).toBe('Select at least 1.');
    });

    it('asks for min boxes', async () => {
      await mountGroup('min="2"', option('cheese', 'checked') + option('ham') + option('olives'));

      expect(box('cheese').validationMessage).toBe('Select at least 2.');
    });

    it('is valid once enough boxes are checked', async () => {
      await mountGroup('min="2"', option('cheese', 'checked') + option('ham') + option('olives'));

      await click(box('ham'));

      expect(form().checkValidity()).toBe(true);
    });

    it('is invalid above max', async () => {
      await mountGroup('max="1"', option('cheese', 'checked') + option('ham', 'checked'));

      expect(box('cheese').validationMessage).toBe('Select no more than 1.');
    });

    it('uses min-message with the number filled in', async () => {
      await mountGroup('min="2" min-message="Kies er minstens {min}."');

      expect(box('cheese').validationMessage).toBe('Kies er minstens 2.');
    });

    it('uses max-message with the number filled in', async () => {
      await mountGroup('max="1" max-message="Kies er hoogstens {max}."', option('cheese', 'checked') + option('ham', 'checked'));

      expect(box('cheese').validationMessage).toBe('Kies er hoogstens 1.');
    });

    it('puts the message on the first box that is not disabled', async () => {
      await mountGroup('required', option('cheese', 'disabled') + option('ham'));

      expect(box('ham').validationMessage).toBe('Select at least 1.');
    });

    it('shows no message before the user has done anything', async () => {
      await mountGroup('required');

      expect(validationMessage()?.textContent ?? '').toBe('');
    });

    it('shows the message once the form is checked', async () => {
      await mountGroup('required');

      form().checkValidity();
      await flush();

      expect(validationMessage()).toHaveTextContent('Select at least 1.');
    });

    it('describes the fieldset with the message once it shows', async () => {
      await mountGroup('required', `<p data-artui-hint>Choose one or more.</p>${OPTIONS}`);

      form().checkValidity();
      await flush();

      expect(fieldset()).toHaveAccessibleDescription('Choose one or more. Select at least 1.');
    });

    it('marks the host data-invalid while the message shows', async () => {
      const host = await mountGroup('required');

      form().checkValidity();
      await flush();

      expect(host).toHaveAttribute('data-invalid');
    });

    it('clears the message once enough boxes are checked', async () => {
      await mountGroup('required');
      form().checkValidity();
      await flush();

      await click(box('ham'));

      expect(validationMessage()).toHaveTextContent('');
    });

    it('shows the max message as soon as one box too many is ticked', async () => {
      await mountGroup('max="1"', option('cheese', 'checked') + option('ham'));

      await click(box('ham'));

      expect(validationMessage()).toHaveTextContent('Select no more than 1.');
    });

    it('keeps the other boxes enabled at max', async () => {
      await mountGroup('max="1"', option('cheese', 'checked') + option('ham'));

      expect(box('ham')).not.toHaveAttribute('disabled');
    });

    it('announces the max message when a box too many is ticked', async () => {
      const host = await mountGroup('max="1"', option('cheese', 'checked') + option('ham'));

      await click(box('ham'));

      expect(await announced(host)).toBe('Select no more than 1.');
    });

    it('shows the min message when focus leaves the group after a change', async () => {
      await mountGroup('min="2"');
      box('cheese').focus();
      await click(box('cheese'));

      document.getElementById('after')?.focus();
      await flush();

      expect(validationMessage()).toHaveTextContent('Select at least 2.');
    });

    it('announces the min message when focus leaves the group after a change', async () => {
      const host = await mountGroup('min="2"');
      box('cheese').focus();
      await click(box('cheese'));

      document.getElementById('after')?.focus();

      expect(await announced(host)).toBe('Select at least 2.');
    });

    it('stays quiet when focus moves between its own boxes', async () => {
      await mountGroup('min="2"');
      box('cheese').focus();
      await click(box('cheese'));

      box('ham').focus();
      await flush();

      expect(validationMessage()?.textContent ?? '').toBe('');
    });

    it('stays quiet when focus leaves a group the user has not changed', async () => {
      await mountGroup('min="2"');
      box('cheese').focus();

      document.getElementById('after')?.focus();
      await flush();

      expect(validationMessage()?.textContent ?? '').toBe('');
    });

    it('hides the message again after the form is reset', async () => {
      await mountGroup('required');
      form().checkValidity();
      await flush();

      form().reset();
      await new Promise((resolve) => setTimeout(resolve, 10));

      expect(validationMessage()).toHaveTextContent('');
    });

    it('uses a validation message element that is already there', async () => {
      await mountGroup('required', `<p data-artui-validation-message id="msg"></p>${OPTIONS}`);

      form().checkValidity();
      await flush();

      expect(document.querySelectorAll('[data-artui-validation-message]')).toHaveLength(1);
    });
  });

  describe('development checks', () => {
    it('reports nothing for correct markup', async () => {
      const host = await mountGroup('required', `<p data-artui-hint>Choose one or more.</p>${SELECT_ALL}${OPTIONS}`);

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('warns about nothing for correct markup', async () => {
      await mountGroup('max="2"', `<p data-artui-hint>Choose up to 2.</p>${OPTIONS}`);

      expect(warnSpy).not.toHaveBeenCalled();
    });

    it('accepts a label around the box that names it through aria-labelledby', async () => {
      const host = await mountGroup(
        '',
        '<label><input type="checkbox" value="ham" aria-labelledby="ham-title"><span id="ham-title">Ham</span><span data-artui-description>From the farm</span></label>',
      );

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('accepts a fieldset named by aria-labelledby instead of a legend', async () => {
      const host = await mountGroup('', OPTIONS, '');

      fieldset().setAttribute('aria-labelledby', 'heading');
      fieldset().insertAdjacentHTML('beforebegin', '<h2 id="heading">Toppings</h2>');
      await flush();

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('reports a description inside the label that becomes part of the name', async () => {
      const host = await mountGroup(
        '',
        '<label><input type="checkbox" value="ham">Ham <span data-artui-description>From the farm</span></label>',
      );

      expect(host.getAttribute(ERROR)).toContain('part of its name');
    });

    it('reports radios in a group with multiple', async () => {
      const host = await mountGroup(
        '',
        '<label><input type="radio" name="t" value="a"> A</label><label><input type="radio" name="t" value="b"> B</label>',
      );

      expect(host.getAttribute(ERROR)).toContain('remove multiple');
    });

    it('reports required-message on a group with multiple', async () => {
      const host = await mountGroup('required required-message="Choose a topping."');

      expect(host.getAttribute(ERROR)).toContain('required-message only works without multiple');
    });

    it('reports a group without a fieldset', async () => {
      const host = await mount(`<artui-option-group multiple>${OPTIONS}</artui-option-group>`, 'artui-option-group');

      expect(host.getAttribute(ERROR)).toContain('<fieldset>');
    });

    it('says a single checkbox needs no group', async () => {
      const host = await mount(`<artui-option-group multiple>${option('terms')}</artui-option-group>`, 'artui-option-group');

      expect(host.getAttribute(ERROR)).toContain('A single checkbox needs no <artui-option-group multiple>');
    });

    it('reports a fieldset without a legend', async () => {
      const host = await mountGroup('', OPTIONS, '');

      expect(host.getAttribute(ERROR)).toContain('<legend>');
    });

    it('reports an empty legend', async () => {
      const host = await mountGroup('', OPTIONS, '<legend> </legend>');

      expect(host.getAttribute(ERROR)).toContain('The <legend> says nothing');
    });

    it('reports a group without checkboxes', async () => {
      const host = await mountGroup('', '<p>Nothing</p>');

      expect(host.getAttribute(ERROR)).toContain('no checkboxes');
    });

    it('reports a checkbox without a label', async () => {
      const host = await mountGroup('', '<input type="checkbox" name="toppings" value="cheese">');

      expect(host.getAttribute(ERROR)).toContain('has no accessible name');
    });

    it('reports a link inside a label', async () => {
      const host = await mountGroup(
        '',
        '<div><input type="checkbox" id="terms" value="terms"><label for="terms">I accept the <a href="/terms">terms</a></label></div>',
      );

      expect(host.getAttribute(ERROR)).toContain('<a>');
    });

    it('reports two boxes with the same value', async () => {
      const host = await mountGroup('', option('cheese') + '<div><input type="checkbox" id="c2" value="cheese"><label for="c2">More cheese</label></div>');

      expect(host.getAttribute(ERROR)).toContain('Two checkboxes have value="cheese"');
    });

    it('reports a box without a value', async () => {
      const host = await mountGroup('', '<div><input type="checkbox" id="c"><label for="c">Cheese</label></div>');

      expect(host.getAttribute(ERROR)).toContain('has no value');
    });

    it('reports min above the number of boxes', async () => {
      const host = await mountGroup('min="4"');

      expect(host.getAttribute(ERROR)).toContain('min="4"');
    });

    it('reports max below min', async () => {
      const host = await mountGroup('min="2" max="1"');

      expect(host.getAttribute(ERROR)).toContain('max="1" is below min="2"');
    });

    it('reports a min that is not a whole number', async () => {
      const host = await mountGroup('min="two"');

      expect(host.getAttribute(ERROR)).toContain('min="two"');
    });

    it('reports a select-all checkbox next to max', async () => {
      const host = await mountGroup('max="2"', `<p data-artui-hint>Choose up to 2.</p>${SELECT_ALL}${OPTIONS}`);

      expect(host.getAttribute(ERROR)).toContain('select-all');
    });

    it('reports a host value that is not a JSON list', async () => {
      const host = await mountGroup('value="cheese ham"');

      expect(host.getAttribute(ERROR)).toContain('value="cheese ham"');
    });

    it('warns about required on one checkbox of the group', async () => {
      await mountGroup('', option('cheese', 'required') + option('ham'));

      expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('put required on <artui-option-group multiple>'));
    });

    it('warns about max without a hint', async () => {
      await mountGroup('max="2"');

      expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('[WCAG 3.3.2]'));
    });

    it('warns about a select-all checkbox with a name', async () => {
      await mountGroup('', '<div data-artui-select-all><input type="checkbox" id="all" name="all"><label for="all">Select all</label></div>' + OPTIONS);

      expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('The select-all checkbox has a name'));
    });

    it('clears the report once the markup is fixed', async () => {
      const host = await mountGroup('', OPTIONS, '');

      fieldset().prepend(Object.assign(document.createElement('legend'), { textContent: 'Toppings' }));
      await flush();

      expect(host).not.toHaveAttribute(ERROR);
    });
  });
});

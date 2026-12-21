import { fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import '../../components/select/select-element';
import { flush, mount, withinShadow } from '../helpers';

const ERROR = 'data-artui-error';

const OPTIONS =
  '<option value="be">Belgium</option><option value="nl">Netherlands</option><option value="fr" disabled>France</option>';

/** `<artui-select>` around a named `<select multiple>`; pass extra attributes or other options. */
function multiple({ host = '', select = '', options = OPTIONS } = {}): string {
  return `<artui-select ${host}><select multiple name="countries" aria-label="Countries" ${select}>${options}</select></artui-select>`;
}

function trigger(host: HTMLElement): HTMLElement {
  return withinShadow(host).getByRole('button', { name: 'Countries' });
}

function select(host: HTMLElement): HTMLSelectElement {
  return host.querySelector('select') as HTMLSelectElement;
}

function selectedValues(host: HTMLElement): string[] {
  return Array.from(select(host).selectedOptions, (option) => option.value);
}

function activeElement(host: HTMLElement): Element | null {
  return host.shadowRoot?.activeElement ?? null;
}

/**
 * What a controlled owner that refuses the next change does: it puts the
 * selection back a microtask after the change event, as the Vue layer does,
 * and fires change so the element redraws.
 */
function refuseNextChange(host: HTMLElement): void {
  const element = select(host);
  const before = Array.from(element.options, (option) => option.selected);
  element.addEventListener(
    'change',
    () => {
      queueMicrotask(() => {
        for (const [index, option] of Array.from(element.options).entries()) option.selected = before[index] ?? false;
        element.dispatchEvent(new Event('change', { bubbles: true }));
      });
    },
    { once: true },
  );
}

async function mountOpen(html = multiple()): Promise<HTMLElement> {
  const host = await mount(html, 'artui-select');
  await userEvent.click(trigger(host));
  return host;
}

describe('<artui-select>', () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    errorSpy.mockRestore();
    document.body.innerHTML = '';
  });

  describe('single select', () => {
    it('keeps showing the native select', async () => {
      const host = await mount('<artui-select><select aria-label="Country"><option value="be">Belgium</option></select></artui-select>', 'artui-select');

      expect(select(host).assignedSlot).not.toBeNull();
    });

    it('draws no listbox UI of its own', async () => {
      const host = await mount('<artui-select><select aria-label="Country"><option value="be">Belgium</option></select></artui-select>', 'artui-select');

      expect(withinShadow(host).queryByRole('button')).toBeNull();
    });

    it('accepts a select named by a <label for>', async () => {
      const host = await mount('<label for="country">Country</label><artui-select><select id="country"><option value="be">Belgium</option></select></artui-select>', 'artui-select');

      expect(host).not.toHaveAttribute(ERROR);
    });
  });

  describe('multiple select: what it draws', () => {
    it('stops rendering the native select', async () => {
      const host = await mount(multiple(), 'artui-select');

      expect(select(host).assignedSlot).toBeNull();
    });

    it('still submits the native select with its form', async () => {
      await mount(`<form>${multiple({ options: '<option value="be" selected>Belgium</option><option value="nl">Netherlands</option>' })}</form>`, 'artui-select');

      expect(new FormData(document.querySelector('form') as HTMLFormElement).getAll('countries')).toEqual(['be']);
    });

    it('names the trigger after the aria-label of the select', async () => {
      const host = await mount(multiple(), 'artui-select');

      expect(withinShadow(host).getByRole('button', { name: 'Countries' })).toBeInTheDocument();
    });

    it('names the trigger after the aria-labelledby text of the select', async () => {
      const host = await mount('<span id="countries-label">Where to</span><artui-select><select multiple aria-labelledby="countries-label"><option value="be">Belgium</option></select></artui-select>', 'artui-select');

      expect(withinShadow(host).getByRole('button', { name: 'Where to' })).toBeInTheDocument();
    });

    it('names the trigger after the <label> of the select', async () => {
      const host = await mount('<label for="countries">Destinations</label><artui-select><select multiple id="countries"><option value="be">Belgium</option></select></artui-select>', 'artui-select');

      expect(withinShadow(host).getByRole('button', { name: 'Destinations' })).toBeInTheDocument();
    });

    it('leaves the option text out of a name from a wrapping <label>', async () => {
      const host = await mount('<label>Destinations <artui-select><select multiple><option value="be">Belgium</option></select></artui-select></label>', 'artui-select');

      expect(withinShadow(host).getByRole('button', { name: 'Destinations' })).toBeInTheDocument();
    });

    it('renames the trigger when the text of its <label> changes', async () => {
      const host = await mount('<label for="countries">Destinations</label><artui-select><select multiple id="countries"><option value="be">Belgium</option></select></artui-select>', 'artui-select');

      (document.querySelector('label') as HTMLLabelElement).textContent = 'Bestemmingen';
      await flush();

      expect(withinShadow(host).getByRole('button', { name: 'Bestemmingen' })).toBeInTheDocument();
    });

    it('renames the trigger when the aria-labelledby text changes', async () => {
      const host = await mount('<span id="countries-label">Where to</span><artui-select><select multiple aria-labelledby="countries-label"><option value="be">Belgium</option></select></artui-select>', 'artui-select');

      (document.getElementById('countries-label')?.firstChild as Text).data = 'Waarheen';
      await flush();

      expect(withinShadow(host).getByRole('button', { name: 'Waarheen' })).toBeInTheDocument();
    });

    it('marks the trigger as opening a listbox', async () => {
      const host = await mount(multiple(), 'artui-select');

      expect(trigger(host)).toHaveAttribute('aria-haspopup', 'listbox');
    });

    it('marks the trigger as collapsed while closed', async () => {
      const host = await mount(multiple(), 'artui-select');

      expect(trigger(host)).toHaveAttribute('aria-expanded', 'false');
    });

    it('keeps the listbox out of the page while closed', async () => {
      const host = await mount(multiple(), 'artui-select');

      expect(withinShadow(host).queryByRole('listbox')).toBeNull();
    });

    it('draws a chip with a remove button for each selected option', async () => {
      const host = await mount(multiple({ options: '<option value="be" selected>Belgium</option>' }), 'artui-select');

      expect(withinShadow(host).getByRole('button', { name: 'Remove Belgium' })).toBeInTheDocument();
    });

    it('shows the placeholder while nothing is selected', async () => {
      const host = await mount(multiple({ host: 'placeholder="Pick countries"' }), 'artui-select');

      expect(host.shadowRoot?.querySelector('.artui-select-field')).toHaveTextContent('Pick countries');
    });

    it('hides the placeholder once something is selected', async () => {
      const host = await mount(multiple({ options: '<option value="be" selected>Belgium</option>' }), 'artui-select');

      expect(host.shadowRoot?.querySelector('.artui-select-field')).not.toHaveTextContent('Select options');
    });

    it('describes the selection on the trigger', async () => {
      const host = await mount(multiple({ options: '<option value="be" selected>Belgium</option><option value="nl" selected>Netherlands</option>' }), 'artui-select');

      expect(trigger(host)).toHaveAccessibleDescription('2 selected: Belgium, Netherlands');
    });

    it('describes an empty selection on the trigger', async () => {
      const host = await mount(multiple(), 'artui-select');

      expect(trigger(host)).toHaveAccessibleDescription('None selected');
    });

    it('turns an <optgroup> into a named group', async () => {
      const host = await mountOpen(multiple({ options: '<optgroup label="Benelux"><option value="be">Belgium</option></optgroup>' }));

      expect(withinShadow(host).getByRole('group', { name: 'Benelux' })).toBeInTheDocument();
    });

    it('hides the visible group header from assistive technology', async () => {
      const host = await mountOpen(multiple({ options: '<optgroup label="Benelux"><option value="be">Belgium</option></optgroup>' }));

      expect(host.shadowRoot?.querySelector('.artui-select-group-label')).toHaveAttribute('aria-hidden', 'true');
    });

    it('disables the options of a disabled <optgroup>', async () => {
      const host = await mountOpen(multiple({ options: '<option value="fr">France</option><optgroup label="Benelux" disabled><option value="be">Belgium</option></optgroup>' }));

      expect(withinShadow(host).getByRole('option', { name: 'Belgium' })).toHaveAttribute('aria-disabled', 'true');
    });

    it('disables the trigger of a disabled select', async () => {
      const host = await mount(multiple({ select: 'disabled' }), 'artui-select');

      expect(trigger(host)).toBeDisabled();
    });

    it('disables the remove buttons of a disabled select', async () => {
      const host = await mount(multiple({ select: 'disabled', options: '<option value="be" selected>Belgium</option>' }), 'artui-select');

      expect(withinShadow(host).getByRole('button', { name: 'Remove Belgium' })).toBeDisabled();
    });

    it('shows an option that is added later', async () => {
      const host = await mountOpen();

      select(host).insertAdjacentHTML('beforeend', '<option value="lu">Luxembourg</option>');
      await flush();

      expect(withinShadow(host).getByRole('option', { name: 'Luxembourg' })).toBeInTheDocument();
    });

    it('draws the open listbox as a fixed overlay', async () => {
      const host = await mountOpen();

      expect(withinShadow(host).getByRole('listbox')).toHaveStyle({ position: 'fixed' });
    });
  });

  describe('multiple select: styling hooks', () => {
    it('adds the selected part to a selected option', async () => {
      const host = await mountOpen(multiple({ options: '<option value="be" selected>Belgium</option>' }));

      expect(withinShadow(host).getByRole('option', { name: 'Belgium' })).toHaveAttribute('part', 'option selected');
    });

    it('drops the selected part when the option is deselected', async () => {
      const host = await mountOpen(multiple({ options: '<option value="be" selected>Belgium</option>' }));

      await userEvent.click(withinShadow(host).getByRole('option', { name: 'Belgium' }));

      expect(withinShadow(host).getByRole('option', { name: 'Belgium' })).toHaveAttribute('part', 'option');
    });

    it('adds the disabled part to a disabled option', async () => {
      const host = await mountOpen();

      expect(withinShadow(host).getByRole('option', { name: 'France' })).toHaveAttribute('part', 'option disabled');
    });

    it('exposes the visible group label as a part', async () => {
      const host = await mountOpen(multiple({ options: '<optgroup label="Benelux"><option value="be">Belgium</option></optgroup>' }));

      expect(host.shadowRoot?.querySelector('[part="group-label"]')).toHaveTextContent('Benelux');
    });

    it('exposes the caret as a part', async () => {
      const host = await mount(multiple(), 'artui-select');

      expect(trigger(host).querySelector('[part="caret"]')).not.toBeNull();
    });

    it('exposes the remove button of a tag as a part', async () => {
      const host = await mount(multiple({ options: '<option value="be" selected>Belgium</option>' }), 'artui-select');

      expect(withinShadow(host).getByRole('button', { name: 'Remove Belgium' })).toHaveAttribute('part', 'tag-remove');
    });

    it('exposes the clear-all button as a part', async () => {
      const host = await mount(multiple({ host: 'show-clear-all', options: '<option value="be" selected>Belgium</option>' }), 'artui-select');

      expect(withinShadow(host).getByRole('button', { name: 'Clear all selections' })).toHaveAttribute('part', 'clear-all');
    });

    it('marks the host with data-open while the listbox is open', async () => {
      const host = await mountOpen();

      expect(host).toHaveAttribute('data-open');
    });

    it('removes data-open when the listbox closes', async () => {
      const host = await mountOpen();

      await userEvent.keyboard('{Escape}');

      expect(host).not.toHaveAttribute('data-open');
    });

    it('leaves data-open off a single select that has the open attribute', async () => {
      const host = await mount('<artui-select open><select aria-label="Country"><option value="be">Belgium</option></select></artui-select>', 'artui-select');

      expect(host).not.toHaveAttribute('data-open');
    });
  });

  describe('multiple select: opening and closing', () => {
    it('opens the listbox when the trigger is clicked', async () => {
      const host = await mountOpen();

      expect(trigger(host)).toHaveAttribute('aria-expanded', 'true');
    });

    it('moves focus to the first option when it opens', async () => {
      const host = await mountOpen();

      expect(activeElement(host)).toBe(withinShadow(host).getByRole('option', { name: 'Belgium' }));
    });

    it('reflects the open state on the host', async () => {
      const host = await mountOpen();

      expect(host).toHaveAttribute('open');
    });

    it('reports the user opening it with artui-open-change', async () => {
      const host = await mount(multiple(), 'artui-select');
      const details: unknown[] = [];
      host.addEventListener('artui-open-change', (event) => details.push((event as CustomEvent).detail));

      await userEvent.click(trigger(host));

      expect(details).toEqual([{ open: true }]);
    });

    it('opens when the open attribute is set', async () => {
      const host = await mount(multiple({ host: 'open' }), 'artui-select');

      expect(withinShadow(host).getByRole('listbox')).toBeInTheDocument();
    });

    it('closes when the trigger is clicked again', async () => {
      const host = await mountOpen();

      await userEvent.click(trigger(host));

      expect(withinShadow(host).queryByRole('listbox')).toBeNull();
    });

    it('opens when the bare field is clicked', async () => {
      const host = await mount(multiple(), 'artui-select');

      await userEvent.click(host.shadowRoot?.querySelector('.artui-select-field') as HTMLElement);

      expect(withinShadow(host).getByRole('listbox')).toBeInTheDocument();
    });

    it('opens with ArrowDown on the trigger', async () => {
      const host = await mount(multiple(), 'artui-select');
      trigger(host).focus();

      await userEvent.keyboard('{ArrowDown}');

      expect(withinShadow(host).getByRole('listbox')).toBeInTheDocument();
    });

    it('stays open when Enter is pressed on the open trigger', async () => {
      const host = await mountOpen();

      fireEvent.keyDown(trigger(host), { key: 'Enter' });

      expect(withinShadow(host).getByRole('listbox')).toBeInTheDocument();
    });

    it('closes on Escape', async () => {
      const host = await mountOpen();

      await userEvent.keyboard('{Escape}');

      expect(withinShadow(host).queryByRole('listbox')).toBeNull();
    });

    it('returns focus to the trigger on Escape', async () => {
      const host = await mountOpen();

      await userEvent.keyboard('{Escape}');

      expect(activeElement(host)).toBe(trigger(host));
    });

    it('closes when Tab leaves the listbox', async () => {
      const host = await mountOpen();

      fireEvent.keyDown(withinShadow(host).getByRole('option', { name: 'Belgium' }), { key: 'Tab' });

      expect(withinShadow(host).queryByRole('listbox')).toBeNull();
    });

    it('closes on a pointer press outside', async () => {
      const host = await mountOpen();

      fireEvent.pointerDown(document.body);

      expect(withinShadow(host).queryByRole('listbox')).toBeNull();
    });

    it('returns orphaned focus to the trigger when the open attribute is removed', async () => {
      const host = await mountOpen();

      host.removeAttribute('open');
      await flush();

      expect(activeElement(host)).toBe(trigger(host));
    });

    it('focuses the trigger when its <label> is clicked', async () => {
      const host = await mount(`<label for="countries">Destinations</label>${multiple({ select: 'id="countries"' })}`, 'artui-select');

      await userEvent.click(document.querySelector('label') as HTMLElement);

      expect(activeElement(host)).toBe(withinShadow(host).getByRole('button', { name: 'Countries' }));
    });

    it('keeps focus on a clicked option inside a wrapping <label>', async () => {
      const host = await mount('<label>Destinations <artui-select open><select multiple><option value="be">Belgium</option><option value="nl">Netherlands</option></select></artui-select></label>', 'artui-select');

      await userEvent.click(withinShadow(host).getByRole('option', { name: 'Netherlands' }));

      expect(activeElement(host)).toBe(withinShadow(host).getByRole('option', { name: 'Netherlands' }));
    });
  });

  describe('a <label> inside the element', () => {
    const SINGLE_LABELLED =
      '<artui-select><label for="country">Country</label><select id="country"><option value="be">Belgium</option></select></artui-select>';
    const MULTI_LABELLED =
      '<artui-select><label for="countries">Destinations</label><select multiple id="countries"><option value="be">Belgium</option></select></artui-select>';

    function label(): HTMLLabelElement {
      return document.querySelector('label') as HTMLLabelElement;
    }

    it('keeps the label of a single select in view', async () => {
      await mount(SINGLE_LABELLED, 'artui-select');

      expect(label().assignedSlot).not.toBeNull();
    });

    it('keeps the label of a multiple select in view', async () => {
      await mount(MULTI_LABELLED, 'artui-select');

      expect(label().assignedSlot).not.toBeNull();
    });

    it('still stops rendering the native select next to a label', async () => {
      const host = await mount(MULTI_LABELLED, 'artui-select');

      expect(select(host).assignedSlot).toBeNull();
    });

    it('draws the label before the multi-select field', async () => {
      const host = await mount(MULTI_LABELLED, 'artui-select');
      const field = host.shadowRoot?.querySelector('[part="control"]') as Element;

      expect(label().assignedSlot?.compareDocumentPosition(field)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    });

    it('draws the label before a single select written after it', async () => {
      await mount('<artui-select><select id="country"><option value="be">Belgium</option></select><label for="country">Country</label></artui-select>', 'artui-select');
      const selectSlot = select(document.querySelector('artui-select') as HTMLElement).assignedSlot as Element;

      expect(label().assignedSlot?.compareDocumentPosition(selectSlot)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    });

    it('accepts a single select named by its label', async () => {
      const host = await mount(SINGLE_LABELLED, 'artui-select');

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('accepts a multiple select named by its label', async () => {
      const host = await mount(MULTI_LABELLED, 'artui-select');

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('names the trigger after the label', async () => {
      const host = await mount(MULTI_LABELLED, 'artui-select');

      expect(withinShadow(host).getByRole('button', { name: 'Destinations' })).toBeInTheDocument();
    });

    it('focuses the trigger when the label is clicked', async () => {
      const host = await mount(MULTI_LABELLED, 'artui-select');

      await userEvent.click(label());

      expect(activeElement(host)).toBe(withinShadow(host).getByRole('button', { name: 'Destinations' }));
    });

    it('focuses a single select when the label is clicked', async () => {
      const host = await mount(SINGLE_LABELLED, 'artui-select');

      await userEvent.click(label());

      expect(document.activeElement).toBe(select(host));
    });

    it('reports a select whose label points at nothing', async () => {
      const host = await mount('<artui-select><label>Country</label><select><option value="be">Belgium</option></select></artui-select>', 'artui-select');

      expect(host).toHaveAttribute(ERROR, 'The <select> has no accessible name. Add a <label>, aria-label or aria-labelledby.');
    });
  });

  describe('multiple select: keyboard in the listbox', () => {
    it('moves to the next option with ArrowDown', async () => {
      const host = await mountOpen();

      await userEvent.keyboard('{ArrowDown}');

      expect(activeElement(host)).toBe(withinShadow(host).getByRole('option', { name: 'Netherlands' }));
    });

    it('skips disabled options and stops at the last enabled one', async () => {
      const host = await mountOpen();

      await userEvent.keyboard('{ArrowDown}{ArrowDown}');

      expect(activeElement(host)).toBe(withinShadow(host).getByRole('option', { name: 'Netherlands' }));
    });

    it('stops at the first option with ArrowUp', async () => {
      const host = await mountOpen();

      await userEvent.keyboard('{ArrowUp}');

      expect(activeElement(host)).toBe(withinShadow(host).getByRole('option', { name: 'Belgium' }));
    });

    it('moves to the last enabled option with End', async () => {
      const host = await mountOpen();

      await userEvent.keyboard('{End}');

      expect(activeElement(host)).toBe(withinShadow(host).getByRole('option', { name: 'Netherlands' }));
    });

    it('moves to the first option with Home', async () => {
      const host = await mountOpen();

      await userEvent.keyboard('{End}{Home}');

      expect(activeElement(host)).toBe(withinShadow(host).getByRole('option', { name: 'Belgium' }));
    });

    it('jumps to the option that starts with a typed character', async () => {
      const host = await mountOpen();

      await userEvent.keyboard('n');

      expect(activeElement(host)).toBe(withinShadow(host).getByRole('option', { name: 'Netherlands' }));
    });

    it('toggles the focused option with Space and stays open', async () => {
      const host = await mountOpen();

      await userEvent.keyboard(' ');

      expect(withinShadow(host).getByRole('option', { name: 'Belgium' })).toHaveAttribute('aria-selected', 'true');
    });

    it('toggles the focused option with Enter', async () => {
      const host = await mountOpen();

      await userEvent.keyboard('{Enter}');

      expect(selectedValues(host)).toEqual(['be']);
    });
  });

  describe('multiple select: selection', () => {
    it('writes a clicked option back to the native select', async () => {
      const host = await mountOpen();

      await userEvent.click(withinShadow(host).getByRole('option', { name: 'Netherlands' }));

      expect(selectedValues(host)).toEqual(['nl']);
    });

    it('fires change on the select after writing the selection', async () => {
      const host = await mountOpen();
      let valuesOnChange: string[] = [];
      select(host).addEventListener('change', () => {
        valuesOnChange = selectedValues(host);
      });

      await userEvent.click(withinShadow(host).getByRole('option', { name: 'Belgium' }));

      expect(valuesOnChange).toEqual(['be']);
    });

    it('marks a selected option with aria-selected', async () => {
      const host = await mountOpen(multiple({ options: '<option value="be" selected>Belgium</option>' }));

      expect(withinShadow(host).getByRole('option', { name: 'Belgium' })).toHaveAttribute('aria-selected', 'true');
    });

    it('announces an added option', async () => {
      const host = await mountOpen();

      await userEvent.click(withinShadow(host).getByRole('option', { name: 'Belgium' }));
      await flush();

      expect(withinShadow(host).getByRole('status')).toHaveTextContent('Belgium added, 1 selected');
    });

    it('does not announce an added option the owner puts back', async () => {
      const host = await mountOpen();
      refuseNextChange(host);

      await userEvent.click(withinShadow(host).getByRole('option', { name: 'Belgium' }));
      await flush();

      expect(withinShadow(host).getByRole('status').textContent).toBe('');
    });

    it('deselects a selected option on a second click', async () => {
      const host = await mountOpen(multiple({ options: '<option value="be" selected>Belgium</option>' }));

      await userEvent.click(withinShadow(host).getByRole('option', { name: 'Belgium' }));

      expect(selectedValues(host)).toEqual([]);
    });

    it('ignores a click on a disabled option', async () => {
      const host = await mountOpen();

      await userEvent.click(withinShadow(host).getByRole('option', { name: 'France' }));

      expect(selectedValues(host)).toEqual([]);
    });

    it('deselects the option of a removed chip', async () => {
      const host = await mount(multiple({ options: '<option value="be" selected>Belgium</option><option value="nl" selected>Netherlands</option>' }), 'artui-select');

      await userEvent.click(withinShadow(host).getByRole('button', { name: 'Remove Belgium' }));

      expect(selectedValues(host)).toEqual(['nl']);
    });

    it('announces a removed chip', async () => {
      const host = await mount(multiple({ options: '<option value="be" selected>Belgium</option>' }), 'artui-select');

      await userEvent.click(withinShadow(host).getByRole('button', { name: 'Remove Belgium' }));
      await flush();

      expect(withinShadow(host).getByRole('status')).toHaveTextContent('Belgium removed, 0 selected');
    });

    it('moves focus to the trigger when the last chip is removed', async () => {
      const host = await mount(multiple({ options: '<option value="be" selected>Belgium</option>' }), 'artui-select');

      await userEvent.click(withinShadow(host).getByRole('button', { name: 'Remove Belgium' }));

      expect(activeElement(host)).toBe(trigger(host));
    });

    it('removes the last chip with Backspace on the trigger', async () => {
      const host = await mount(multiple({ options: '<option value="be" selected>Belgium</option><option value="nl" selected>Netherlands</option>' }), 'artui-select');

      fireEvent.keyDown(trigger(host), { key: 'Backspace' });

      expect(selectedValues(host)).toEqual(['be']);
    });

    it('names remove buttons from the remove-label template', async () => {
      const host = await mount(multiple({ host: 'remove-label="Supprimer {label}"', options: '<option value="be" selected>Belgique</option>' }), 'artui-select');

      expect(withinShadow(host).getByRole('button', { name: 'Supprimer Belgique' })).toBeInTheDocument();
    });

    it('shows no clear-all button without show-clear-all', async () => {
      const host = await mount(multiple({ options: '<option value="be" selected>Belgium</option>' }), 'artui-select');

      expect(withinShadow(host).queryByRole('button', { name: 'Clear all selections' })).toBeNull();
    });

    it('shows no clear-all button while nothing is selected', async () => {
      const host = await mount(multiple({ host: 'show-clear-all' }), 'artui-select');

      expect(withinShadow(host).queryByRole('button', { name: 'Clear all selections' })).toBeNull();
    });

    it('names the clear-all button from clear-all-label', async () => {
      const host = await mount(multiple({ host: 'show-clear-all clear-all-label="Tout effacer"', options: '<option value="be" selected>Belgique</option>' }), 'artui-select');

      expect(withinShadow(host).getByRole('button', { name: 'Tout effacer' })).toBeInTheDocument();
    });

    it('deselects every option with clear-all', async () => {
      const host = await mount(multiple({ host: 'show-clear-all', options: '<option value="be" selected>Belgium</option><option value="nl" selected>Netherlands</option>' }), 'artui-select');

      await userEvent.click(withinShadow(host).getByRole('button', { name: 'Clear all selections' }));

      expect(selectedValues(host)).toEqual([]);
    });

    it('does not announce a removed chip the owner puts back', async () => {
      const host = await mount(multiple({ options: '<option value="be" selected>Belgium</option>' }), 'artui-select');
      refuseNextChange(host);

      await userEvent.click(withinShadow(host).getByRole('button', { name: 'Remove Belgium' }));
      await flush();

      expect(withinShadow(host).getByRole('status').textContent).toBe('');
    });

    it('does not announce a clear-all the owner puts back', async () => {
      const host = await mount(multiple({ host: 'show-clear-all', options: '<option value="be" selected>Belgium</option>' }), 'artui-select');
      refuseNextChange(host);

      await userEvent.click(withinShadow(host).getByRole('button', { name: 'Clear all selections' }));
      await flush();

      expect(withinShadow(host).getByRole('status').textContent).toBe('');
    });

    it('announces clear-all', async () => {
      const host = await mount(multiple({ host: 'show-clear-all', options: '<option value="be" selected>Belgium</option>' }), 'artui-select');

      await userEvent.click(withinShadow(host).getByRole('button', { name: 'Clear all selections' }));
      await flush();

      expect(withinShadow(host).getByRole('status')).toHaveTextContent('All selections cleared');
    });

    it('redraws the chips when script changes an option and fires change', async () => {
      const host = await mount(multiple(), 'artui-select');

      (select(host).options[1] as HTMLOptionElement).selected = true;
      select(host).dispatchEvent(new Event('change', { bubbles: true }));
      await flush();

      expect(withinShadow(host).getByRole('button', { name: 'Remove Netherlands' })).toBeInTheDocument();
    });

    it('draws the selection a change listener put back', async () => {
      const host = await mountOpen();
      select(host).addEventListener('change', () => {
        select(host).selectedIndex = -1;
      });

      await userEvent.click(withinShadow(host).getByRole('option', { name: 'Netherlands' }));

      expect(withinShadow(host).getByRole('option', { name: 'Netherlands' })).toHaveAttribute('aria-selected', 'false');
    });
  });

  describe('misuse in development', () => {
    it('accepts a named select with options', async () => {
      const host = await mount(multiple(), 'artui-select');

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('reports a host without a select', async () => {
      const host = await mount('<artui-select></artui-select>', 'artui-select');

      expect(host).toHaveAttribute(ERROR, 'It needs a <select> inside it.');
    });

    it('reports a host with two selects', async () => {
      const host = await mount('<artui-select><select aria-label="A"><option>A</option></select><select aria-label="B"><option>B</option></select></artui-select>', 'artui-select');

      expect(host).toHaveAttribute(ERROR, 'It wraps one <select>. Give each <select> its own <artui-select>.');
    });

    it('reports a select without an accessible name', async () => {
      const host = await mount('<artui-select><select><option value="be">Belgium</option></select></artui-select>', 'artui-select');

      expect(host).toHaveAttribute(ERROR, 'The <select> has no accessible name. Add a <label>, aria-label or aria-labelledby.');
    });

    it('reports an aria-labelledby that resolves to nothing', async () => {
      const host = await mount('<artui-select><select aria-labelledby="missing"><option value="be">Belgium</option></select></artui-select>', 'artui-select');

      expect(host).toHaveAttribute(ERROR, 'The <select> has aria-labelledby="missing", but no element has that id. Use the id of the element that holds its name.');
    });

    it('reports a placeholder aria-label', async () => {
      const host = await mount('<artui-select><select aria-label=" "><option value="be">Belgium</option></select></artui-select>', 'artui-select');

      expect(host).toHaveAttribute(ERROR, 'The <select> is named "" by its aria-label, which says nothing. Write a name that says what it is for.');
    });

    it('reports both aria-label and aria-labelledby', async () => {
      const host = await mount('<span id="l">Country</span><artui-select><select aria-label="Country" aria-labelledby="l"><option value="be">Belgium</option></select></artui-select>', 'artui-select');

      expect(host).toHaveAttribute(ERROR, 'The <select> has both aria-label and aria-labelledby. Keep one of them.');
    });

    it('reports a <label> next to an aria-label', async () => {
      const host = await mount('<label for="country">Country</label><artui-select><select id="country" aria-label="Pick a country"><option value="be">Belgium</option></select></artui-select>', 'artui-select');

      expect(host).toHaveAttribute(ERROR, 'The <select> has both a <label> and aria-label. Keep one: aria-label replaces the visible label for screen readers.');
    });

    it('reports a select without options', async () => {
      const host = await mount(multiple({ options: '' }), 'artui-select');

      expect(host).toHaveAttribute(ERROR, 'The <select> has no options. Add at least one <option>.');
    });

    it('reports an <optgroup> without a label', async () => {
      const host = await mount(multiple({ options: '<optgroup><option value="be">Belgium</option></optgroup>' }), 'artui-select');

      expect(host).toHaveAttribute(ERROR, 'Every <optgroup> needs a label attribute that names the group.');
    });

    it('reports an option without text', async () => {
      const host = await mount(multiple({ options: '<option value="empty">  </option>' }), 'artui-select');

      expect(host).toHaveAttribute(ERROR, 'The option with value="empty" has no text. Give it a label people can read.');
    });

    it('reports two options with the same value', async () => {
      const host = await mount(multiple({ options: '<option value="x">Option X</option><option value="x">Option X again</option>' }), 'artui-select');

      expect(host).toHaveAttribute(ERROR, 'More than one option has value="x". Give each option a unique value.');
    });

    it('reports a remove-label without {label}', async () => {
      const host = await mount(multiple({ host: 'remove-label="Remove"' }), 'artui-select');

      expect(host).toHaveAttribute(ERROR, 'remove-label="Remove" has no {label}, so every remove button gets the same name. Add {label} where the option label goes.');
    });


    it('logs the WCAG criterion', async () => {
      await mount('<artui-select><select><option value="be">Belgium</option></select></artui-select>', 'artui-select');

      expect(errorSpy).toHaveBeenCalledWith(
        '[artui] <artui-select> [WCAG 4.1.2]: The <select> has no accessible name. Add a <label>, aria-label or aria-labelledby.',
      );
    });

    it('clears the report once the select gets a name', async () => {
      const host = await mount('<artui-select><select><option value="be">Belgium</option></select></artui-select>', 'artui-select');

      select(host).setAttribute('aria-label', 'Country');
      await flush();

      expect(host).not.toHaveAttribute(ERROR);
    });
  });

  describe('registration', () => {
    it('can be loaded a second time without throwing', async () => {
      vi.resetModules();

      await expect(import('../../components/select/select-element')).resolves.toBeDefined();
    });
  });
});

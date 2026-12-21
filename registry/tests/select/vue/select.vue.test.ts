import { fireEvent, screen } from '@testing-library/dom';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Fragment, defineComponent, h, ref } from 'vue';

import Select from '../../../components/select/vue/select.vue';
import SelectContent from '../../../components/select/vue/select-content.vue';
import SelectControl from '../../../components/select/vue/select-control.vue';
import SelectGroup from '../../../components/select/vue/select-group.vue';
import SelectOption from '../../../components/select/vue/select-option.vue';
import { flush, withinShadow } from '../../helpers';
import { hydrateVue, mountVue, renderVueToString } from '../../vue-helpers';

import type { VNode } from 'vue';

// Helpers: multi mode

interface BasicSelectProps {
  modelValue?: readonly string[];
  defaultValue?: readonly string[];
  'onUpdate:modelValue'?: (value: string | string[]) => void;
  open?: boolean;
  'onUpdate:open'?: (open: boolean) => void;
  disabled?: boolean;
}

function countryOptions(): VNode[] {
  return [
    h(SelectOption, { value: 'be' }, () => 'Belgium'),
    h(SelectOption, { value: 'nl' }, () => 'Netherlands'),
    h(SelectOption, { value: 'fr', disabled: true }, () => 'France'),
  ];
}

function basicSelect(props: BasicSelectProps = {}): VNode {
  return h(Select, { multiple: true, ...props }, () => [
    h(SelectControl, { 'aria-label': 'Countries' }),
    h(SelectContent, null, countryOptions),
  ]);
}

// The multi-select UI lives in the element's shadow root, which `screen`
// queries and `document.activeElement` don't reach into.
function host(): HTMLElement {
  return document.querySelector('artui-select') as HTMLElement;
}

function shadow(): ShadowRoot {
  return host().shadowRoot as ShadowRoot;
}

function trigger(name = 'Countries'): HTMLElement {
  return withinShadow(host()).getByRole('button', { name });
}

function liveRegion(): Element | null {
  return shadow().querySelector('[aria-live="polite"]');
}

function nativeSelect(): HTMLSelectElement {
  return host().querySelector('select') as HTMLSelectElement;
}

describe('Select (Vue)', () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    errorSpy.mockRestore();
    vi.restoreAllMocks();
    document.body.innerHTML = '';
  });

  // AC5: trigger aria-haspopup="listbox"

  it('AC5: trigger has aria-haspopup=listbox', async () => {
    await mountVue(() => basicSelect());

    expect(trigger()).toHaveAttribute('aria-haspopup', 'listbox');
  });

  // AC6: trigger aria-expanded

  it('AC6: trigger has aria-expanded=false when listbox is closed', async () => {
    await mountVue(() => basicSelect());

    expect(trigger()).toHaveAttribute('aria-expanded', 'false');
  });

  it('AC6: trigger has aria-expanded=true when listbox is open', async () => {
    const user = userEvent.setup();
    await mountVue(() => basicSelect());

    await user.click(trigger());

    expect(trigger()).toHaveAttribute('aria-expanded', 'true');
  });

  // AC7: listbox role + aria-multiselectable

  it('AC7: listbox container has role=listbox and aria-multiselectable=true', async () => {
    const user = userEvent.setup();
    await mountVue(() => basicSelect());

    await user.click(trigger());

    expect(withinShadow(host()).getByRole('listbox')).toHaveAttribute('aria-multiselectable', 'true');
  });

  // AC8: each option has role=option + aria-selected

  it('AC8: each option has role=option', async () => {
    const user = userEvent.setup();
    await mountVue(() => basicSelect());

    await user.click(trigger());

    expect(withinShadow(host()).getAllByRole('option')).toHaveLength(3);
  });

  it('AC8: unselected option has aria-selected=false', async () => {
    const user = userEvent.setup();
    await mountVue(() => basicSelect());

    await user.click(trigger());

    expect(withinShadow(host()).getByRole('option', { name: /Belgium/ })).toHaveAttribute('aria-selected', 'false');
  });

  it('AC8: selected option has aria-selected=true', async () => {
    const user = userEvent.setup();
    await mountVue(() => basicSelect({ defaultValue: ['be'] }));

    await user.click(trigger());

    expect(withinShadow(host()).getByRole('option', { name: /Belgium/ })).toHaveAttribute('aria-selected', 'true');
  });

  it('AC8: aria-selected is always present (true or false), never omitted', async () => {
    const user = userEvent.setup();
    await mountVue(() => basicSelect());

    await user.click(trigger());

    const states = withinShadow(host())
      .getAllByRole('option')
      .map((option) => option.getAttribute('aria-selected'));
    expect(states).toEqual(['false', 'false', 'false']);
  });

  // AC9: chip remove buttons have accessible names

  it('AC9: remove button has aria-label naming the option being removed', async () => {
    await mountVue(() => basicSelect({ defaultValue: ['be'] }));

    expect(withinShadow(host()).getByRole('button', { name: 'Remove Belgium' })).toBeInTheDocument();
  });

  it('AC9: remove button label updates when selection changes', async () => {
    await mountVue(() => basicSelect({ defaultValue: ['be', 'nl'] }));

    const names = withinShadow(host())
      .getAllByRole('button', { name: /^Remove / })
      .map((button) => button.getAttribute('aria-label'));
    expect(names).toEqual(['Remove Belgium', 'Remove Netherlands']);
  });

  it('AC9: removeLabel prop on SelectControl customises the remove button accessible name', async () => {
    await mountVue(() =>
      h(Select, { multiple: true, defaultValue: ['be'] }, () => [
        h(SelectControl, { 'aria-label': 'Pays', removeLabel: (label: string) => `Supprimer ${label}` }),
        h(SelectContent, null, () => h(SelectOption, { value: 'be' }, () => 'Belgium')),
      ]),
    );

    expect(withinShadow(host()).getByRole('button', { name: 'Supprimer Belgium' })).toBeInTheDocument();
  });

  // AC1: selection communicated outside the listbox

  it('AC1: selected chips are rendered in the control when listbox is closed', async () => {
    await mountVue(() => basicSelect({ defaultValue: ['be'] }));

    expect(shadow().querySelector('.artui-select-tag-label')?.textContent).toBe('Belgium');
  });

  it('AC1: aria-live region receives announcement when option is toggled on', async () => {
    const user = userEvent.setup();
    await mountVue(() => basicSelect());
    await user.click(trigger());

    await user.click(withinShadow(host()).getByRole('option', { name: /Belgium/ }));
    await flush();

    expect(liveRegion()?.textContent).toMatch(/Belgium added/);
  });

  it('AC1: field shows placeholder when nothing is selected', async () => {
    await mountVue(() => basicSelect());

    expect(shadow().querySelector('.artui-select-field')).toHaveTextContent('Select options');
  });

  it('AC1: placeholder is hidden when chips are present', async () => {
    await mountVue(() => basicSelect({ defaultValue: ['be', 'nl'] }));

    expect(shadow().querySelector('.artui-select-field')).not.toHaveTextContent('Select options');
  });

  // AC2: keyboard: Arrow Up/Down + Space/Enter toggle without closing

  it('AC2: ArrowDown moves focus to next option', async () => {
    const user = userEvent.setup();
    await mountVue(() => basicSelect());
    await user.click(trigger());

    await user.keyboard('{ArrowDown}');

    expect(shadow().activeElement).toBe(withinShadow(host()).getByRole('option', { name: /Netherlands/ }));
  });

  it('AC2: ArrowUp moves focus to previous option', async () => {
    const user = userEvent.setup();
    await mountVue(() => basicSelect());
    await user.click(trigger());
    await user.keyboard('{ArrowDown}');

    await user.keyboard('{ArrowUp}');

    expect(shadow().activeElement).toBe(withinShadow(host()).getByRole('option', { name: /Belgium/ }));
  });

  it('AC2: ArrowDown does not wrap at last focusable option', async () => {
    const user = userEvent.setup();
    await mountVue(() => basicSelect());
    await user.click(trigger());
    const netherlands = withinShadow(host()).getByRole('option', { name: /Netherlands/ });
    netherlands.focus();

    await user.keyboard('{ArrowDown}');

    expect(shadow().activeElement).toBe(netherlands);
  });

  it('AC2: ArrowUp does not wrap at first option', async () => {
    const user = userEvent.setup();
    await mountVue(() => basicSelect());
    await user.click(trigger());
    const first = withinShadow(host()).getAllByRole('option')[0];
    first?.focus();

    await user.keyboard('{ArrowUp}');

    expect(shadow().activeElement).toBe(first);
  });

  it('AC2: Space toggles selection of focused option', async () => {
    const user = userEvent.setup();
    await mountVue(() => basicSelect());
    await user.click(trigger());
    withinShadow(host()).getByRole('option', { name: /Belgium/ }).focus();

    await user.keyboard(' ');

    expect(withinShadow(host()).getByRole('option', { name: /Belgium/ })).toHaveAttribute('aria-selected', 'true');
  });

  it('AC2: Space keeps the listbox open', async () => {
    const user = userEvent.setup();
    await mountVue(() => basicSelect());
    await user.click(trigger());
    withinShadow(host()).getByRole('option', { name: /Belgium/ }).focus();

    await user.keyboard(' ');

    expect(withinShadow(host()).getByRole('listbox')).toBeInTheDocument();
  });

  it('AC2: Enter toggles selection of focused option', async () => {
    const user = userEvent.setup();
    await mountVue(() => basicSelect());
    await user.click(trigger());
    withinShadow(host()).getByRole('option', { name: /Belgium/ }).focus();

    await user.keyboard('{Enter}');

    expect(withinShadow(host()).getByRole('option', { name: /Belgium/ })).toHaveAttribute('aria-selected', 'true');
  });

  it('AC2: Enter keeps the listbox open', async () => {
    const user = userEvent.setup();
    await mountVue(() => basicSelect());
    await user.click(trigger());
    withinShadow(host()).getByRole('option', { name: /Belgium/ }).focus();

    await user.keyboard('{Enter}');

    expect(withinShadow(host()).getByRole('listbox')).toBeInTheDocument();
  });

  it('AC2: Space deselects a selected option', async () => {
    const user = userEvent.setup();
    await mountVue(() => basicSelect({ defaultValue: ['be'] }));
    await user.click(trigger());
    withinShadow(host()).getByRole('option', { name: /Belgium/ }).focus();

    await user.keyboard(' ');

    expect(withinShadow(host()).getByRole('option', { name: /Belgium/ })).toHaveAttribute('aria-selected', 'false');
  });

  // AC3: Escape closes + returns focus to trigger

  it('AC3: Escape closes the listbox', async () => {
    const user = userEvent.setup();
    await mountVue(() => basicSelect());
    await user.click(trigger());

    await user.keyboard('{Escape}');

    expect(withinShadow(host()).queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('AC3: Escape returns focus to the trigger button', async () => {
    const user = userEvent.setup();
    await mountVue(() => basicSelect());
    await user.click(trigger());

    await user.keyboard('{Escape}');

    expect(shadow().activeElement).toBe(trigger());
  });

  // AC4: visible focus indicators (structural check via CSS classes)

  it('AC4: trigger has artui-select-trigger class for styling focus-visible', async () => {
    await mountVue(() => basicSelect());

    expect(trigger()).toHaveClass('artui-select-trigger');
  });

  it('AC4: control field has artui-select-control class', async () => {
    await mountVue(() => basicSelect());

    expect(shadow().querySelector('.artui-select-control')).toBeInTheDocument();
  });

  it('AC4: options have artui-select-option class for styling focus-visible', async () => {
    const user = userEvent.setup();
    await mountVue(() => basicSelect());

    await user.click(trigger());

    expect(withinShadow(host()).getAllByRole('option')[0]).toHaveClass('artui-select-option');
  });

  it('AC4: tag remove button has artui-select-tag-remove class for styling focus-visible', async () => {
    await mountVue(() => basicSelect({ defaultValue: ['be'] }));

    expect(withinShadow(host()).getByRole('button', { name: 'Remove Belgium' })).toHaveClass('artui-select-tag-remove');
  });

  // Open / close lifecycle

  it('does not render listbox when closed', async () => {
    await mountVue(() => basicSelect());

    expect(withinShadow(host()).queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('shows listbox on trigger click', async () => {
    const user = userEvent.setup();
    await mountVue(() => basicSelect());

    await user.click(trigger());

    expect(withinShadow(host()).getByRole('listbox')).toBeInTheDocument();
  });

  it('closes listbox on second trigger click', async () => {
    const user = userEvent.setup();
    await mountVue(() => basicSelect());
    await user.click(trigger());

    await user.click(trigger());

    expect(withinShadow(host()).queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('opens listbox when the field is clicked', async () => {
    const user = userEvent.setup();
    await mountVue(() => basicSelect());

    await user.click(shadow().querySelector('.artui-select-field') as HTMLElement);

    expect(withinShadow(host()).getByRole('listbox')).toBeInTheDocument();
  });

  it('closes listbox when the field is clicked again', async () => {
    const user = userEvent.setup();
    await mountVue(() => basicSelect());
    const field = shadow().querySelector('.artui-select-field') as HTMLElement;
    await user.click(field);

    await user.click(field);

    expect(withinShadow(host()).queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('opens listbox with ArrowDown on trigger', async () => {
    const user = userEvent.setup();
    await mountVue(() => basicSelect());
    trigger().focus();

    await user.keyboard('{ArrowDown}');

    expect(withinShadow(host()).getByRole('listbox')).toBeInTheDocument();
  });

  it('opens listbox with ArrowUp on trigger', async () => {
    const user = userEvent.setup();
    await mountVue(() => basicSelect());
    trigger().focus();

    await user.keyboard('{ArrowUp}');

    expect(withinShadow(host()).getByRole('listbox')).toBeInTheDocument();
  });

  it('closes listbox when clicking outside', async () => {
    const user = userEvent.setup();
    await mountVue(() => h('div', [h('button', { type: 'button' }, 'Outside'), basicSelect()]));
    await user.click(trigger());

    await user.click(screen.getByRole('button', { name: 'Outside' }));

    expect(withinShadow(host()).queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('keeps the listbox open when the window scrolls', async () => {
    const user = userEvent.setup();
    await mountVue(() => basicSelect());
    await user.click(trigger());

    fireEvent.scroll(window);

    expect(withinShadow(host()).getByRole('listbox')).toBeInTheDocument();
  });

  it('renders the open listbox as a fixed overlay so the page does not reflow', async () => {
    const user = userEvent.setup();
    await mountVue(() => basicSelect());

    await user.click(trigger());

    expect(withinShadow(host()).getByRole('listbox')).toHaveStyle({ position: 'fixed' });
  });

  // user-event's Tab doesn't cross into a shadow root, so this checks the DOM
  // order that tab order follows.
  it('places the clear-all button before the trigger in tab order', async () => {
    await mountVue(() =>
      h(Select, { multiple: true, defaultValue: ['be'] }, () => [
        h(SelectControl, { 'aria-label': 'Countries', showClearAll: true }),
        h(SelectContent, null, () => [
          h(SelectOption, { value: 'be' }, () => 'Belgium'),
          h(SelectOption, { value: 'nl' }, () => 'Netherlands'),
        ]),
      ]),
    );

    const clearAll = withinShadow(host()).getByRole('button', { name: 'Clear all selections' });
    expect(clearAll.compareDocumentPosition(trigger()) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('keeps the listbox open when Enter is pressed on the trigger while open', async () => {
    const user = userEvent.setup();
    await mountVue(() => basicSelect());
    await user.click(trigger());

    fireEvent.keyDown(trigger(), { key: 'Enter' });

    expect(withinShadow(host()).getByRole('listbox')).toBeInTheDocument();
  });

  it('keeps the listbox open when Space is pressed on the trigger while open', async () => {
    const user = userEvent.setup();
    await mountVue(() => basicSelect());
    await user.click(trigger());

    fireEvent.keyDown(trigger(), { key: ' ' });

    expect(withinShadow(host()).getByRole('listbox')).toBeInTheDocument();
  });

  it('returns focus to the trigger when a non-Escape close orphans focus', async () => {
    const open = ref(true);
    await mountVue(() => basicSelect({ open: open.value }));
    withinShadow(host()).getAllByRole('option')[0]?.focus();

    open.value = false;
    await flush();

    expect(shadow().activeElement).toBe(trigger());
  });

  // Focus management

  it('moves focus to the first option when listbox opens', async () => {
    const user = userEvent.setup();
    await mountVue(() => basicSelect());

    await user.click(trigger());

    expect(shadow().activeElement).toBe(withinShadow(host()).getAllByRole('option')[0]);
  });

  it('removes last chip with Backspace and focuses trigger when selection becomes empty', async () => {
    await mountVue(() => basicSelect({ defaultValue: ['be'] }));

    fireEvent.keyDown(trigger(), { key: 'Backspace' });

    expect(shadow().activeElement).toBe(trigger());
  });

  // Home / End keys

  it('Home moves focus to first option', async () => {
    const user = userEvent.setup();
    await mountVue(() => basicSelect());
    await user.click(trigger());
    await user.keyboard('{ArrowDown}');

    await user.keyboard('{Home}');

    expect(shadow().activeElement).toBe(withinShadow(host()).getAllByRole('option')[0]);
  });

  it('End moves focus to last focusable option', async () => {
    const user = userEvent.setup();
    await mountVue(() => basicSelect());
    await user.click(trigger());

    await user.keyboard('{End}');

    // Netherlands is the last focusable option; France is disabled and excluded.
    expect(shadow().activeElement).toBe(withinShadow(host()).getByRole('option', { name: /Netherlands/ }));
  });

  // Typeahead

  it('typeahead jumps to first option matching typed character', async () => {
    const user = userEvent.setup();
    await mountVue(() => basicSelect());
    await user.click(trigger());

    await user.keyboard('n');

    expect(shadow().activeElement).toBe(withinShadow(host()).getByRole('option', { name: /Netherlands/ }));
  });

  // Disabled option

  it('disabled option has aria-disabled=true', async () => {
    const user = userEvent.setup();
    await mountVue(() => basicSelect());

    await user.click(trigger());

    expect(withinShadow(host()).getByRole('option', { name: /France/ })).toHaveAttribute('aria-disabled', 'true');
  });

  it('disabled option click does not emit update:modelValue', async () => {
    const user = userEvent.setup();
    const handleUpdate = vi.fn();
    await mountVue(() => basicSelect({ 'onUpdate:modelValue': handleUpdate }));
    await user.click(trigger());

    await user.click(withinShadow(host()).getByRole('option', { name: /France/ }));

    expect(handleUpdate).not.toHaveBeenCalled();
  });

  it('ArrowDown skips disabled options in the focusable list', async () => {
    const user = userEvent.setup();
    await mountVue(() => basicSelect());
    await user.click(trigger());
    await user.keyboard('{ArrowDown}');

    await user.keyboard('{ArrowDown}');

    expect(shadow().activeElement).toBe(withinShadow(host()).getByRole('option', { name: /Netherlands/ }));
  });

  // Backspace removes last chip

  it('Backspace on trigger removes last selected chip via update:modelValue', async () => {
    const handleUpdate = vi.fn();
    await mountVue(() => basicSelect({ defaultValue: ['be', 'nl'], 'onUpdate:modelValue': handleUpdate }));

    fireEvent.keyDown(trigger(), { key: 'Backspace' });

    expect(handleUpdate).toHaveBeenCalledWith(['be']);
  });

  it('Backspace does nothing when no chips are selected', async () => {
    const handleUpdate = vi.fn();
    await mountVue(() => basicSelect({ 'onUpdate:modelValue': handleUpdate }));

    fireEvent.keyDown(trigger(), { key: 'Backspace' });

    expect(handleUpdate).not.toHaveBeenCalled();
  });

  // Chip remove button

  it('clicking a chip remove button emits update:modelValue without that value', async () => {
    const user = userEvent.setup();
    const handleUpdate = vi.fn();
    await mountVue(() => basicSelect({ defaultValue: ['be', 'nl'], 'onUpdate:modelValue': handleUpdate }));

    await user.click(withinShadow(host()).getByRole('button', { name: 'Remove Belgium' }));

    expect(handleUpdate).toHaveBeenCalledWith(['nl']);
  });

  it('chip remove button is disabled when the root is disabled', async () => {
    await mountVue(() => basicSelect({ defaultValue: ['be'], disabled: true }));

    expect(withinShadow(host()).getByRole('button', { name: 'Remove Belgium' })).toBeDisabled();
  });

  // Disabled root

  it('trigger is disabled when root disabled prop is true', async () => {
    await mountVue(() => basicSelect({ disabled: true }));

    expect(trigger()).toBeDisabled();
  });

  it('disabled trigger click does not open listbox', async () => {
    const user = userEvent.setup();
    await mountVue(() => basicSelect({ disabled: true }));

    await user.click(trigger());

    expect(withinShadow(host()).queryByRole('listbox')).not.toBeInTheDocument();
  });

  // Selection state

  it('emits update:modelValue with the toggled-on value', async () => {
    const user = userEvent.setup();
    const handleUpdate = vi.fn();
    await mountVue(() => basicSelect({ 'onUpdate:modelValue': handleUpdate }));
    await user.click(trigger());

    await user.click(withinShadow(host()).getByRole('option', { name: /Belgium/ }));

    expect(handleUpdate).toHaveBeenCalledWith(['be']);
  });

  it('emits update:modelValue with the toggled-off value removed', async () => {
    const user = userEvent.setup();
    const handleUpdate = vi.fn();
    await mountVue(() => basicSelect({ defaultValue: ['be'], 'onUpdate:modelValue': handleUpdate }));
    await user.click(trigger());

    await user.click(withinShadow(host()).getByRole('option', { name: /Belgium/ }));

    expect(handleUpdate).toHaveBeenCalledWith([]);
  });

  it('multiple options can be selected simultaneously', async () => {
    const user = userEvent.setup();
    const handleUpdate = vi.fn();
    await mountVue(() => basicSelect({ 'onUpdate:modelValue': handleUpdate }));
    await user.click(trigger());
    await user.click(withinShadow(host()).getByRole('option', { name: /Belgium/ }));

    await user.click(withinShadow(host()).getByRole('option', { name: /Netherlands/ }));

    expect(handleUpdate).toHaveBeenLastCalledWith(['be', 'nl']);
  });

  // Bound (controlled) value

  it('reflects a bound value as aria-selected on options', async () => {
    const user = userEvent.setup();
    await mountVue(() => basicSelect({ modelValue: ['nl'], 'onUpdate:modelValue': vi.fn() }));

    await user.click(trigger());

    const states = withinShadow(host())
      .getAllByRole('option')
      .map((option) => option.getAttribute('aria-selected'));
    expect(states).toEqual(['false', 'true', 'false']);
  });

  // The native <select> holds the selection, so values come in option order,
  // not in the order they were clicked.
  it('emits update:modelValue when selection is toggled with a bound value', async () => {
    const user = userEvent.setup();
    const handleUpdate = vi.fn();
    await mountVue(() => basicSelect({ modelValue: ['nl'], 'onUpdate:modelValue': handleUpdate }));
    await user.click(trigger());

    await user.click(withinShadow(host()).getByRole('option', { name: /Belgium/ }));

    expect(handleUpdate).toHaveBeenCalledWith(['be', 'nl']);
  });

  it('keeps the bound value when the owner does not accept a change', async () => {
    const user = userEvent.setup();
    await mountVue(() => basicSelect({ modelValue: ['nl'], 'onUpdate:modelValue': vi.fn() }));
    await user.click(trigger());

    await user.click(withinShadow(host()).getByRole('option', { name: /Belgium/ }));
    await flush();

    expect(withinShadow(host()).getByRole('option', { name: /Belgium/ })).toHaveAttribute('aria-selected', 'false');
  });

  // Vue puts a refused value back a microtask after the change, once the
  // element has drawn it; the announcement waits for that answer.
  it('does not announce a change the owner does not accept', async () => {
    const user = userEvent.setup();
    await mountVue(() => basicSelect({ modelValue: ['nl'], 'onUpdate:modelValue': vi.fn() }));
    await user.click(trigger());

    await user.click(withinShadow(host()).getByRole('option', { name: /Belgium/ }));
    await flush();

    expect(liveRegion()?.textContent).toBe('');
  });

  it('does not announce a removal the owner does not accept', async () => {
    const user = userEvent.setup();
    await mountVue(() => basicSelect({ modelValue: ['nl'], 'onUpdate:modelValue': vi.fn() }));

    await user.click(withinShadow(host()).getByRole('button', { name: 'Remove Netherlands' }));
    await flush();

    expect(liveRegion()?.textContent).toBe('');
  });

  it('redraws the chips when the bound value changes from outside', async () => {
    const value = ref<readonly string[]>(['be']);
    await mountVue(() => basicSelect({ modelValue: value.value, 'onUpdate:modelValue': vi.fn() }));

    value.value = ['nl'];
    await flush();

    expect(withinShadow(host()).getByRole('button', { name: 'Remove Netherlands' })).toBeInTheDocument();
  });

  it('clears the chips when the bound value becomes empty', async () => {
    const value = ref<readonly string[]>(['be']);
    await mountVue(() => basicSelect({ modelValue: value.value, 'onUpdate:modelValue': vi.fn() }));

    value.value = [];
    await flush();

    expect(withinShadow(host()).queryByRole('button', { name: /^Remove/ })).not.toBeInTheDocument();
  });

  it('selects a bound value that contains a space', async () => {
    await mountVue(() =>
      h(Select, { multiple: true, modelValue: ['new york'], 'onUpdate:modelValue': vi.fn() }, () => [
        h(SelectControl, { 'aria-label': 'Cities' }),
        h(SelectContent, null, () => [
          h(SelectOption, { value: 'new york' }, () => 'New York'),
          h(SelectOption, { value: 'york' }, () => 'York'),
        ]),
      ]),
    );

    expect(withinShadow(host()).getByRole('button', { name: 'Remove New York' })).toBeInTheDocument();
  });

  it('a bound open=true renders the listbox immediately', async () => {
    await mountVue(() => basicSelect({ open: true, 'onUpdate:open': vi.fn() }));

    expect(withinShadow(host()).getByRole('listbox')).toBeInTheDocument();
  });

  it('emits update:open with true when the trigger opens the listbox', async () => {
    const user = userEvent.setup();
    const handleOpen = vi.fn();
    await mountVue(() => basicSelect({ 'onUpdate:open': handleOpen }));

    await user.click(trigger());

    expect(handleOpen).toHaveBeenCalledWith(true);
  });

  it('emits update:open with false on Escape with a bound open', async () => {
    const user = userEvent.setup();
    const handleOpen = vi.fn();
    await mountVue(() => basicSelect({ open: true, 'onUpdate:open': handleOpen }));
    withinShadow(host()).getAllByRole('option')[0]?.focus();

    await user.keyboard('{Escape}');

    expect(handleOpen).toHaveBeenCalledWith(false);
  });

  // v-model

  it('updates a v-model-bound value', async () => {
    const user = userEvent.setup();
    const value = ref<readonly string[]>(['nl']);
    await mountVue(() =>
      basicSelect({ modelValue: value.value, 'onUpdate:modelValue': (next) => (value.value = next as string[]) }),
    );
    await user.click(trigger());

    await user.click(withinShadow(host()).getByRole('option', { name: /Belgium/ }));
    await flush();

    expect(value.value).toEqual(['be', 'nl']);
  });

  // The element reads option.selected right after the change to announce it,
  // before the owner's new value arrives.
  it('announces a change to a v-model-bound value', async () => {
    const user = userEvent.setup();
    const value = ref<readonly string[]>([]);
    await mountVue(() =>
      basicSelect({ modelValue: value.value, 'onUpdate:modelValue': (next) => (value.value = next as string[]) }),
    );
    await user.click(trigger());

    await user.click(withinShadow(host()).getByRole('option', { name: /Belgium/ }));
    await flush();

    expect(liveRegion()?.textContent).toMatch(/Belgium added/);
  });

  it('keeps a change to a v-model-bound value selected', async () => {
    const user = userEvent.setup();
    const value = ref<readonly string[]>([]);
    await mountVue(() =>
      basicSelect({ modelValue: value.value, 'onUpdate:modelValue': (next) => (value.value = next as string[]) }),
    );
    await user.click(trigger());

    await user.click(withinShadow(host()).getByRole('option', { name: /Belgium/ }));
    await flush();

    expect(withinShadow(host()).getByRole('option', { name: /Belgium/ })).toHaveAttribute('aria-selected', 'true');
  });

  it('updates v-model:open when the listbox opens', async () => {
    const user = userEvent.setup();
    const open = ref(false);
    await mountVue(() => basicSelect({ open: open.value, 'onUpdate:open': (next) => (open.value = next) }));

    await user.click(trigger());

    expect(open.value).toBe(true);
  });

  // aria-controls wiring

  it('trigger aria-controls points to the listbox element', async () => {
    const user = userEvent.setup();
    await mountVue(() => basicSelect());

    await user.click(trigger());

    const listboxId = trigger().getAttribute('aria-controls') ?? '';
    expect(shadow().getElementById(listboxId)).toHaveAttribute('role', 'listbox');
  });

  // aria-labelledby on listbox

  it('listbox is aria-labelledby the trigger', async () => {
    const user = userEvent.setup();
    await mountVue(() => basicSelect());

    await user.click(trigger());

    expect(withinShadow(host()).getByRole('listbox')).toHaveAttribute('aria-labelledby', trigger().id);
  });

  // CSS classes

  it('listbox has artui-select-content class', async () => {
    const user = userEvent.setup();
    await mountVue(() => basicSelect());

    await user.click(trigger());

    expect(withinShadow(host()).getByRole('listbox')).toHaveClass('artui-select-content');
  });

  it('selected option has artui-select-option--selected class', async () => {
    const user = userEvent.setup();
    await mountVue(() => basicSelect({ defaultValue: ['be'] }));

    await user.click(trigger());

    expect(withinShadow(host()).getByRole('option', { name: /Belgium/ })).toHaveClass('artui-select-option--selected');
  });

  it('unselected option does not have artui-select-option--selected class', async () => {
    const user = userEvent.setup();
    await mountVue(() => basicSelect());

    await user.click(trigger());

    expect(withinShadow(host()).getByRole('option', { name: /Belgium/ })).not.toHaveClass('artui-select-option--selected');
  });

  it('puts the SelectControl class on the element', async () => {
    await mountVue(() =>
      h(Select, { multiple: true }, () => [
        h(SelectControl, { 'aria-label': 'Countries', class: 'my-control' }),
        h(SelectContent, null, countryOptions),
      ]),
    );

    expect(host()).toHaveClass('my-control');
  });

  // Dev overlays: the element reports misuse as `[artui] <artui-select> [WCAG x]: message`
  // and marks itself with data-artui-error.

  it('reports empty SelectContent with WCAG 1.3.1', async () => {
    await mountVue(() =>
      h(Select, { multiple: true }, () => [h(SelectControl, { 'aria-label': 'Test' }), h(SelectContent, null, () => [])]),
    );

    expect(errorSpy).toHaveBeenCalledWith(
      '[artui] <artui-select> [WCAG 1.3.1]: The <select> has no options. Add at least one <option>.',
    );
  });

  it('reports a whitespace-only option label with WCAG 1.3.1', async () => {
    await mountVue(() =>
      h(Select, { multiple: true }, () => [
        h(SelectControl, { 'aria-label': 'Test' }),
        h(SelectContent, null, () => h(SelectOption, { value: 'empty' }, () => '  ')),
      ]),
    );

    expect(errorSpy).toHaveBeenCalledWith(
      '[artui] <artui-select> [WCAG 1.3.1]: The option with value="empty" has no text. Give it a label people can read.',
    );
  });

  it('reports duplicate option values with WCAG 4.1.2', async () => {
    await mountVue(() =>
      h(Select, { multiple: true }, () => [
        h(SelectControl, { 'aria-label': 'Test' }),
        h(SelectContent, null, () => [
          h(SelectOption, { value: 'x' }, () => 'Option X'),
          h(SelectOption, { value: 'x' }, () => 'Option X duplicate'),
        ]),
      ]),
    );

    expect(errorSpy).toHaveBeenCalledWith(
      '[artui] <artui-select> [WCAG 4.1.2]: More than one option has value="x". Give each option a unique value.',
    );
  });

  it('an empty option label marks the element with a visible error', async () => {
    await mountVue(() =>
      h(Select, { multiple: true }, () => [
        h(SelectControl, { 'aria-label': 'Test' }),
        h(SelectContent, null, () => h(SelectOption, { value: 'empty' }, () => '')),
      ]),
    );

    expect(host()).toHaveAttribute('data-artui-error');
  });

  it('empty SelectContent marks the element with a visible error', async () => {
    await mountVue(() =>
      h(Select, { multiple: true }, () => [h(SelectControl, { 'aria-label': 'Test' }), h(SelectContent, null, () => [])]),
    );

    expect(host()).toHaveAttribute('data-artui-error');
  });

  it('reports a name that only turns out to be empty at runtime', async () => {
    const blank = ' ' as never;
    await mountVue(() =>
      h(Select, { 'aria-label': blank, 'onUpdate:modelValue': vi.fn() }, () => h(SelectOption, { value: 'be' }, () => 'Belgium')),
    );

    expect(errorSpy).toHaveBeenCalledWith(
      '[artui] <artui-select> [WCAG 4.1.2]: The <select> is named "" by its aria-label, which says nothing. Write a name that says what it is for.',
    );
  });

  it('does not report a correctly used select', async () => {
    await mountVue(() => basicSelect());

    expect(errorSpy).not.toHaveBeenCalled();
  });

  // vue-tsc cannot see slot content, so this one compiles in Vue; the element reports it.
  it('reports a visible label next to an aria-label', async () => {
    await mountVue(() =>
      h(Select, { multiple: true }, () => [
        h(SelectControl, { 'aria-label': 'Countries' }, () => 'Pick countries'),
        h(SelectContent, null, () => h(SelectOption, { value: 'be' }, () => 'Belgium')),
      ]),
    );

    expect(errorSpy).toHaveBeenCalledWith(
      '[artui] <artui-select> [WCAG 2.5.3]: The <select> has both a <label> and aria-label. Keep one: aria-label replaces the visible label for screen readers.',
    );
  });

  // vue-tsc cannot require slot content either.
  it('reports a SelectControl without any name', async () => {
    await mountVue(() =>
      h(Select, { multiple: true }, () => [h(SelectControl), h(SelectContent, null, countryOptions)]),
    );

    expect(host()).toHaveAttribute('data-artui-error');
  });

  // Uncontrolled / defaultValue

  it('defaultValue initializes selection in uncontrolled mode', async () => {
    await mountVue(() => basicSelect({ defaultValue: ['nl'] }));

    expect(withinShadow(host()).getByRole('button', { name: 'Remove Netherlands' })).toBeInTheDocument();
  });

  it('selection updates in uncontrolled mode without external state', async () => {
    const user = userEvent.setup();
    await mountVue(() => basicSelect());
    await user.click(trigger());

    await user.click(withinShadow(host()).getByRole('option', { name: /Belgium/ }));

    expect(withinShadow(host()).getByRole('button', { name: 'Remove Belgium' })).toBeInTheDocument();
  });

  // SelectControl accessible name variants

  it('SelectControl accepts aria-labelledby for accessible name', async () => {
    await mountVue(() =>
      h('div', [
        h('span', { id: 'lbl' }, 'Select countries'),
        h(Select, { multiple: true }, () => [
          h(SelectControl, { 'aria-labelledby': 'lbl' }),
          h(SelectContent, null, () => h(SelectOption, { value: 'be' }, () => 'Belgium')),
        ]),
      ]),
    );

    expect(trigger('Select countries')).toBeInTheDocument();
  });

  it('SelectControl accepts its slot as accessible name', async () => {
    await mountVue(() =>
      h(Select, { multiple: true }, () => [
        h(SelectControl, null, () => 'Pick countries'),
        h(SelectContent, null, () => h(SelectOption, { value: 'be' }, () => 'Belgium')),
      ]),
    );

    expect(trigger('Pick countries')).toBeInTheDocument();
  });

  it('SelectControl slot renders as a visible label for the select', async () => {
    await mountVue(() =>
      h(Select, { multiple: true }, () => [
        h(SelectControl, null, () => 'Pick countries'),
        h(SelectContent, null, () => h(SelectOption, { value: 'be' }, () => 'Belgium')),
      ]),
    );

    expect(screen.getByText('Pick countries')).toBeVisible();
  });

  it('SelectControl slot renders the label inside the element', async () => {
    await mountVue(() =>
      h(Select, { multiple: true }, () => [
        h(SelectControl, null, () => 'Pick countries'),
        h(SelectContent, null, () => h(SelectOption, { value: 'be' }, () => 'Belgium')),
      ]),
    );

    expect(screen.getByText('Pick countries').parentElement).toBe(host());
  });

  it('focuses the trigger when the SelectControl label is clicked', async () => {
    const user = userEvent.setup();
    await mountVue(() =>
      h(Select, { multiple: true }, () => [
        h(SelectControl, null, () => 'Pick countries'),
        h(SelectContent, null, () => h(SelectOption, { value: 'be' }, () => 'Belgium')),
      ]),
    );

    await user.click(screen.getByText('Pick countries'));

    expect(shadow().activeElement).toBe(trigger('Pick countries'));
  });

  it('finds SelectControl and SelectContent inside a fragment', async () => {
    await mountVue(() =>
      h(Select, { multiple: true, defaultValue: ['be'] }, () =>
        h(Fragment, [
          h(SelectControl, { 'aria-label': 'Countries' }),
          h(SelectContent, null, () => h(SelectOption, { value: 'be' }, () => 'Belgium')),
        ]),
      ),
    );

    expect(withinShadow(host()).getByRole('button', { name: 'Remove Belgium' })).toBeInTheDocument();
  });

  // The slot captures the text, as React's rerender passes new children.
  it('renames the trigger when the SelectControl slot changes', async () => {
    const label = ref('Pick countries');
    await mountVue(() => {
      const text = label.value;
      return h(Select, { multiple: true }, () => [
        h(SelectControl, null, () => text),
        h(SelectContent, null, () => h(SelectOption, { value: 'be' }, () => 'Belgium')),
      ]);
    });

    label.value = 'Kies landen';
    await flush();

    expect(trigger('Kies landen')).toBeInTheDocument();
  });

  // A template passes SelectControl's props as written: kebab-case, and '' for a bare boolean.
  it('reads show-clear-all and clear-all-label written in kebab case', async () => {
    await mountVue(() =>
      h(Select, { multiple: true, defaultValue: ['be'] }, () => [
        h(SelectControl, { 'aria-label': 'Pays', 'show-clear-all': '', 'clear-all-label': 'Tout effacer' }),
        h(SelectContent, null, () => h(SelectOption, { value: 'be' }, () => 'Belgique')),
      ]),
    );

    expect(withinShadow(host()).getByRole('button', { name: 'Tout effacer' })).toBeInTheDocument();
  });

  it('reads remove-label written in kebab case', async () => {
    await mountVue(() =>
      h(Select, { multiple: true, defaultValue: ['be'] }, () => [
        h(SelectControl, { 'aria-label': 'Pays', 'remove-label': (label: string) => `Supprimer ${label}` }),
        h(SelectContent, null, () => h(SelectOption, { value: 'be' }, () => 'Belgique')),
      ]),
    );

    expect(withinShadow(host()).getByRole('button', { name: 'Supprimer Belgique' })).toBeInTheDocument();
  });

  // Live region announces deselection

  it('live region announces when a chip is removed via remove button', async () => {
    const user = userEvent.setup();
    await mountVue(() => basicSelect({ defaultValue: ['be'] }));

    await user.click(withinShadow(host()).getByRole('button', { name: 'Remove Belgium' }));
    await flush();

    expect(liveRegion()?.textContent).toMatch(/Belgium removed/);
  });

  it('live region announces when Backspace removes last chip', async () => {
    await mountVue(() => basicSelect({ defaultValue: ['be'] }));

    fireEvent.keyDown(trigger(), { key: 'Backspace' });
    await flush();

    expect(liveRegion()?.textContent).toMatch(/Belgium removed/);
  });

  // Single mode

  it('single mode renders a native <select> element', async () => {
    await mountVue(() =>
      h(Select, { 'aria-label': 'Country' }, () => [
        h(SelectOption, { value: 'be' }, () => 'Belgium'),
        h(SelectOption, { value: 'nl' }, () => 'Netherlands'),
      ]),
    );

    expect(screen.getByRole('combobox', { name: 'Country' })).toBeInTheDocument();
  });

  it('single mode: the native select stays in view', async () => {
    await mountVue(() => h(Select, { 'aria-label': 'Country' }, () => h(SelectOption, { value: 'be' }, () => 'Belgium')));

    expect(screen.getByRole('combobox', { name: 'Country' }).assignedSlot).not.toBeNull();
  });

  it('single mode: label names the native select', async () => {
    await mountVue(() => h(Select, { label: 'Country' }, () => h(SelectOption, { value: 'be' }, () => 'Belgium')));

    expect(screen.getByRole('combobox', { name: 'Country' })).toBeInTheDocument();
  });

  it('single mode: label renders a <label> inside the element', async () => {
    await mountVue(() => h(Select, { label: 'Country' }, () => h(SelectOption, { value: 'be' }, () => 'Belgium')));

    expect(screen.getByText('Country').parentElement).toBe(host());
  });

  it('single mode: the label has the artui-select-label class', async () => {
    await mountVue(() => h(Select, { label: 'Country' }, () => h(SelectOption, { value: 'be' }, () => 'Belgium')));

    expect(screen.getByText('Country')).toHaveClass('artui-select-label');
  });

  it('single mode: clicking the label focuses the native select', async () => {
    const user = userEvent.setup();
    await mountVue(() => h(Select, { label: 'Country' }, () => h(SelectOption, { value: 'be' }, () => 'Belgium')));

    await user.click(screen.getByText('Country'));

    expect(screen.getByRole('combobox', { name: 'Country' })).toHaveFocus();
  });

  it('single mode: label stays off the native select', async () => {
    await mountVue(() => h(Select, { label: 'Country' }, () => h(SelectOption, { value: 'be' }, () => 'Belgium')));

    expect(nativeSelect()).not.toHaveAttribute('label');
  });

  it('single mode: label leaves the element without a dev error', async () => {
    await mountVue(() => h(Select, { label: 'Country' }, () => h(SelectOption, { value: 'be' }, () => 'Belgium')));

    expect(host()).not.toHaveAttribute('data-artui-error');
  });

  it('single mode: the label points at an id given to the Select', async () => {
    await mountVue(() => h(Select, { label: 'Country', id: 'country' }, () => h(SelectOption, { value: 'be' }, () => 'Belgium')));

    expect(screen.getByRole('combobox', { name: 'Country' })).toHaveAttribute('id', 'country');
  });

  it('single mode: aria-label is forwarded to the native select', async () => {
    await mountVue(() => h(Select, { 'aria-label': 'Country' }, () => h(SelectOption, { value: 'be' }, () => 'Belgium')));

    expect(screen.getByRole('combobox', { name: 'Country' })).toHaveAttribute('aria-label', 'Country');
  });

  it('single mode: aria-labelledby is forwarded to the native select', async () => {
    await mountVue(() =>
      h('div', [
        h('span', { id: 'country-label' }, 'Country'),
        h(Select, { 'aria-labelledby': 'country-label' }, () => h(SelectOption, { value: 'be' }, () => 'Belgium')),
      ]),
    );

    expect(screen.getByRole('combobox', { name: 'Country' })).toHaveAttribute('aria-labelledby', 'country-label');
  });

  it('single mode: selecting an option emits update:modelValue with a string', async () => {
    const user = userEvent.setup();
    const handleUpdate = vi.fn();
    await mountVue(() =>
      h(Select, { 'aria-label': 'Country', 'onUpdate:modelValue': handleUpdate }, () => [
        h(SelectOption, { value: 'be' }, () => 'Belgium'),
        h(SelectOption, { value: 'nl' }, () => 'Netherlands'),
      ]),
    );

    await user.selectOptions(screen.getByRole('combobox', { name: 'Country' }), 'nl');

    expect(handleUpdate).toHaveBeenCalledWith('nl');
  });

  it('single mode: a bound value reflects selection on the native select', async () => {
    await mountVue(() =>
      h(Select, { 'aria-label': 'Country', modelValue: 'nl', 'onUpdate:modelValue': vi.fn() }, () => [
        h(SelectOption, { value: 'be' }, () => 'Belgium'),
        h(SelectOption, { value: 'nl' }, () => 'Netherlands'),
      ]),
    );

    expect(screen.getByRole('combobox', { name: 'Country' })).toHaveValue('nl');
  });

  it('single mode: a v-model-bound value follows the native select', async () => {
    const user = userEvent.setup();
    const value = ref('be');
    await mountVue(() =>
      h(Select, { 'aria-label': 'Country', modelValue: value.value, 'onUpdate:modelValue': (next) => (value.value = next as string) }, () => [
        h(SelectOption, { value: 'be' }, () => 'Belgium'),
        h(SelectOption, { value: 'nl' }, () => 'Netherlands'),
      ]),
    );

    await user.selectOptions(screen.getByRole('combobox', { name: 'Country' }), 'nl');

    expect(value.value).toBe('nl');
  });

  it('single mode: keeps the bound value when the owner does not accept a change', async () => {
    const user = userEvent.setup();
    await mountVue(() =>
      h(Select, { 'aria-label': 'Country', modelValue: 'be', 'onUpdate:modelValue': vi.fn() }, () => [
        h(SelectOption, { value: 'be' }, () => 'Belgium'),
        h(SelectOption, { value: 'nl' }, () => 'Netherlands'),
      ]),
    );

    await user.selectOptions(screen.getByRole('combobox', { name: 'Country' }), 'nl');
    await flush();

    expect(screen.getByRole('combobox', { name: 'Country' })).toHaveValue('be');
  });

  it('single mode: name prop is forwarded to the native select', async () => {
    await mountVue(() =>
      h(Select, { 'aria-label': 'Country', name: 'country' }, () => h(SelectOption, { value: 'be' }, () => 'Belgium')),
    );

    expect(screen.getByRole('combobox', { name: 'Country' })).toHaveAttribute('name', 'country');
  });

  it('single mode: disabled prop disables the native select', async () => {
    await mountVue(() =>
      h(Select, { 'aria-label': 'Country', disabled: true }, () => h(SelectOption, { value: 'be' }, () => 'Belgium')),
    );

    expect(screen.getByRole('combobox', { name: 'Country' })).toBeDisabled();
  });

  it('single mode: defaultValue initializes the native select selection', async () => {
    await mountVue(() =>
      h(Select, { 'aria-label': 'Country', defaultValue: 'nl' }, () => [
        h(SelectOption, { value: 'be' }, () => 'Belgium'),
        h(SelectOption, { value: 'nl' }, () => 'Netherlands'),
      ]),
    );

    expect(screen.getByRole('combobox', { name: 'Country' })).toHaveValue('nl');
  });

  it('single mode: class goes to the native select', async () => {
    await mountVue(() =>
      h(Select, { 'aria-label': 'Country', class: 'my-select' }, () => h(SelectOption, { value: 'be' }, () => 'Belgium')),
    );

    expect(screen.getByRole('combobox', { name: 'Country' })).toHaveClass('my-select');
  });

  // Group: multi mode

  function groupedSelect(disabled = false): VNode {
    return h(Select, { multiple: true }, () => [
      h(SelectControl, { 'aria-label': 'Countries' }),
      h(SelectContent, null, () =>
        h(SelectGroup, { label: 'Benelux', disabled }, () => [
          h(SelectOption, { value: 'be' }, () => 'Belgium'),
          h(SelectOption, { value: 'nl' }, () => 'Netherlands'),
        ]),
      ),
    ]);
  }

  it('SelectGroup renders with role=group in the custom panel', async () => {
    const user = userEvent.setup();
    await mountVue(() => groupedSelect());

    await user.click(trigger());

    expect(withinShadow(host()).getByRole('group')).toBeInTheDocument();
  });

  it('SelectGroup has aria-label matching the label prop', async () => {
    const user = userEvent.setup();
    await mountVue(() => groupedSelect());

    await user.click(trigger());

    expect(withinShadow(host()).getByRole('group')).toHaveAttribute('aria-label', 'Benelux');
  });

  it('SelectGroup header label text is visible in the panel', async () => {
    const user = userEvent.setup();
    await mountVue(() => groupedSelect());

    await user.click(trigger());

    expect(shadow().querySelector('.artui-select-group-label')?.textContent).toBe('Benelux');
  });

  it('SelectGroup header is aria-hidden=true', async () => {
    const user = userEvent.setup();
    await mountVue(() => groupedSelect());

    await user.click(trigger());

    expect(shadow().querySelector('.artui-select-group-label')).toHaveAttribute('aria-hidden', 'true');
  });

  it('options inside a disabled SelectGroup have a disabled optgroup in the native select', async () => {
    await mountVue(() => groupedSelect(true));

    expect(document.querySelector("optgroup[label='Benelux']")).toHaveAttribute('disabled');
  });

  it('SelectGroup renders as optgroup in the native hidden select', async () => {
    await mountVue(() => groupedSelect());

    expect(document.querySelector("optgroup[label='Benelux']")).toBeInTheDocument();
  });

  // Clear-all: multi mode (via SelectControl)

  function clearAllSelect(control: Record<string, unknown>, defaultValue: readonly string[], handleUpdate = vi.fn()): VNode {
    return h(Select, { multiple: true, defaultValue, 'onUpdate:modelValue': handleUpdate }, () => [
      h(SelectControl, { 'aria-label': 'Countries', showClearAll: true, ...control }),
      h(SelectContent, null, () => [
        h(SelectOption, { value: 'be' }, () => 'Belgium'),
        h(SelectOption, { value: 'nl' }, () => 'Netherlands'),
      ]),
    ]);
  }

  it('clear-all button is not rendered when showClearAll is absent', async () => {
    await mountVue(() => basicSelect({ defaultValue: ['be'] }));

    expect(withinShadow(host()).queryByRole('button', { name: 'Clear all selections' })).not.toBeInTheDocument();
  });

  it('clear-all button is not rendered when showClearAll=true but nothing is selected', async () => {
    await mountVue(() => clearAllSelect({}, []));

    expect(withinShadow(host()).queryByRole('button', { name: 'Clear all selections' })).not.toBeInTheDocument();
  });

  it('clear-all button is rendered when showClearAll=true and selection exists', async () => {
    await mountVue(() => clearAllSelect({}, ['be']));

    expect(withinShadow(host()).getByRole('button', { name: 'Clear all selections' })).toBeInTheDocument();
  });

  it('clicking clear-all emits update:modelValue with an empty array', async () => {
    const user = userEvent.setup();
    const handleUpdate = vi.fn();
    await mountVue(() => clearAllSelect({}, ['be', 'nl'], handleUpdate));

    await user.click(withinShadow(host()).getByRole('button', { name: 'Clear all selections' }));

    expect(handleUpdate).toHaveBeenCalledWith([]);
  });

  it('clicking clear-all updates live region to All selections cleared', async () => {
    const user = userEvent.setup();
    await mountVue(() => clearAllSelect({}, ['be']));

    await user.click(withinShadow(host()).getByRole('button', { name: 'Clear all selections' }));
    await flush();

    expect(liveRegion()?.textContent).toMatch(/All selections cleared/);
  });

  it('clearAllLabel prop on SelectControl customizes the clear-all button accessible name', async () => {
    await mountVue(() => clearAllSelect({ 'aria-label': 'Pays', clearAllLabel: 'Tout effacer' }, ['be']));

    expect(withinShadow(host()).getByRole('button', { name: 'Tout effacer' })).toBeInTheDocument();
  });

  // Native select in multi mode: the form control behind the UI

  // No slot shows the <select>, so it is out of view, out of the tab order and
  // out of the accessibility tree, while it still submits with its form.
  it('keeps the native select out of view in multi mode', async () => {
    await mountVue(() => basicSelect());

    expect(nativeSelect().assignedSlot).toBeNull();
  });

  it('native select reflects current multi selection', async () => {
    await mountVue(() => basicSelect({ defaultValue: ['be', 'nl'] }));

    expect(Array.from(nativeSelect().selectedOptions, (option) => option.value)).toEqual(['be', 'nl']);
  });

  // Bug fix: trigger is first tab stop (WCAG 2.1.1 / 2.4.3)

  it('trigger receives focus before chip remove buttons in tab order (DOM order)', async () => {
    await mountVue(() => basicSelect({ defaultValue: ['be', 'nl'] }));

    const firstRemoveButton = shadow().querySelector('.artui-select-tag-remove') as HTMLElement;
    expect(trigger().compareDocumentPosition(firstRemoveButton) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  // Bug fix: trigger aria-describedby announces selection summary (WCAG 1.3.1)

  it('trigger aria-describedby resolves to text listing selected option labels', async () => {
    await mountVue(() => basicSelect({ defaultValue: ['be', 'nl'] }));

    const descriptionId = trigger().getAttribute('aria-describedby') ?? '';
    expect(shadow().getElementById(descriptionId)?.textContent).toBe('2 selected: Belgium, Netherlands');
  });

  it('trigger aria-describedby description says none selected when empty', async () => {
    await mountVue(() => basicSelect());

    const descriptionId = trigger().getAttribute('aria-describedby') ?? '';
    expect(shadow().getElementById(descriptionId)?.textContent).toMatch(/None selected/i);
  });

  it('trigger aria-describedby description updates when selection changes', async () => {
    const user = userEvent.setup();
    await mountVue(() => basicSelect());
    const descriptionId = trigger().getAttribute('aria-describedby') ?? '';
    await user.click(trigger());

    await user.click(withinShadow(host()).getByRole('option', { name: /Belgium/ }));

    expect(shadow().getElementById(descriptionId)?.textContent).toMatch(/Belgium/);
  });

  // Vue

  it('mounts without a Vue warning', async () => {
    const { warnings } = await mountVue(() => basicSelect({ defaultValue: ['be'] }));

    expect(warnings).toEqual([]);
  });

  it('mounts a single select without a Vue warning', async () => {
    const { warnings } = await mountVue(() =>
      h(Select, { 'aria-label': 'Country' }, () => h(SelectOption, { value: 'be' }, () => 'Belgium')),
    );

    expect(warnings).toEqual([]);
  });

  it('mounts a labelled single select without a Vue warning', async () => {
    const { warnings } = await mountVue(() =>
      h(Select, { label: 'Country' }, () => h(SelectOption, { value: 'be' }, () => 'Belgium')),
    );

    expect(warnings).toEqual([]);
  });

  it('mounts a select with a visible label without a Vue warning', async () => {
    const { warnings } = await mountVue(() =>
      h(Select, { multiple: true }, () => [h(SelectControl, null, () => 'Pick countries'), h(SelectContent, null, countryOptions)]),
    );

    expect(warnings).toEqual([]);
  });
});

describe('server rendering (Vue)', () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    errorSpy.mockRestore();
    document.body.innerHTML = '';
  });

  // The same strings as select.vue.server.test.ts, which renders the SSR build.
  it('renders a working native select into the server HTML (single)', async () => {
    const html = await renderVueToString(() =>
      h(Select, { 'aria-label': 'Country', name: 'country', defaultValue: 'nl' }, () => [
        h(SelectOption, { value: 'be' }, () => 'Belgium'),
        h(SelectOption, { value: 'nl' }, () => 'Netherlands'),
      ]),
    );

    expect(html).toBe(
      '<artui-select><!----><select aria-label="Country" name="country"><!--[-->' +
        '<option value="be"><!--[-->Belgium<!--]--></option>' +
        '<option value="nl" selected><!--[-->Netherlands<!--]--></option>' +
        '<!--]--></select></artui-select>',
    );
  });

  it('renders a working native select multiple into the server HTML (multi)', async () => {
    const html = await renderVueToString(() => basicSelect({ defaultValue: ['be'] }));

    expect(html).toBe(
      '<artui-select><!----><select aria-label="Countries" id="v-0-select" multiple><!--[-->' +
        '<option value="be" selected><!--[-->Belgium<!--]--></option>' +
        '<option value="nl"><!--[-->Netherlands<!--]--></option>' +
        '<option value="fr" disabled><!--[-->France<!--]--></option>' +
        '<!--]--></select></artui-select>',
    );
  });

  it('hydrates an uncontrolled multi select without a mismatch', async () => {
    const { warnings } = await hydrateVue(() => basicSelect({ defaultValue: ['be'] }));

    expect(warnings).toEqual([]);
  });

  it('hydrates a bound, open multi select without a mismatch', async () => {
    const { warnings } = await hydrateVue(() => basicSelect({ modelValue: ['be'], open: true }));

    expect(warnings).toEqual([]);
  });

  it('hydrates a bound, open multi select without a console error', async () => {
    await hydrateVue(() => basicSelect({ modelValue: ['be'], open: true }));

    expect(errorSpy).not.toHaveBeenCalled();
  });

  it('hydrates a multi select with a visible label without a mismatch', async () => {
    const { warnings } = await hydrateVue(() =>
      h(Select, { multiple: true }, () => [h(SelectControl, null, () => 'Pick countries'), h(SelectContent, null, countryOptions)]),
    );

    expect(warnings).toEqual([]);
  });

  it('hydrates a labelled single select without a mismatch', async () => {
    const { warnings } = await hydrateVue(() =>
      h(Select, { label: 'Country', defaultValue: 'nl' }, () => [
        h(SelectOption, { value: 'be' }, () => 'Belgium'),
        h(SelectOption, { value: 'nl' }, () => 'Netherlands'),
      ]),
    );

    expect(warnings).toEqual([]);
  });

  it('hydrates a single select without a mismatch', async () => {
    const { warnings } = await hydrateVue(() =>
      h(Select, { 'aria-label': 'Country', defaultValue: 'nl' }, () => [
        h(SelectOption, { value: 'be' }, () => 'Belgium'),
        h(SelectOption, { value: 'nl' }, () => 'Netherlands'),
      ]),
    );

    expect(warnings).toEqual([]);
  });

  it('emits update:modelValue after hydration', async () => {
    const user = userEvent.setup();
    const handleUpdate = vi.fn();
    await hydrateVue(() => basicSelect({ 'onUpdate:modelValue': handleUpdate }));
    await user.click(trigger());

    await user.click(withinShadow(host()).getByRole('option', { name: /Belgium/ }));

    expect(handleUpdate).toHaveBeenCalledWith(['be']);
  });

  it('emits update:open after hydration', async () => {
    const user = userEvent.setup();
    const handleOpen = vi.fn();
    await hydrateVue(() => basicSelect({ 'onUpdate:open': handleOpen }));

    await user.click(trigger());

    expect(handleOpen).toHaveBeenCalledWith(true);
  });

  it('keeps the v-model state across hydration', async () => {
    const Page = defineComponent(() => {
      const value = ref<readonly string[]>(['nl']);
      return () => basicSelect({ modelValue: value.value, 'onUpdate:modelValue': (next) => (value.value = next as string[]) });
    });
    await hydrateVue(Page);

    expect(withinShadow(host()).getByRole('button', { name: 'Remove Netherlands' })).toBeInTheDocument();
  });
});

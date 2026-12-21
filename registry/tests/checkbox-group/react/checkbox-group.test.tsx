import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { CheckboxGroup } from '../../../components/checkbox-group/react/checkbox-group';
import { flush, hydrate } from '../../helpers';

import type { ReactElement } from 'react';
import type { CheckboxGroupProps } from '../../../components/checkbox-group/react/checkbox-group';

const TOPPINGS = [
  <CheckboxGroup.Option key="cheese" value="cheese">
    Cheese
  </CheckboxGroup.Option>,
  <CheckboxGroup.Option key="ham" value="ham" description="From the farm">
    Ham
  </CheckboxGroup.Option>,
  <CheckboxGroup.Option key="olives" value="olives">
    Olives
  </CheckboxGroup.Option>,
];

function Toppings(props: Partial<CheckboxGroupProps>): ReactElement {
  return (
    <CheckboxGroup legend="Toppings" name="toppings" {...(props as object)}>
      {TOPPINGS}
    </CheckboxGroup>
  );
}

function ControlledToppings(): ReactElement {
  const [value, setValue] = useState<string[]>(['ham']);
  return (
    <CheckboxGroup
      legend="Toppings"
      value={value}
      onValueChange={setValue}
    >
      {TOPPINGS}
    </CheckboxGroup>
  );
}

function FixedToppings(): ReactElement {
  return (
    <CheckboxGroup legend="Toppings" value={['ham']} onValueChange={() => {}}>
      {TOPPINGS}
    </CheckboxGroup>
  );
}

function host(): HTMLElement {
  return document.querySelector('artui-checkbox-group') as HTMLElement;
}

function box(name: string): HTMLInputElement {
  return screen.getByRole('checkbox', { name }) as HTMLInputElement;
}

async function renderGroup(ui: ReactElement): Promise<void> {
  render(ui);
  await flush();
}

describe('CheckboxGroup (React)', () => {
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

  describe('markup', () => {
    it('names the group after the legend', async () => {
      await renderGroup(<Toppings />);

      expect(screen.getByRole('group', { name: 'Toppings' })).toBeInTheDocument();
    });

    it('names each checkbox after its children', async () => {
      await renderGroup(<Toppings />);

      expect(box('Olives')).toHaveAttribute('value', 'olives');
    });

    it('describes a checkbox with its description', async () => {
      await renderGroup(<Toppings />);

      expect(box('Ham')).toHaveAccessibleDescription('From the farm');
    });

    it('gives every checkbox the group name', async () => {
      await renderGroup(<Toppings />);

      expect(box('Cheese')).toHaveAttribute('name', 'toppings');
    });

    it('describes the group with the hint', async () => {
      await renderGroup(<Toppings hint="Choose any." />);

      expect(screen.getByRole('group')).toHaveAccessibleDescription('Choose any.');
    });

    it('describes the group with the error after the hint', async () => {
      await renderGroup(<Toppings hint="Choose any." error="We are out of olives." />);

      expect(screen.getByRole('group')).toHaveAccessibleDescription('Choose any. We are out of olives.');
    });

    it('marks the checkboxes invalid while there is an error', async () => {
      await renderGroup(<Toppings error="We are out of olives." />);

      expect(box('Cheese')).toHaveAttribute('aria-invalid', 'true');
    });

    it('disables every checkbox through the fieldset', async () => {
      await renderGroup(<Toppings disabled />);

      expect(screen.getByRole('group')).toHaveAttribute('disabled');
    });

    it('disables one option', async () => {
      await renderGroup(
        <CheckboxGroup legend="Toppings">
          <CheckboxGroup.Option value="ham" disabled>
            Ham
          </CheckboxGroup.Option>
        </CheckboxGroup>,
      );

      expect(box('Ham')).toBeDisabled();
    });

    it('puts variant, orientation and className on the host', async () => {
      await renderGroup(<Toppings variant="cards" orientation="horizontal" className="wide" />);

      expect([host().getAttribute('variant'), host().getAttribute('orientation'), host().className]).toEqual([
        'cards',
        'horizontal',
        'wide',
      ]);
    });

    it('reports no misuse', async () => {
      await renderGroup(<Toppings max={2} hint="Choose up to 2." />);

      expect(host()).not.toHaveAttribute('data-artui-error');
    });

    it('throws for an Option outside a CheckboxGroup', () => {
      expect(() => render(<CheckboxGroup.Option value="ham">Ham</CheckboxGroup.Option>)).toThrow(
        '<CheckboxGroup.Option> must be inside a <CheckboxGroup>',
      );
    });
  });

  describe('value', () => {
    it('checks the boxes in defaultValue', async () => {
      await renderGroup(<Toppings defaultValue={['olives']} />);

      expect(box('Olives').checked).toBe(true);
    });

    it('calls onValueChange with the checked values', async () => {
      const onValueChange = vi.fn();
      await renderGroup(<Toppings defaultValue={['olives']} onValueChange={onValueChange} />);

      await userEvent.click(box('Cheese'));

      expect(onValueChange).toHaveBeenCalledWith(['cheese', 'olives']);
    });

    it('follows a controlled value', async () => {
      await renderGroup(<ControlledToppings />);

      await userEvent.click(box('Cheese'));

      expect([box('Cheese').checked, box('Ham').checked]).toEqual([true, true]);
    });

    it('keeps a box unchecked when the parent does not take the change', async () => {
      await renderGroup(<FixedToppings />);

      await userEvent.click(box('Cheese'));

      expect(box('Cheese').checked).toBe(false);
    });

    it('submits the checked boxes with a form', async () => {
      await renderGroup(
        <form>
          <Toppings defaultValue={['ham']} />
        </form>,
      );

      expect(new FormData(document.querySelector('form') as HTMLFormElement).getAll('toppings')).toEqual(['ham']);
    });
  });

  describe('select all', () => {
    it('renders a select-all checkbox named "Select all"', async () => {
      await renderGroup(<Toppings selectAll />);

      expect(box('Select all')).toBeInTheDocument();
    });

    it('names the select-all checkbox after selectAllLabel', async () => {
      await renderGroup(<Toppings selectAll selectAllLabel="Alles kiezen" />);

      expect(box('Alles kiezen')).toBeInTheDocument();
    });

    it('reports every value once when select-all is ticked', async () => {
      const onValueChange = vi.fn();
      await renderGroup(<Toppings selectAll onValueChange={onValueChange} />);

      await userEvent.click(box('Select all'));

      expect(onValueChange.mock.calls).toEqual([[['cheese', 'ham', 'olives']]]);
    });

    it('ticks every box of a controlled group', async () => {
      function ControlledAll(): ReactElement {
        const [value, setValue] = useState<string[]>([]);
        return (
          <CheckboxGroup legend="Toppings" selectAll value={value} onValueChange={setValue}>
            {TOPPINGS}
          </CheckboxGroup>
        );
      }
      await renderGroup(<ControlledAll />);

      await userEvent.click(box('Select all'));

      expect(box('Olives').checked).toBe(true);
    });

    it('makes select-all mixed when some boxes are checked', async () => {
      await renderGroup(<Toppings selectAll defaultValue={['ham']} />);

      expect(box('Select all').indeterminate).toBe(true);
    });
  });

  describe('how many to choose', () => {
    it('blocks the form while a required group has nothing checked', async () => {
      await renderGroup(
        <form>
          <Toppings required />
        </form>,
      );

      expect((document.querySelector('form') as HTMLFormElement).checkValidity()).toBe(false);
    });

    it('shows the max message as soon as a box too many is ticked', async () => {
      await renderGroup(<Toppings max={1} hint="Choose one." defaultValue={['ham']} />);

      await userEvent.click(box('Cheese'));

      expect(screen.getByRole('group')).toHaveAccessibleDescription('Choose one. Select no more than 1.');
    });

    it('uses minMessage', async () => {
      await renderGroup(<Toppings min={2} hint="Choose two or more." minMessage="Kies er minstens {min}." />);

      expect(box('Cheese').validationMessage).toBe('Kies er minstens 2.');
    });

    it('uses maxMessage', async () => {
      await renderGroup(<Toppings max={1} hint="Choose one." maxMessage="Kies er hoogstens {max}." defaultValue={['ham', 'olives']} />);

      expect(box('Cheese').validationMessage).toBe('Kies er hoogstens 1.');
    });
  });

  describe('server rendering and hydration', () => {
    it('renders checked boxes into the server HTML', () => {
      const html = renderToString(<Toppings defaultValue={['ham']} />);

      expect(html).toContain('checked="" value="ham"');
    });

    it('hydrates without a recoverable error', async () => {
      const onRecoverableError = vi.fn();

      await hydrate(<Toppings selectAll required hint="Choose any." error="Try again." defaultValue={['ham']} />, {
        onRecoverableError,
      });

      expect(onRecoverableError).not.toHaveBeenCalled();
    });

    it('hydrates without a console error', async () => {
      await hydrate(<Toppings selectAll required hint="Choose any." error="Try again." defaultValue={['ham']} />);

      expect(errorSpy).not.toHaveBeenCalled();
    });

    it('works after hydration', async () => {
      const onValueChange = vi.fn();
      await hydrate(<Toppings onValueChange={onValueChange} />);

      await userEvent.click(box('Olives'));

      expect(onValueChange).toHaveBeenCalledWith(['olives']);
    });
  });
});

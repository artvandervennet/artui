import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, StrictMode, useState } from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Field } from '../../../components/field/react/field';
import { NumberField } from '../../../components/number-field/react/number-field';
import { flush, hydrate, renderServerHtml } from '../../helpers';

import type { ReactElement } from 'react';

function ControlledField({ onSave }: { onSave?: (value: number | null) => void }): ReactElement {
  const [value, setValue] = useState<number | null>(1);
  return (
    <>
      <Field label="Quantity">
        {(control) => (
          <NumberField
            {...control}
            locale="en"
            value={value}
            onValueChange={(next) => {
              setValue(next);
              onSave?.(next);
            }}
          />
        )}
      </Field>
      <button type="button" onClick={() => setValue(5)}>
        Five
      </button>
      <button type="button" onClick={() => setValue(null)}>
        Clear
      </button>
      <output>{String(value)}</output>
    </>
  );
}

function getInput(): HTMLInputElement {
  return document.querySelector('artui-number-field > input') as HTMLInputElement;
}

function getHost(): HTMLElement {
  return document.querySelector('artui-number-field') as HTMLElement;
}

async function renderField(ui: ReactElement): Promise<void> {
  render(ui);
  await flush();
}

describe('NumberField (React)', () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    errorSpy.mockRestore();
    document.body.innerHTML = '';
  });

  describe('markup', () => {
    it('renders a text input', async () => {
      await renderField(<Field label="Quantity">{(control) => <NumberField {...control} />}</Field>);

      expect(getInput()).toHaveAttribute('type', 'text');
    });

    it('names the spinbutton after the label prop', async () => {
      await renderField(<Field label="Quantity">{(control) => <NumberField {...control} />}</Field>);

      expect(screen.getByRole('spinbutton')).toHaveAccessibleName('Quantity');
    });

    it('describes the input with the hint of its Field', async () => {
      await renderField(<Field label="Quantity" hint="Up to 10 per order.">{(control) => <NumberField {...control} />}</Field>);

      expect(screen.getByRole('spinbutton')).toHaveAccessibleDescription('Up to 10 per order.');
    });

    it('reads the unit with the value', async () => {
      await renderField(<Field label="Weight">{(control) => <NumberField {...control} unit="kg" locale="en" defaultValue={2} />}</Field>);

      expect(getInput()).toHaveAttribute('aria-valuetext', '2 kg');
    });

    it('writes the default value in the locale', async () => {
      await renderField(<Field label="Price">{(control) => <NumberField {...control} locale="nl-BE" step={0.5} defaultValue={1234.5} />}</Field>);

      expect(getInput().value).toBe('1.234,5');
    });

    it('puts min, max and step on the host', async () => {
      await renderField(<Field label="Quantity">{(control) => <NumberField {...control} min={1} max={10} step={1} />}</Field>);

      expect([getHost().getAttribute('min'), getHost().getAttribute('max'), getHost().getAttribute('step')]).toEqual([
        '1',
        '10',
        '1',
      ]);
    });

    it('puts a translated message on the host', async () => {
      await renderField(<Field label="Aantal">{(control) => <NumberField {...control} max={10} messages={{ rangeOverflow: 'Hoogstens {max}.' }} />}</Field>);

      expect(getHost()).toHaveAttribute('range-overflow-message', 'Hoogstens {max}.');
    });

    it('puts className on the host', async () => {
      await renderField(<Field label="Quantity">{(control) => <NumberField {...control} className="narrow" />}</Field>);

      expect(getHost()).toHaveClass('narrow');
    });

    it('passes ref to the input', async () => {
      const ref = createRef<HTMLInputElement>();

      await renderField(<Field label="Quantity">{(control) => <NumberField {...control} ref={ref} />}</Field>);

      expect(ref.current).toBe(getInput());
    });

    it('describes the input with the error of its Field', async () => {
      await renderField(<Field label="Quantity" error="Only 3 left.">{(control) => <NumberField {...control} />}</Field>);

      expect(screen.getByRole('spinbutton')).toHaveAccessibleDescription('Only 3 left.');
    });

    it('marks the input invalid while its Field has an error', async () => {
      await renderField(<Field label="Quantity" error="Only 3 left.">{(control) => <NumberField {...control} />}</Field>);

      expect(getInput()).toHaveAttribute('aria-invalid', 'true');
    });

    it('shows its own message in the Field once the person leaves the field', async () => {
      await renderField(<Field label="Quantity">{(control) => <NumberField {...control} locale="en" min={1} />}</Field>);

      await userEvent.type(getInput(), '0');
      await userEvent.tab();

      expect(screen.getByRole('spinbutton')).toHaveAccessibleDescription('Enter 1 or more.');
    });

    it('raises no development error for a correct field', async () => {
      await renderField(
        <Field label="Quantity" hint="Hint">{(control) => <NumberField {...control} min={0} max={10} unit="kg" stepButtons />}</Field>,
      );

      expect(document.querySelectorAll('[data-artui-error]')).toHaveLength(0);
    });
  });

  describe('step buttons', () => {
    it('names the increase button after the field', async () => {
      await renderField(<Field label="Quantity">{(control) => <NumberField {...control} stepButtons />}</Field>);

      expect(screen.getByRole('button', { name: 'Increase Quantity' })).toBeInTheDocument();
    });

    it('names the decrease button in the words given', async () => {
      await renderField(<Field label="Aantal">{(control) => <NumberField {...control} stepButtons={{ decrease: 'Minder', increase: 'Meer' }} />}</Field>);

      expect(screen.getByRole('button', { name: 'Minder Aantal' })).toBeInTheDocument();
    });

    it('keeps the buttons out of the tab order', async () => {
      await renderField(<Field label="Quantity">{(control) => <NumberField {...control} stepButtons />}</Field>);

      expect(screen.getByRole('button', { name: 'Increase Quantity' })).toHaveAttribute('tabindex', '-1');
    });

    it('disables the decrease button at min', async () => {
      await renderField(<Field label="Quantity">{(control) => <NumberField {...control} min={1} defaultValue={1} stepButtons />}</Field>);

      expect(screen.getByRole('button', { name: 'Decrease Quantity' })).toBeDisabled();
    });

    it('steps the number on a click', async () => {
      const onValueChange = vi.fn();
      await renderField(<Field label="Quantity">{(control) => <NumberField {...control} defaultValue={1} onValueChange={onValueChange} stepButtons />}</Field>);

      await userEvent.click(screen.getByRole('button', { name: 'Increase Quantity' }));

      expect(onValueChange).toHaveBeenCalledWith(2);
    });
  });

  describe('state', () => {
    it('calls onValueChange with the number the person types', async () => {
      const onValueChange = vi.fn();
      await renderField(<Field label="Price">{(control) => <NumberField {...control} locale="nl-BE" step={0.01} onValueChange={onValueChange} />}</Field>);

      await userEvent.type(getInput(), '1,5');

      expect(onValueChange).toHaveBeenLastCalledWith(1.5);
    });

    it('calls onValueChange with the stepped number on ArrowUp', async () => {
      const onValueChange = vi.fn();
      await renderField(<Field label="Quantity">{(control) => <NumberField {...control} defaultValue={1} onValueChange={onValueChange} />}</Field>);

      getInput().focus();
      await userEvent.keyboard('{ArrowUp}');

      expect(onValueChange).toHaveBeenCalledWith(2);
    });

    it('keeps a controlled field in step with the app', async () => {
      await renderField(<ControlledField />);

      getInput().focus();
      await userEvent.keyboard('{ArrowUp}');

      expect(document.querySelector('output')).toHaveTextContent('2');
    });

    it('leaves the text alone while the person types in a controlled field', async () => {
      await renderField(<ControlledField />);

      await userEvent.clear(getInput());
      await userEvent.type(getInput(), '1234');

      expect(getInput().value).toBe('1234');
    });

    it('keeps text that is not a number when the model becomes null', async () => {
      await renderField(<ControlledField />);

      await userEvent.clear(getInput());
      await userEvent.type(getInput(), '1x');

      expect(getInput().value).toBe('1x');
    });

    it('writes a number the app sets', async () => {
      await renderField(<ControlledField />);

      await userEvent.click(screen.getByRole('button', { name: 'Five' }));
      await flush();

      expect(getInput().value).toBe('5');
    });

    it('empties the field when the app sets null', async () => {
      await renderField(<ControlledField />);

      await userEvent.click(screen.getByRole('button', { name: 'Clear' }));
      await flush();

      expect(getInput().value).toBe('');
    });
  });

  describe('server rendering', () => {
    it('renders a labelled input that submits without script', () => {
      const html = renderToString(
        <Field id="qty" label="Quantity">{(control) => <NumberField {...control} name="quantity" min={1} defaultValue={2} />}</Field>,
      );

      expect(html).toBe(
        '<artui-field data-artui-hydrating=""><label id="_R_0_label" for="qty" class="artui-field-label">Quantity</label><p id="_R_0_error" class="artui-field-error" data-artui-error-message=""></p><artui-number-field min="1"><input aria-invalid="false" id="qty" type="text" inputMode="numeric" autoComplete="off" aria-labelledby="_R_0_label" name="quantity" value="2"/></artui-number-field></artui-field>',
      );
    });

    it('hydrates without a recoverable error', async () => {
      const onRecoverableError = vi.fn();

      await hydrate(<ControlledField />, { onRecoverableError });

      expect(onRecoverableError).not.toHaveBeenCalled();
    });

    it('hydrates without a console error', async () => {
      await hydrate(<Field label="Weight">{(control) => <NumberField {...control} locale="nl-BE" step={0.5} defaultValue={1.5} unit="kg" stepButtons />}</Field>);

      expect(errorSpy).not.toHaveBeenCalled();
    });

    // The person may type before the app hydrates; React keeps the DOM text
    // but not its own state.
    it('keeps text typed before hydration', async () => {
      const ui = <ControlledField />;
      const container = await renderServerHtml(ui);
      (container.querySelector('input') as HTMLInputElement).value = '7';

      await hydrate(ui, { container });

      expect((container.querySelector('input') as HTMLInputElement).value).toBe('7');
    });

    it('passes a number typed before hydration on to onValueChange', async () => {
      const onSave = vi.fn();
      const ui = <ControlledField onSave={onSave} />;
      const container = await renderServerHtml(ui);
      (container.querySelector('input') as HTMLInputElement).value = '7';

      await hydrate(ui, { container });

      expect(onSave.mock.calls).toEqual([[7]]);
    });

    it('passes a number typed before hydration on once in StrictMode', async () => {
      const onSave = vi.fn();
      const ui = (
        <StrictMode>
          <ControlledField onSave={onSave} />
        </StrictMode>
      );
      const container = await renderServerHtml(ui);
      (container.querySelector('input') as HTMLInputElement).value = '7';

      await hydrate(ui, { container });

      expect(onSave.mock.calls).toEqual([[7]]);
    });

    it('steps after hydration', async () => {
      const onSave = vi.fn();
      const { container } = await hydrate(<ControlledField onSave={onSave} />);

      (container.querySelector('input') as HTMLInputElement).focus();
      await userEvent.keyboard('{ArrowUp}');

      expect(onSave).toHaveBeenCalledWith(2);
    });
  });
});

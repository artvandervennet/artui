import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { RadioGroup } from '../../../components/radio-group/react/radio-group';
import { flush, hydrate, renderServerHtml } from '../../helpers';

import type { ReactElement } from 'react';

const ERROR = 'data-artui-error';

function Delivery(props: { onValueChange?: (value: string) => void; error?: string }): ReactElement {
  return (
    <form>
      <RadioGroup legend="Delivery" name="delivery" required onValueChange={props.onValueChange} error={props.error}>
        <RadioGroup.Option value="standard" description="3 to 5 working days">
          Standard
        </RadioGroup.Option>
        <RadioGroup.Option value="express">Express</RadioGroup.Option>
      </RadioGroup>
    </form>
  );
}

function ControlledDelivery(props: { isLocked?: boolean }): ReactElement {
  const [value, setValue] = useState('standard');
  return (
    <>
      <RadioGroup
        legend="Delivery"
        value={value}
        onValueChange={(next) => {
          if (!props.isLocked) setValue(next);
        }}
      >
        <RadioGroup.Option value="standard">Standard</RadioGroup.Option>
        <RadioGroup.Option value="express">Express</RadioGroup.Option>
      </RadioGroup>
      <output>{value}</output>
    </>
  );
}

function getHost(): HTMLElement {
  return document.querySelector('artui-radio-group') as HTMLElement;
}

function getFieldset(): HTMLFieldSetElement {
  return document.querySelector('fieldset') as HTMLFieldSetElement;
}

async function renderGroup(ui: ReactElement): Promise<void> {
  render(ui);
  await flush();
}

describe('RadioGroup (React)', () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    errorSpy.mockRestore();
    document.body.innerHTML = '';
  });

  describe('markup', () => {
    it('names the group after the legend', async () => {
      await renderGroup(<Delivery />);

      expect(screen.getByRole('group')).toHaveAccessibleName('Delivery');
    });

    it('names a radio after its option text', async () => {
      await renderGroup(<Delivery />);

      expect(screen.getByRole('radio', { name: 'Express' })).toHaveAttribute('value', 'express');
    });

    it('keeps the description out of the radio name', async () => {
      await renderGroup(<Delivery />);

      expect(screen.getByRole('radio', { name: 'Standard' })).toBeInTheDocument();
    });

    it('describes a radio with its description', async () => {
      await renderGroup(<Delivery />);

      expect(screen.getByRole('radio', { name: 'Standard' })).toHaveAccessibleDescription('3 to 5 working days');
    });

    it('gives every radio the name prop', async () => {
      await renderGroup(<Delivery />);

      expect(screen.getByRole('radio', { name: 'Express' })).toHaveAttribute('name', 'delivery');
    });

    it('gives the radios a shared generated name when none is passed', async () => {
      await renderGroup(
        <RadioGroup legend="Size">
          <RadioGroup.Option value="s">Small</RadioGroup.Option>
          <RadioGroup.Option value="l">Large</RadioGroup.Option>
        </RadioGroup>,
      );
      const [small, large] = screen.getAllByRole('radio') as HTMLInputElement[];

      expect(small?.name).toBe(large?.name);
    });

    it('describes the group with the hint', async () => {
      await renderGroup(
        <RadioGroup legend="Size" hint="Pick the size you wear.">
          <RadioGroup.Option value="s">Small</RadioGroup.Option>
          <RadioGroup.Option value="l">Large</RadioGroup.Option>
        </RadioGroup>,
      );

      expect(screen.getByRole('group')).toHaveAccessibleDescription('Pick the size you wear.');
    });

    it('names the group with aria-labelledby', async () => {
      await renderGroup(
        <>
          <h2 id="size-title">Size</h2>
          <RadioGroup aria-labelledby="size-title">
            <RadioGroup.Option value="s">Small</RadioGroup.Option>
            <RadioGroup.Option value="l">Large</RadioGroup.Option>
          </RadioGroup>
        </>,
      );

      expect(screen.getByRole('group')).toHaveAccessibleName('Size');
    });

    it('marks every radio required', async () => {
      await renderGroup(<Delivery />);

      expect(screen.getByRole('radio', { name: 'Express' })).toBeRequired();
    });

    it('renders correct markup that the element accepts', async () => {
      await renderGroup(<Delivery />);

      expect(getHost()).not.toHaveAttribute(ERROR);
    });

    it('passes variant and orientation to the host', async () => {
      await renderGroup(
        <RadioGroup legend="Size" variant="cards" orientation="horizontal">
          <RadioGroup.Option value="s">Small</RadioGroup.Option>
          <RadioGroup.Option value="l">Large</RadioGroup.Option>
        </RadioGroup>,
      );

      expect(getHost().outerHTML).toContain('variant="cards" orientation="horizontal"');
    });

    it('throws for an option outside a group', () => {
      expect(() => render(<RadioGroup.Option value="s">Small</RadioGroup.Option>)).toThrow('inside <RadioGroup>');
    });
  });

  describe('value', () => {
    it('checks the defaultValue option', async () => {
      await renderGroup(
        <RadioGroup legend="Size" defaultValue="l">
          <RadioGroup.Option value="s">Small</RadioGroup.Option>
          <RadioGroup.Option value="l">Large</RadioGroup.Option>
        </RadioGroup>,
      );

      expect(screen.getByRole('radio', { name: 'Large' })).toBeChecked();
    });

    it('reports the option the user picks', async () => {
      const onValueChange = vi.fn();
      await renderGroup(<Delivery onValueChange={onValueChange} />);

      await userEvent.click(screen.getByText('Express'));

      expect(onValueChange).toHaveBeenCalledWith('express');
    });

    it('moves a controlled group to the option the parent accepts', async () => {
      await renderGroup(<ControlledDelivery />);

      await userEvent.click(screen.getByText('Express'));

      expect(screen.getByRole('status')).toHaveTextContent('express');
    });

    it('keeps a controlled group on the value the parent keeps', async () => {
      await renderGroup(<ControlledDelivery isLocked />);

      await userEvent.click(screen.getByText('Express'));
      await flush();

      expect(screen.getByRole('radio', { name: 'Standard' })).toBeChecked();
    });

    it('mirrors a refused choice on the host as the kept value', async () => {
      await renderGroup(<ControlledDelivery isLocked />);

      await userEvent.click(screen.getByText('Express'));
      await flush();

      expect(getHost()).toHaveAttribute('value', 'standard');
    });

    it('submits the chosen value with the form', async () => {
      await renderGroup(<Delivery />);

      await userEvent.click(screen.getByText('Express'));

      expect(new FormData(document.querySelector('form') as HTMLFormElement).get('delivery')).toBe('express');
    });
  });

  describe('errors', () => {
    it('shows the error prop as the group description', async () => {
      await renderGroup(<Delivery error="Choose how we deliver." />);

      expect(screen.getByRole('group')).toHaveAccessibleDescription('Choose how we deliver.');
    });

    it('marks the radios invalid for the error prop', async () => {
      await renderGroup(<Delivery error="Choose how we deliver." />);

      expect(screen.getByRole('radio', { name: 'Express' })).toHaveAttribute('aria-invalid', 'true');
    });

    it('does not describe the group with the required message before a submit', async () => {
      await renderGroup(<Delivery />);

      expect(screen.getByRole('group')).not.toHaveAttribute('aria-describedby');
    });

    it('describes the group with the required message after a failed submit', async () => {
      await renderGroup(<Delivery />);

      await act(async () => {
        (document.querySelector('form') as HTMLFormElement).checkValidity();
      });
      await flush();

      expect(getFieldset()).toHaveAccessibleDescription('Choose an option.');
    });

    it('uses requiredMessage for a failed submit', async () => {
      await renderGroup(
        <form>
          <RadioGroup legend="Size" required requiredMessage="Choose a size.">
            <RadioGroup.Option value="s">Small</RadioGroup.Option>
            <RadioGroup.Option value="l">Large</RadioGroup.Option>
          </RadioGroup>
        </form>,
      );

      (document.querySelector('form') as HTMLFormElement).checkValidity();
      await flush();

      expect(getFieldset()).toHaveAccessibleDescription('Choose a size.');
    });
  });

  describe('server rendering', () => {
    it('renders the checked radio into the server HTML', () => {
      const html = renderToString(
        <RadioGroup legend="Size" defaultValue="l">
          <RadioGroup.Option value="s">Small</RadioGroup.Option>
          <RadioGroup.Option value="l">Large</RadioGroup.Option>
        </RadioGroup>,
      );

      expect(html).toContain('checked="" value="l"');
    });

    it('hydrates without a recoverable error', async () => {
      const onRecoverableError = vi.fn();

      await hydrate(<Delivery error="Choose how we deliver." />, { onRecoverableError });

      expect(onRecoverableError).not.toHaveBeenCalled();
    });

    it('reports a choice the user made before hydration', async () => {
      const onValueChange = vi.fn();
      const ui = <Delivery onValueChange={onValueChange} />;
      const container = await renderServerHtml(ui);
      (container.querySelector('input[value="express"]') as HTMLInputElement).click();

      await hydrate(ui, { container });

      expect(onValueChange).toHaveBeenCalledWith('express');
    });

    it('hydrates without a console error', async () => {
      await hydrate(<Delivery error="Choose how we deliver." />);

      expect(errorSpy).not.toHaveBeenCalled();
    });
  });
});

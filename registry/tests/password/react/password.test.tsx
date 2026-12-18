import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, useState } from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Password } from '../../../components/password/react/password';
import { flush, hydrate } from '../../helpers';

import type { ReactElement } from 'react';

function ControlledPassword(): ReactElement {
  const [value, setValue] = useState('');
  return (
    <Password
      label="Password"
      autoComplete="current-password"
      value={value}
      onChange={(event) => setValue(event.currentTarget.value)}
    />
  );
}

function getInput(): HTMLInputElement {
  return document.querySelector('artui-password > input') as HTMLInputElement;
}

function getToggle(): HTMLButtonElement {
  return document.querySelector('artui-password > button') as HTMLButtonElement;
}

async function renderPassword(ui: ReactElement): Promise<void> {
  render(ui);
  await flush();
}

describe('Password (React)', () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    errorSpy.mockRestore();
    document.body.innerHTML = '';
  });

  describe('markup', () => {
    it('names the input after the label prop', async () => {
      await renderPassword(<Password label="Password" autoComplete="current-password" />);

      expect(screen.getByLabelText('Password')).toBe(getInput());
    });

    it('names the input with aria-label', async () => {
      await renderPassword(<Password aria-label="New password" autoComplete="new-password" />);

      expect(getInput()).toHaveAccessibleName('New password');
    });

    it('names the input with aria-labelledby', async () => {
      await renderPassword(
        <>
          <span id="outer">Account password</span>
          <Password aria-labelledby="outer" autoComplete="current-password" />
        </>,
      );

      expect(getInput()).toHaveAccessibleName('Account password');
    });

    it('takes its name from an outer <label for> through aria-labelledby', async () => {
      await renderPassword(
        <>
          <label id="outer-label" htmlFor="pw">
            Account password
          </label>
          <Password id="pw" aria-labelledby="outer-label" autoComplete="current-password" />
        </>,
      );

      expect(document.querySelector('artui-password')).not.toHaveAttribute('data-artui-error');
    });

    it('marks the label it renders for styling', async () => {
      await renderPassword(<Password label="Password" autoComplete="current-password" />);

      expect(screen.getByText('Password')).toHaveClass('artui-password-label');
    });

    it('renders a password input', async () => {
      await renderPassword(<Password label="Password" autoComplete="current-password" />);

      expect(getInput()).toHaveAttribute('type', 'password');
    });

    it('passes autoComplete to the input', async () => {
      await renderPassword(<Password label="Password" autoComplete="new-password" />);

      expect(getInput()).toHaveAttribute('autocomplete', 'new-password');
    });

    it('passes other input attributes to the input', async () => {
      await renderPassword(<Password label="Password" autoComplete="new-password" name="pw" minLength={8} required />);

      expect(getInput()).toHaveAttribute('minlength', '8');
    });

    it('uses the id it is given for the input', async () => {
      await renderPassword(<Password id="pw" label="Password" autoComplete="current-password" />);

      expect(getInput()).toHaveAttribute('id', 'pw');
    });

    it('forwards its ref to the input', async () => {
      const ref = createRef<HTMLInputElement>();

      await renderPassword(<Password ref={ref} label="Password" autoComplete="current-password" />);

      expect(ref.current).toBe(getInput());
    });

    it('renders the button after the input, so the element adds none', async () => {
      await renderPassword(<Password label="Password" autoComplete="current-password" />);

      expect(document.querySelectorAll('artui-password > button')).toHaveLength(1);
    });

    it('names the button "Show password"', async () => {
      await renderPassword(<Password label="Password" autoComplete="current-password" />);

      expect(getToggle()).toHaveAccessibleName('Show password');
    });

    it('names the button after toggleLabel', async () => {
      await renderPassword(<Password label="Wachtwoord" autoComplete="current-password" toggleLabel="Wachtwoord tonen" />);

      expect(getToggle()).toHaveAccessibleName('Wachtwoord tonen');
    });

    it('passes shownMessage to the element', async () => {
      await renderPassword(<Password label="Wachtwoord" autoComplete="current-password" shownMessage="Wachtwoord zichtbaar" />);

      expect(document.querySelector('artui-password')).toHaveAttribute('shown-message', 'Wachtwoord zichtbaar');
    });

    it('passes hiddenMessage to the element', async () => {
      await renderPassword(<Password label="Wachtwoord" autoComplete="current-password" hiddenMessage="Wachtwoord verborgen" />);

      expect(document.querySelector('artui-password')).toHaveAttribute('hidden-message', 'Wachtwoord verborgen');
    });

    it('disables the button with the input', async () => {
      await renderPassword(<Password label="Password" autoComplete="current-password" disabled />);

      expect(getToggle()).toBeDisabled();
    });

    it('reports nothing for a complete field', async () => {
      await renderPassword(<Password label="Password" autoComplete="current-password" />);

      expect(document.querySelector('artui-password')).not.toHaveAttribute('data-artui-error');
    });
  });

  describe('showing and hiding', () => {
    it('shows the password when the button is pressed', async () => {
      await renderPassword(<Password label="Password" autoComplete="current-password" />);

      await userEvent.click(getToggle());

      expect(getInput()).toHaveAttribute('type', 'text');
    });

    it('keeps a controlled password shown while the user types', async () => {
      await renderPassword(<ControlledPassword />);
      await userEvent.click(getToggle());

      await userEvent.type(getInput(), 'abc');

      expect(getInput()).toHaveAttribute('type', 'text');
    });

    it('keeps the button pressed while the user types', async () => {
      await renderPassword(<ControlledPassword />);
      await userEvent.click(getToggle());

      await userEvent.type(getInput(), 'abc');

      expect(getToggle()).toHaveAttribute('aria-pressed', 'true');
    });

    it('keeps what the user typed', async () => {
      await renderPassword(<ControlledPassword />);
      await userEvent.click(getToggle());

      await userEvent.type(getInput(), 'abc');

      expect(getInput()).toHaveValue('abc');
    });

    it('hides the password on submit and keeps it hidden through the next render', async () => {
      await renderPassword(
        <form onSubmit={(event) => event.preventDefault()}>
          <ControlledPassword />
        </form>,
      );
      await userEvent.click(getToggle());
      (document.querySelector('form') as HTMLFormElement).requestSubmit();
      await flush();

      await userEvent.type(getInput(), 'x');

      expect(getInput()).toHaveAttribute('type', 'password');
    });
  });

  describe('server HTML', () => {
    it('renders the label, the input and the button', () => {
      const html = renderToString(<Password id="pw" label="Password" autoComplete="current-password" />);

      expect(html).toContain(
        '<artui-password><label for="pw" class="artui-password-label">Password</label><input id="pw" type="password" autoComplete="current-password"/><button type="button" aria-pressed="false" aria-label="Show password">',
      );
    });

    it('hydrates without a recoverable error', async () => {
      const onRecoverableError = vi.fn();

      await hydrate(<Password label="Password" autoComplete="current-password" />, { onRecoverableError });

      expect(onRecoverableError).not.toHaveBeenCalled();
    });

    it('hydrates without a console error', async () => {
      await hydrate(<Password label="Password" autoComplete="current-password" />);

      expect(errorSpy).not.toHaveBeenCalled();
    });

    it('lets the button work on the server HTML once the element is defined', async () => {
      const { container } = await hydrate(<Password label="Password" autoComplete="current-password" />);

      (container.querySelector('artui-password > button') as HTMLButtonElement).click();
      await flush();

      expect(container.querySelector('input')).toHaveAttribute('type', 'text');
    });
  });
});

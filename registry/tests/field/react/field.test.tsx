import { render, screen } from '@testing-library/react';
import { useState } from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Field } from '../../../components/field/react/field';
import { Password } from '../../../components/password/react/password';
import { flush, hydrate } from '../../helpers';

import type { ReactElement } from 'react';

function getInput(): HTMLInputElement {
  return document.querySelector('artui-field input') as HTMLInputElement;
}

function getHost(): HTMLElement {
  return document.querySelector('artui-field') as HTMLElement;
}

async function renderField(ui: ReactElement): Promise<void> {
  render(ui);
  await flush();
}

function ServerErrorForm(): ReactElement {
  const [error, setError] = useState<string>();
  return (
    <form>
      <Field label="Email" error={error}>
        <input type="email" name="email" autoComplete="email" />
      </Field>
      <button type="button" onClick={() => setError('This address is already registered.')}>
        Send
      </button>
    </form>
  );
}

describe('Field (React)', () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    errorSpy.mockRestore();
    document.body.innerHTML = '';
  });

  describe('markup', () => {
    it('renders the label inside the host, first', async () => {
      await renderField(
        <Field label="Email">
          <input type="email" autoComplete="email" />
        </Field>,
      );

      expect(getHost().firstElementChild).toHaveTextContent('Email');
    });

    it('renders the error message between the hint and the control', () => {
      const html = renderToString(
        <Field label="Email" hint="Hint" error="Taken.">
          <input type="email" autoComplete="email" />
        </Field>,
      );

      expect(html).toMatch(/<\/label><p[^>]*data-artui-hint[^>]*>Hint<\/p><p[^>]*data-artui-error-message[^>]*>Taken.<\/p><input /);
    });

    it('names a control it did not render after the label', async () => {
      await renderField(
        <Field label="Email">
          <input type="email" autoComplete="email" />
        </Field>,
      );

      expect(screen.getByLabelText('Email')).toBe(getInput());
    });

    it('describes the control with the hint', async () => {
      await renderField(
        <Field label="Email" hint="We only use it for the receipt.">
          <input type="email" autoComplete="email" />
        </Field>,
      );

      expect(getInput()).toHaveAccessibleDescription('We only use it for the receipt.');
    });

    it('renders an empty error message from the start', async () => {
      await renderField(
        <Field label="Email">
          <input type="email" autoComplete="email" />
        </Field>,
      );

      expect(document.querySelector('[data-artui-error-message]')).toBeEmptyDOMElement();
    });

    it('describes the control with the error prop', async () => {
      await renderField(
        <Field label="Email" error="Taken.">
          <input type="email" autoComplete="email" />
        </Field>,
      );

      expect(getInput()).toHaveAccessibleDescription('Taken.');
    });

    it('passes id, aria-describedby and aria-invalid to a function child', () => {
      const html = renderToString(
        <Field label="Email" id="email" hint="Hint" error="Taken.">
          {(control) => <input type="email" autoComplete="email" {...control} />}
        </Field>,
      );

      expect(html).toMatch(/<input type="email" autoComplete="email" id="email" aria-labelledby="[^"]+" aria-describedby="[^" ]+ [^" ]+" aria-invalid="true"\/>/i);
    });

    it('names a Password through the label id it passes to a function child', async () => {
      await renderField(
        <Field label="Password">
          {(control) => <Password {...control} autoComplete="current-password" />}
        </Field>,
      );

      expect(getInput()).toHaveAccessibleName('Password');
    });

    it('reports nothing for a Password in a field', async () => {
      await renderField(
        <Field label="Password">
          {(control) => <Password {...control} autoComplete="current-password" />}
        </Field>,
      );

      expect(document.querySelectorAll('[data-artui-error]')).toHaveLength(0);
    });

    it('writes the validation messages as host attributes', async () => {
      await renderField(
        <Field label="Email" validate messages={{ valueMissing: 'Enter your email address.' }}>
          <input type="email" autoComplete="email" required />
        </Field>,
      );

      expect(getHost()).toHaveAttribute('value-missing-message', 'Enter your email address.');
    });

    it('sets the wording of the marks as custom properties on the host', async () => {
      await renderField(
        <Field label="Phone" marker="optional" optionalText="(optioneel)">
          <input type="tel" autoComplete="tel" />
        </Field>,
      );

      expect(getHost().style.getPropertyValue('--artui-field-optional-text')).toBe('"(optioneel)"');
    });
  });

  describe('errors', () => {
    it('marks the control invalid when the app sets an error after a submit', async () => {
      await renderField(<ServerErrorForm />);

      screen.getByRole('button', { name: 'Send' }).click();
      await flush();

      expect(getInput()).toHaveAttribute('aria-invalid', 'true');
    });
  });

  describe('hydration', () => {
    it('hydrates a plain child without warnings', async () => {
      await hydrate(
        <Field label="Email" hint="Hint" error="Taken.">
          <input type="email" autoComplete="email" />
        </Field>,
      );

      expect(errorSpy).not.toHaveBeenCalled();
    });

    it('wires a plain child once hydrated', async () => {
      await hydrate(
        <Field label="Email" hint="Hint">
          <input type="email" autoComplete="email" />
        </Field>,
      );
      await flush();

      expect(getInput()).toHaveAccessibleName('Email');
    });

    it('hydrates a function child without warnings', async () => {
      await hydrate(
        <Field label="Email" hint="Hint" error="Taken.">
          {(control) => <input type="email" autoComplete="email" {...control} />}
        </Field>,
      );

      expect(errorSpy).not.toHaveBeenCalled();
    });
  });
});

import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, useState } from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Combobox } from '../../../components/combobox/react/combobox';
import { flush, hydrate } from '../../helpers';
import { installPlatformShims } from '../../platform-shims';

import type { ReactElement } from 'react';

function Cities(props: { onValueChange?: (value: string) => void; value?: string; defaultValue?: string }): ReactElement {
  return (
    <Combobox label="City" name="city" filter {...props}>
      <Combobox.Option value="bru">Brussels</Combobox.Option>
      <Combobox.Option value="ant">Antwerp</Combobox.Option>
      <Combobox.Option value="lie">Liège</Combobox.Option>
      <Combobox.Option value="leu">Leuven</Combobox.Option>
      <Combobox.Option value="gen">Ghent</Combobox.Option>
      <Combobox.Option value="bra">Bruges</Combobox.Option>
    </Combobox>
  );
}

const PEOPLE = [
  { id: 'u1', name: 'Jane Doe', email: 'jane@example.com' },
  { id: 'u2', name: 'James Roe', email: 'james@example.com' },
];

// The async path: the app hears the text, loads, and renders the results.
function PersonPicker({ onValueChange }: { onValueChange?: (value: string) => void }): ReactElement {
  const [results, setResults] = useState<typeof PEOPLE>([]);
  const [isLoading, setIsLoading] = useState(false);
  return (
    <Combobox
      label="Person"
      loading={isLoading}
      onValueChange={onValueChange}
      onQueryChange={(query) => {
        setIsLoading(true);
        queueMicrotask(() => {
          setResults(query === '' ? [] : PEOPLE.filter((person) => person.name.toLowerCase().includes(query.toLowerCase())));
          setIsLoading(false);
        });
      }}
    >
      {results.map((person) => (
        <Combobox.Option key={person.id} value={person.id} label={person.name}>
          <img src="" alt="" />
          <span>{person.name}</span> <small>{person.email}</small>
        </Combobox.Option>
      ))}
    </Combobox>
  );
}

function getInput(): HTMLInputElement {
  return document.querySelector('artui-combobox > input') as HTMLInputElement;
}

function getListbox(): HTMLElement {
  return document.querySelector('artui-combobox > [role="listbox"]') as HTMLElement;
}

async function renderCombobox(ui: ReactElement): Promise<void> {
  render(ui);
  await flush();
}

describe('Combobox (React)', () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;
  let warnSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    installPlatformShims();
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    errorSpy.mockRestore();
    warnSpy.mockRestore();
    document.body.innerHTML = '';
  });

  describe('markup', () => {
    it('names the input after the label prop', async () => {
      await renderCombobox(<Cities />);

      expect(screen.getByRole('combobox')).toHaveAccessibleName('City');
    });

    it('renders the label inside the host', async () => {
      await renderCombobox(<Cities />);

      expect(document.querySelector('artui-combobox > label')).toHaveClass('artui-combobox-label');
    });

    it('names the listbox after the label too', async () => {
      await renderCombobox(<Cities />);

      expect(getListbox()).toHaveAttribute('aria-labelledby', document.querySelector('artui-combobox > label')?.id);
    });

    it('names the input and the listbox with aria-label', async () => {
      await renderCombobox(
        <Combobox aria-label="City" filter>
          <Combobox.Option value="bru">Brussels</Combobox.Option>
        </Combobox>,
      );

      expect(getListbox()).toHaveAttribute('aria-label', 'City');
    });

    it('names the input with aria-labelledby', async () => {
      await renderCombobox(
        <>
          <span id="city-label">City</span>
          <Combobox aria-labelledby="city-label">
            <Combobox.Option value="bru">Brussels</Combobox.Option>
          </Combobox>
        </>,
      );

      expect(getInput()).toHaveAccessibleName('City');
    });

    it('points the input at the listbox', async () => {
      await renderCombobox(<Cities />);

      expect(getInput()).toHaveAttribute('aria-controls', getListbox().id);
    });

    it('renders the listbox as a manual popover', async () => {
      await renderCombobox(<Cities />);

      expect(getListbox()).toHaveAttribute('popover', 'manual');
    });

    it('turns the browser autofill list off by default', async () => {
      await renderCombobox(<Cities />);

      expect(getInput()).toHaveAttribute('autocomplete', 'off');
    });

    it('takes autoComplete', async () => {
      await renderCombobox(
        <Combobox label="City" autoComplete="address-level2">
          <Combobox.Option value="bru">Brussels</Combobox.Option>
        </Combobox>,
      );

      expect(getInput()).toHaveAttribute('autocomplete', 'address-level2');
    });

    it('passes other input attributes to the input', async () => {
      await renderCombobox(
        <Combobox label="City" placeholder="Start typing" required>
          <Combobox.Option value="bru">Brussels</Combobox.Option>
        </Combobox>,
      );

      expect(getInput()).toHaveAttribute('placeholder', 'Start typing');
    });

    it('forwards its ref to the input', async () => {
      const ref = createRef<HTMLInputElement>();

      await renderCombobox(
        <Combobox ref={ref} label="City">
          <Combobox.Option value="bru">Brussels</Combobox.Option>
        </Combobox>,
      );

      expect(ref.current).toBe(getInput());
    });

    it('renders a rich option named by its text', async () => {
      await renderCombobox(
        <Combobox label="Person">
          <Combobox.Option value="u1" label="Jane Doe">
            <img src="" alt="" />
            <span>Jane Doe</span> <small>jane@example.com</small>
          </Combobox.Option>
        </Combobox>,
      );

      expect(document.querySelector('[role="option"]')).toHaveAttribute('data-label', 'Jane Doe');
    });

    it('names a group after its label', async () => {
      await renderCombobox(
        <Combobox label="City">
          <Combobox.Group label="Flanders">
            <Combobox.Option value="ant">Antwerp</Combobox.Option>
          </Combobox.Group>
        </Combobox>,
      );

      expect(document.querySelector('[role="group"]')).toHaveAttribute('aria-label', 'Flanders');
    });

    it('renders a clear button out of the tab order', async () => {
      await renderCombobox(
        <Combobox label="City" clearable>
          <Combobox.Option value="bru">Brussels</Combobox.Option>
        </Combobox>,
      );

      expect(screen.getByRole('button', { name: 'Clear', hidden: true })).toHaveAttribute('tabindex', '-1');
    });

    it('names the clear button after clearLabel', async () => {
      await renderCombobox(
        <Combobox label="Stad" clearable clearLabel="Wissen">
          <Combobox.Option value="bru">Brussel</Combobox.Option>
        </Combobox>,
      );

      expect(document.querySelector('artui-combobox > button')).toHaveAccessibleName('Wissen');
    });

    it('passes the messages to the element', async () => {
      await renderCombobox(
        <Combobox label="Stad" resultsMessage="{count} steden" noResultsMessage="Geen steden">
          <Combobox.Option value="bru">Brussel</Combobox.Option>
        </Combobox>,
      );

      expect(document.querySelector('artui-combobox')).toHaveAttribute('results-message', '{count} steden');
    });

    it('reports nothing for a complete field', async () => {
      await renderCombobox(<Cities />);

      expect(document.querySelector('artui-combobox')).not.toHaveAttribute('data-artui-error');
    });
  });

  describe('value', () => {
    it('shows the label of the option defaultValue names', async () => {
      await renderCombobox(<Cities defaultValue="ant" />);

      expect(getInput()).toHaveValue('Antwerp');
    });

    it('calls onValueChange with the accepted option value', async () => {
      const onValueChange = vi.fn();
      await renderCombobox(<Cities onValueChange={onValueChange} />);
      const user = userEvent.setup();

      await user.click(getInput());
      await user.keyboard('{ArrowDown}{ArrowDown}{Enter}');

      expect(onValueChange).toHaveBeenCalledWith('ant');
    });

    it('writes the option text into the input', async () => {
      await renderCombobox(<Cities />);
      const user = userEvent.setup();

      await user.type(getInput(), 'leu');
      await user.keyboard('{ArrowDown}{Enter}');

      expect(getInput()).toHaveValue('Leuven');
    });

    it('sets the field when a controlled value changes', async () => {
      const { rerender } = render(<Cities value="ant" />);
      await flush();

      rerender(<Cities value="leu" />);
      await flush();

      expect(getInput()).toHaveValue('Leuven');
    });

    it('submits the option value with the form', async () => {
      render(
        <form id="form">
          <Cities defaultValue="ant" />
        </form>,
      );
      await flush();
      const form = document.getElementById('form') as HTMLFormElement;
      const formData = new FormData(form);

      form.dispatchEvent(Object.assign(new Event('formdata', { bubbles: true }), { formData }));

      expect(formData.get('city')).toBe('ant');
    });
  });

  describe('options loaded as the user types', () => {
    it('calls onQueryChange with the text', async () => {
      const onQueryChange = vi.fn();
      await renderCombobox(
        <Combobox label="Person" onQueryChange={onQueryChange}>
          {null}
        </Combobox>,
      );
      const user = userEvent.setup();

      await user.type(getInput(), 'ja');

      expect(onQueryChange).toHaveBeenLastCalledWith('ja');
    });

    it('shows the loaded options', async () => {
      await renderCombobox(<PersonPicker />);
      const user = userEvent.setup();

      await user.type(getInput(), 'ja');
      await act(flush);

      expect(screen.getAllByRole('option', { hidden: true })).toHaveLength(2);
    });

    it('opens on the loaded options', async () => {
      await renderCombobox(<PersonPicker />);
      const user = userEvent.setup();

      await user.type(getInput(), 'jan');
      await act(flush);

      expect(getInput()).toHaveAttribute('aria-expanded', 'true');
    });

    it('accepts a loaded option by its value', async () => {
      const onValueChange = vi.fn();
      await renderCombobox(<PersonPicker onValueChange={onValueChange} />);
      const user = userEvent.setup();

      await user.type(getInput(), 'jane');
      await act(flush);
      await user.keyboard('{ArrowDown}{Enter}');

      expect(onValueChange).toHaveBeenCalledWith('u1');
    });

    it('writes the option label, not its second line, to the input', async () => {
      await renderCombobox(<PersonPicker />);
      const user = userEvent.setup();

      await user.type(getInput(), 'jane');
      await act(flush);
      await user.keyboard('{ArrowDown}{Enter}');

      expect(getInput()).toHaveValue('Jane Doe');
    });

    it('marks the list busy while loading', async () => {
      await renderCombobox(
        <Combobox label="Person" loading>
          {null}
        </Combobox>,
      );

      expect(getListbox()).toHaveAttribute('aria-busy', 'true');
    });
  });

  describe('server HTML and hydration', () => {
    it('renders the label, the input and the listbox on the server', () => {
      const html = renderToString(<Cities defaultValue="ant" />);

      expect(html).toContain('role="combobox" aria-autocomplete="list" aria-expanded="false"');
    });

    it('renders the text of the chosen option on the server', () => {
      const html = renderToString(<Cities defaultValue="ant" />);

      expect(html).toContain('value="Antwerp"');
    });

    it('hydrates without a recoverable error', async () => {
      const onRecoverableError = vi.fn();

      await hydrate(<Cities defaultValue="ant" />, { onRecoverableError });

      expect(onRecoverableError).not.toHaveBeenCalled();
    });

    it('hydrates without a console error', async () => {
      await hydrate(<Cities defaultValue="ant" />);

      expect(errorSpy).not.toHaveBeenCalled();
    });

    it('works on the server HTML once hydrated', async () => {
      await hydrate(<Cities />);
      const user = userEvent.setup();

      await user.type(getInput(), 'bru');
      await user.keyboard('{ArrowDown}{Enter}');

      expect(getInput()).toHaveValue('Brussels');
    });
  });
});

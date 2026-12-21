import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, StrictMode, useState } from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Switch } from '../../../components/switch/react/switch';
import { flush, hydrate, renderServerHtml } from '../../helpers';

import type { ReactElement } from 'react';

function ControlledSwitch({ onSave }: { onSave?: (checked: boolean) => void }): ReactElement {
  const [checked, setChecked] = useState(false);
  return (
    <Switch
      label="Notifications"
      checked={checked}
      onCheckedChange={(next) => {
        setChecked(next);
        onSave?.(next);
      }}
    />
  );
}

function getInput(): HTMLInputElement {
  return document.querySelector('artui-switch > input') as HTMLInputElement;
}

function getHost(): HTMLElement {
  return document.querySelector('artui-switch') as HTMLElement;
}

async function renderSwitch(ui: ReactElement): Promise<void> {
  render(ui);
  await flush();
}

describe('Switch (React)', () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    errorSpy.mockRestore();
    document.body.innerHTML = '';
  });

  describe('markup', () => {
    it('renders a checkbox with the switch role', async () => {
      await renderSwitch(<Switch label="Notifications" />);

      expect(screen.getByRole('switch')).toBe(getInput());
    });

    it('renders a checkbox input', async () => {
      await renderSwitch(<Switch label="Notifications" />);

      expect(getInput()).toHaveAttribute('type', 'checkbox');
    });

    it('names the switch after the label prop', async () => {
      await renderSwitch(<Switch label="Notifications" />);

      expect(screen.getByRole('switch')).toHaveAccessibleName('Notifications');
    });

    it('renders the label inside the host, before the input', async () => {
      await renderSwitch(<Switch label="Notifications" />);

      expect(getHost().firstElementChild).toHaveClass('artui-switch-label');
    });

    it('names the switch with aria-label', async () => {
      await renderSwitch(<Switch aria-label="Dark mode" />);

      expect(screen.getByRole('switch')).toHaveAccessibleName('Dark mode');
    });

    it('names the switch with aria-labelledby', async () => {
      await renderSwitch(
        <>
          <span id="outer">Email me</span>
          <Switch aria-labelledby="outer" />
        </>,
      );

      expect(screen.getByRole('switch')).toHaveAccessibleName('Email me');
    });

    it('passes input attributes through to the input', async () => {
      await renderSwitch(<Switch label="Notifications" name="alerts" value="yes" required />);

      expect(getInput()).toHaveAttribute('name', 'alerts');
    });

    it('passes className to the input', async () => {
      await renderSwitch(<Switch label="Notifications" className="field" />);

      expect(getInput()).toHaveClass('field');
    });

    it('forwards the ref to the input', async () => {
      const ref = createRef<HTMLInputElement>();

      await renderSwitch(<Switch ref={ref} label="Notifications" />);

      expect(ref.current).toBe(getInput());
    });

    it('disables the input', async () => {
      await renderSwitch(<Switch label="Notifications" disabled />);

      expect(getInput()).toHaveAttribute('disabled');
    });

    it('reports nothing in development', async () => {
      await renderSwitch(<Switch label="Notifications" />);

      expect(getHost()).not.toHaveAttribute('data-artui-error');
    });
  });

  describe('state', () => {
    it('starts off without a value', async () => {
      await renderSwitch(<Switch label="Notifications" />);

      expect(screen.getByRole('switch')).not.toBeChecked();
    });

    it('starts on with defaultChecked', async () => {
      await renderSwitch(<Switch label="Notifications" defaultChecked />);

      expect(screen.getByRole('switch')).toBeChecked();
    });

    it('switches on a click when uncontrolled', async () => {
      await renderSwitch(<Switch label="Notifications" />);

      await userEvent.click(screen.getByRole('switch'));

      expect(screen.getByRole('switch')).toBeChecked();
    });

    it('follows checked', async () => {
      await renderSwitch(<Switch label="Notifications" checked onCheckedChange={() => {}} />);

      expect(screen.getByRole('switch')).toBeChecked();
    });

    it('calls onCheckedChange with the new state', async () => {
      const onCheckedChange = vi.fn();
      await renderSwitch(<Switch label="Notifications" checked={false} onCheckedChange={onCheckedChange} />);

      await userEvent.click(screen.getByRole('switch'));

      expect(onCheckedChange).toHaveBeenCalledWith(true);
    });

    it('stays off when the app keeps checked false', async () => {
      await renderSwitch(<Switch label="Notifications" checked={false} onCheckedChange={() => {}} />);

      await userEvent.click(screen.getByRole('switch'));

      expect(screen.getByRole('switch')).not.toBeChecked();
    });

    it('switches with Space', async () => {
      await renderSwitch(<ControlledSwitch />);
      screen.getByRole('switch').focus();

      await userEvent.keyboard(' ');

      expect(screen.getByRole('switch')).toBeChecked();
    });

    it('still calls onChange', async () => {
      const onChange = vi.fn();
      await renderSwitch(<Switch label="Notifications" onChange={(event) => onChange(event.currentTarget.checked)} />);

      await userEvent.click(screen.getByRole('switch'));

      expect(onChange).toHaveBeenCalledWith(true);
    });
  });

  describe('pending', () => {
    it('marks the input aria-busy', async () => {
      await renderSwitch(<Switch label="Notifications" pending />);

      expect(getInput()).toHaveAttribute('aria-busy', 'true');
    });

    it('leaves aria-busy out when not pending', async () => {
      await renderSwitch(<Switch label="Notifications" />);

      expect(getInput()).not.toHaveAttribute('aria-busy');
    });

    it('does not call onCheckedChange for a click while pending', async () => {
      const onCheckedChange = vi.fn();
      await renderSwitch(<Switch label="Notifications" checked={false} onCheckedChange={onCheckedChange} pending />);

      await userEvent.click(screen.getByRole('switch'));

      expect(onCheckedChange).not.toHaveBeenCalled();
    });

    it('keeps the switch focusable while pending', async () => {
      await renderSwitch(<Switch label="Notifications" pending />);

      screen.getByRole('switch').focus();

      expect(screen.getByRole('switch')).toHaveFocus();
    });
  });

  describe('state text', () => {
    it('leaves the state text off by default', async () => {
      await renderSwitch(<Switch label="Notifications" />);

      expect(getHost()).not.toHaveAttribute('state-text');
    });

    it('turns the state text on', async () => {
      await renderSwitch(<Switch label="Notifications" stateText />);

      expect(getHost()).toHaveAttribute('state-text', '');
    });

    it('writes the on text it is given', async () => {
      await renderSwitch(<Switch label="Meldingen" stateText={{ on: 'Aan', off: 'Uit' }} />);

      expect(getHost()).toHaveAttribute('text-on', 'Aan');
    });

    it('writes the off text it is given', async () => {
      await renderSwitch(<Switch label="Meldingen" stateText={{ on: 'Aan', off: 'Uit' }} />);

      expect(getHost()).toHaveAttribute('text-off', 'Uit');
    });
  });

  describe('server rendering', () => {
    it('renders the label and the input into the server HTML', () => {
      const html = renderToString(<Switch id="sw" label="Notifications" name="alerts" defaultChecked />);

      expect(html).toBe(
        '<artui-switch><label for="sw" class="artui-switch-label">Notifications</label><input id="sw" type="checkbox" role="switch" name="alerts" checked=""/></artui-switch>',
      );
    });

    it('renders the pending state and the state text into the server HTML', () => {
      const html = renderToString(<Switch id="sw" aria-label="Wifi" pending stateText={{ on: 'Aan', off: 'Uit' }} />);

      expect(html).toBe(
        '<artui-switch state-text="" text-on="Aan" text-off="Uit"><input id="sw" type="checkbox" role="switch" aria-label="Wifi" aria-busy="true"/></artui-switch>',
      );
    });

    it('hydrates without a recoverable error', async () => {
      const onRecoverableError = vi.fn();

      await hydrate(<ControlledSwitch />, { onRecoverableError });

      expect(onRecoverableError).not.toHaveBeenCalled();
    });

    it('hydrates without a console error', async () => {
      await hydrate(<ControlledSwitch />);

      expect(errorSpy).not.toHaveBeenCalled();
    });

    // The person may press the switch before the app hydrates; React keeps
    // the DOM state but not its own.
    it('passes a press made before hydration on to onCheckedChange', async () => {
      const onSave = vi.fn();
      const ui = <ControlledSwitch onSave={onSave} />;
      const container = await renderServerHtml(ui);
      (container.querySelector('input') as HTMLInputElement).click();

      await hydrate(ui, { container });

      expect(onSave).toHaveBeenCalledWith(true);
    });

    // StrictMode runs effects twice; the app must still save once.
    it('passes a press made before hydration on once in StrictMode', async () => {
      const onSave = vi.fn();
      const ui = (
        <StrictMode>
          <ControlledSwitch onSave={onSave} />
        </StrictMode>
      );
      const container = await renderServerHtml(ui);
      (container.querySelector('input') as HTMLInputElement).click();

      await hydrate(ui, { container });

      expect(onSave.mock.calls).toEqual([[true]]);
    });

    it('switches after hydration', async () => {
      const onSave = vi.fn();
      const { container } = await hydrate(<ControlledSwitch onSave={onSave} />);

      await userEvent.click(container.querySelector('input') as HTMLInputElement);

      expect(onSave).toHaveBeenCalledWith(true);
    });
  });
});

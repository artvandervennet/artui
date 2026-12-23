import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Button } from '../../../components/button/react/button';
import { Tooltip } from '../../../components/tooltip/react/tooltip';
import { flush, hydrate } from '../../helpers';

import type { ReactElement } from 'react';

const TRASH = <svg data-testid="trash" />;

function getHost(): HTMLElement {
  return document.querySelector('artui-button') as HTMLElement;
}

/** The server HTML of `ui`, in a container that is not on the page, so no element upgrades it. */
function renderServer(ui: ReactElement): HTMLElement {
  const container = document.createElement('div');
  container.innerHTML = renderToString(ui);
  return container;
}

describe('Button', () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    errorSpy.mockRestore();
    document.body.innerHTML = '';
  });

  describe('the button', () => {
    it('renders a button named by its text', async () => {
      render(<Button>Save</Button>);
      await flush();

      expect(screen.getByRole('button', { name: 'Save' })).toBeInTheDocument();
    });

    it('renders type="button" by default', async () => {
      render(<Button>Save</Button>);
      await flush();

      expect(screen.getByRole('button')).toHaveAttribute('type', 'button');
    });

    it('renders the type it is given', async () => {
      render(<Button type="submit">Save</Button>);
      await flush();

      expect(screen.getByRole('button')).toHaveAttribute('type', 'submit');
    });

    it('names an icon button with aria-label', async () => {
      render(<Button aria-label="Delete list" icon={TRASH} />);
      await flush();

      expect(screen.getByRole('button', { name: 'Delete list' })).toBeInTheDocument();
    });

    it('hides the icon from screen readers', async () => {
      render(<Button icon={TRASH}>Delete</Button>);
      await flush();

      expect(screen.getByTestId('trash').parentElement).toHaveAttribute('aria-hidden', 'true');
    });

    it('puts className on the button', async () => {
      render(<Button className="primary">Save</Button>);
      await flush();

      expect(screen.getByRole('button')).toHaveClass('artui-button', 'primary');
    });

    it('passes the ref to the button', async () => {
      const ref = createRef<HTMLButtonElement>();
      render(<Button ref={ref}>Save</Button>);
      await flush();

      expect(ref.current).toBe(screen.getByRole('button'));
    });

    it('runs onClick on a press', async () => {
      const onClick = vi.fn();
      render(<Button onClick={onClick}>Save</Button>);

      await userEvent.click(screen.getByRole('button'));

      expect(onClick).toHaveBeenCalledOnce();
    });

    it('reports nothing on correct use', async () => {
      render(<Button aria-label="Delete list" icon={TRASH} />);
      await flush();

      expect(getHost()).not.toHaveAttribute('data-artui-error');
    });
  });

  describe('pending', () => {
    it('marks the button aria-disabled', async () => {
      render(<Button pending>Save</Button>);
      await flush();

      expect(screen.getByRole('button')).toHaveAttribute('aria-disabled', 'true');
    });

    it('keeps the button enabled, so it keeps focus', async () => {
      render(<Button pending>Save</Button>);
      await flush();

      expect(screen.getByRole('button')).toBeEnabled();
    });

    it('keeps the name while the spinner shows', async () => {
      render(<Button pending>Save</Button>);
      await flush();

      expect(screen.getByRole('button', { name: 'Save' })).toBeInTheDocument();
    });

    it('does not run onClick', async () => {
      const onClick = vi.fn();
      render(
        <Button pending onClick={onClick}>
          Save
        </Button>,
      );
      await flush();

      await userEvent.click(screen.getByRole('button'));

      expect(onClick).not.toHaveBeenCalled();
    });

    it('drops aria-disabled when pending ends', async () => {
      const { rerender } = render(<Button pending>Save</Button>);
      await flush();

      rerender(<Button>Save</Button>);
      await flush();

      expect(screen.getByRole('button')).not.toHaveAttribute('aria-disabled');
    });

    it('announces pendingLabel when pending begins', async () => {
      const { rerender } = render(<Button pendingLabel="Saving draft">Save</Button>);
      await flush();

      rerender(
        <Button pending pendingLabel="Saving draft">
          Save
        </Button>,
      );
      await flush();
      await flush();

      expect(getHost().shadowRoot?.querySelector('[role="status"]')).toHaveTextContent('Saving draft');
    });
  });

  describe('disabled', () => {
    it('disables the button natively', async () => {
      render(<Button disabled>Save</Button>);
      await flush();

      expect(screen.getByRole('button')).toBeDisabled();
    });

    it('keeps a focusable disabled button enabled for focus', async () => {
      render(
        <Button disabled focusableWhenDisabled>
          Save
        </Button>,
      );
      await flush();

      expect(screen.getByRole('button')).toBeEnabled();
    });

    it('marks a focusable disabled button aria-disabled', async () => {
      render(
        <Button disabled focusableWhenDisabled>
          Save
        </Button>,
      );
      await flush();

      expect(screen.getByRole('button')).toHaveAttribute('aria-disabled', 'true');
    });

    it('does not run onClick on a focusable disabled button', async () => {
      const onClick = vi.fn();
      render(
        <Button disabled focusableWhenDisabled onClick={onClick}>
          Save
        </Button>,
      );
      await flush();

      await userEvent.click(screen.getByRole('button'));

      expect(onClick).not.toHaveBeenCalled();
    });

    it('ignores focusableWhenDisabled without disabled', async () => {
      render(<Button focusableWhenDisabled>Save</Button>);
      await flush();

      expect(screen.getByRole('button')).not.toHaveAttribute('aria-disabled');
    });
  });

  describe('in a Tooltip', () => {
    it('takes its name from a label tooltip it points at', async () => {
      render(
        <Tooltip kind="label" text="Delete list" id="delete-tip">
          <Button aria-labelledby="delete-tip" icon={TRASH} />
        </Tooltip>,
      );
      await flush();

      expect(screen.getByRole('button')).toHaveAccessibleName('Delete list');
    });

    it('logs no error as the trigger of a label tooltip', async () => {
      render(
        <Tooltip kind="label" text="Delete list" id="delete-tip">
          <Button aria-labelledby="delete-tip" icon={TRASH} />
        </Tooltip>,
      );
      await flush();

      expect(errorSpy).not.toHaveBeenCalled();
    });

    it('takes its description from a description tooltip', async () => {
      render(
        <Tooltip kind="description" text="Removes the list for everyone">
          <Button>Delete</Button>
        </Tooltip>,
      );
      await flush();

      expect(screen.getByRole('button')).toHaveAccessibleDescription('Removes the list for everyone');
    });
  });

  describe('on the server', () => {
    it('renders the host and the button', () => {
      const container = renderServer(<Button>Save</Button>);

      expect(container.innerHTML).toBe('<artui-button><button type="button" class="artui-button">Save</button></artui-button>');
    });

    it('renders the host pending and the button aria-disabled', () => {
      const container = renderServer(<Button pending>Save</Button>);

      expect(container.innerHTML).toBe(
        '<artui-button pending=""><button type="button" class="artui-button" aria-disabled="true">Save</button></artui-button>',
      );
    });

    it('hydrates without a mismatch', async () => {
      const onRecoverableError = vi.fn();

      await hydrate(
        <Button pending pendingLabel="Saving draft" icon={TRASH}>
          Save
        </Button>,
        { onRecoverableError },
      );

      expect(onRecoverableError).not.toHaveBeenCalled();
    });

    it('logs no hydration warning', async () => {
      await hydrate(<Button aria-label="Delete list" icon={TRASH} disabled focusableWhenDisabled />);

      expect(errorSpy).not.toHaveBeenCalled();
    });
  });
});

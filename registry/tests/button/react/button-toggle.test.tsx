import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, useState } from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Button, ButtonGroup } from '../../../components/button/react/button';
import { flush, hydrate } from '../../helpers';

import type { ReactElement } from 'react';

const HEART = <svg data-testid="heart" />;
const FILLED_HEART = <svg data-testid="filled-heart" />;

function getHost(): HTMLElement {
  return document.querySelector('artui-button') as HTMLElement;
}

function getLiveRegion(): Element {
  return getHost().shadowRoot?.querySelector('[role="status"]') as Element;
}

/** The server HTML of `ui`, in a container that is not on the page, so no element upgrades it. */
function renderServer(ui: ReactElement): HTMLElement {
  const container = document.createElement('div');
  container.innerHTML = renderToString(ui);
  return container;
}

/** A like button that saves for as long as the test wants and then fails. */
function FailingLike({ onSaving }: { onSaving: (fail: () => void) => void }): ReactElement {
  const [isLiked, setIsLiked] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  function handlePressedChange(pressed: boolean): void {
    setIsLiked(pressed);
    setIsSaving(true);
    onSaving(() => {
      setIsLiked(!pressed);
      setIsSaving(false);
    });
  }
  return (
    <Button pressed={isLiked} onPressedChange={handlePressedChange} pending={isSaving} rollbackMessage="Like not saved">
      Like
    </Button>
  );
}

describe('Button as a toggle button', () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    errorSpy.mockRestore();
    document.body.innerHTML = '';
  });

  describe('the button', () => {
    it('renders a toggle button named by its text', async () => {
      render(<Button defaultPressed={false}>Like</Button>);
      await flush();

      expect(screen.getByRole('button', { name: 'Like', pressed: false })).toBeInTheDocument();
    });

    it('renders type="button", so it never submits a form', async () => {
      render(<Button defaultPressed={false}>Like</Button>);
      await flush();

      expect(screen.getByRole('button')).toHaveAttribute('type', 'button');
    });

    it('names an icon toggle button with aria-label', async () => {
      render(<Button aria-label="Like" icon={HEART} defaultPressed={false} />);
      await flush();

      expect(screen.getByRole('button', { name: 'Like' })).toBeInTheDocument();
    });

    it('hides the icon from screen readers', async () => {
      render(
        <Button icon={HEART} defaultPressed={false}>
          Like
        </Button>,
      );
      await flush();

      expect(screen.getByTestId('heart').parentElement).toHaveAttribute('aria-hidden', 'true');
    });

    it('marks the pressed icon for the stylesheet', async () => {
      render(<Button aria-label="Like" icon={HEART} pressedIcon={FILLED_HEART} defaultPressed={false} />);
      await flush();

      expect(screen.getByTestId('filled-heart').parentElement).toHaveAttribute('data-artui-icon', 'pressed');
    });

    it('marks the other icon as the released one', async () => {
      render(<Button aria-label="Like" icon={HEART} pressedIcon={FILLED_HEART} defaultPressed={false} />);
      await flush();

      expect(screen.getByTestId('heart').parentElement).toHaveAttribute('data-artui-icon', 'unpressed');
    });

    it('puts className on the button', async () => {
      render(
        <Button className="action" defaultPressed={false}>
          Like
        </Button>,
      );
      await flush();

      expect(screen.getByRole('button')).toHaveClass('artui-button', 'action');
    });

    it('passes the ref to the button', async () => {
      const ref = createRef<HTMLButtonElement>();
      render(
        <Button ref={ref} defaultPressed={false}>
          Like
        </Button>,
      );
      await flush();

      expect(ref.current).toBe(screen.getByRole('button'));
    });

    it('reports nothing on correct use', async () => {
      render(<Button aria-label="Like" icon={HEART} count={12} countLabel="likes" defaultPressed={false} />);
      await flush();

      expect(getHost()).not.toHaveAttribute('data-artui-error');
    });

    it('stays out of the tab order with disabled', async () => {
      render(
        <Button disabled defaultPressed={false}>
          Like
        </Button>,
      );
      await flush();

      expect(screen.getByRole('button')).toBeDisabled();
    });
  });

  describe('uncontrolled', () => {
    it('starts pressed with defaultPressed', async () => {
      render(<Button defaultPressed>Like</Button>);
      await flush();

      expect(screen.getByRole('button')).toHaveAttribute('aria-pressed', 'true');
    });

    it('presses on a click', async () => {
      render(<Button defaultPressed={false}>Like</Button>);
      await flush();

      await userEvent.click(screen.getByRole('button'));

      expect(screen.getByRole('button')).toHaveAttribute('aria-pressed', 'true');
    });

    it('reports the new state', async () => {
      const onPressedChange = vi.fn();
      render(
        <Button defaultPressed={false} onPressedChange={onPressedChange}>
          Like
        </Button>,
      );
      await flush();

      await userEvent.click(screen.getByRole('button'));

      expect(onPressedChange).toHaveBeenCalledWith(true);
    });
  });

  describe('controlled', () => {
    it('asks the app for the new state', async () => {
      const onPressedChange = vi.fn();
      render(
        <Button pressed={false} onPressedChange={onPressedChange}>
          Like
        </Button>,
      );
      await flush();

      await userEvent.click(screen.getByRole('button'));

      expect(onPressedChange).toHaveBeenCalledWith(true);
    });

    it('stays as it is when the app keeps the state', async () => {
      render(
        <Button pressed={false} onPressedChange={() => {}}>
          Like
        </Button>,
      );
      await flush();

      await userEvent.click(screen.getByRole('button'));

      expect(getHost()).not.toHaveAttribute('pressed');
    });

    it('follows the state the app sets', async () => {
      function Like(): ReactElement {
        const [isLiked, setIsLiked] = useState(false);
        return (
          <Button pressed={isLiked} onPressedChange={setIsLiked}>
            Like
          </Button>
        );
      }
      render(<Like />);
      await flush();

      await userEvent.click(screen.getByRole('button'));

      expect(screen.getByRole('button')).toHaveAttribute('aria-pressed', 'true');
    });

    it('runs onClick on a press too', async () => {
      const onClick = vi.fn();
      render(
        <Button pressed={false} onPressedChange={() => {}} onClick={onClick}>
          Like
        </Button>,
      );
      await flush();

      await userEvent.click(screen.getByRole('button'));

      expect(onClick).toHaveBeenCalledOnce();
    });
  });

  describe('the count', () => {
    it('describes the button with the count and its words', async () => {
      render(
        <Button count={12} countLabel="likes" defaultPressed={false}>
          Like
        </Button>,
      );
      await flush();

      expect(screen.getByRole('button')).toHaveAccessibleDescription('12 likes');
    });

    it('keeps a description passed in', async () => {
      render(
        <>
          <p id="hint">Only friends see it.</p>
          <Button count={12} aria-describedby="hint" defaultPressed={false}>
            Like
          </Button>
        </>,
      );
      await flush();

      expect(screen.getByRole('button')).toHaveAccessibleDescription('Only friends see it. 12');
    });

    it('keeps the count out of the name', async () => {
      render(
        <Button count={12} defaultPressed={false}>
          Like
        </Button>,
      );
      await flush();

      expect(screen.getByRole('button')).toHaveAccessibleName('Like');
    });
  });

  describe('pending', () => {
    it('marks the button aria-busy', async () => {
      render(
        <Button pressed onPressedChange={() => {}} pending>
          Like
        </Button>,
      );
      await flush();

      expect(screen.getByRole('button')).toHaveAttribute('aria-busy', 'true');
    });

    it('leaves aria-disabled off', async () => {
      render(
        <Button pressed onPressedChange={() => {}} pending>
          Like
        </Button>,
      );
      await flush();

      expect(screen.getByRole('button')).not.toHaveAttribute('aria-disabled');
    });

    it('ignores a press', async () => {
      const onPressedChange = vi.fn();
      render(
        <Button pressed onPressedChange={onPressedChange} pending>
          Like
        </Button>,
      );
      await flush();

      await userEvent.click(screen.getByRole('button'));

      expect(onPressedChange).not.toHaveBeenCalled();
    });

    it('announces rollbackMessage when the save fails', async () => {
      let fail = (): void => {};
      render(<FailingLike onSaving={(callback) => (fail = callback)} />);
      await flush();
      await userEvent.click(screen.getByRole('button'));

      await act(async () => fail());
      await flush();

      expect(getLiveRegion()).toHaveTextContent('Like not saved');
    });
  });

  describe('on the server', () => {
    it('renders the state on the button', () => {
      const container = renderServer(<Button defaultPressed>Like</Button>);

      expect(container.querySelector('button')).toHaveAttribute('aria-pressed', 'true');
    });

    it('renders aria-pressed="false" on a released toggle button, so it reads as one before the script runs', () => {
      const container = renderServer(<Button defaultPressed={false}>Like</Button>);

      expect(container.querySelector('button')).toHaveAttribute('aria-pressed', 'false');
    });

    it('renders the host pressed', () => {
      const container = renderServer(<Button defaultPressed>Like</Button>);

      expect(container.querySelector('artui-button')).toHaveAttribute('pressed');
    });

    it('leaves pressed off the host of a released toggle button', () => {
      const container = renderServer(<Button defaultPressed={false}>Like</Button>);

      expect(container.querySelector('artui-button')).not.toHaveAttribute('pressed');
    });

    it('hydrates without a mismatch', async () => {
      const onRecoverableError = vi.fn();

      await hydrate(
        <Button defaultPressed count={12} countLabel="likes" icon={HEART} pending>
          Like
        </Button>,
        { onRecoverableError },
      );

      expect(onRecoverableError).not.toHaveBeenCalled();
    });

    it('logs no hydration warning', async () => {
      await hydrate(
        <Button defaultPressed count={12} countLabel="likes" icon={HEART}>
          Like
        </Button>,
      );

      expect(errorSpy).not.toHaveBeenCalled();
    });
  });
});

describe('ButtonGroup', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  function Alignment(props: { onValueChange?: (value: string | null) => void }): ReactElement {
    return (
      <ButtonGroup type="single" aria-label="Text alignment" defaultValue="center" onValueChange={props.onValueChange}>
        <ButtonGroup.Item value="left">Left</ButtonGroup.Item>
        <ButtonGroup.Item value="center">Center</ButtonGroup.Item>
        <ButtonGroup.Item value="right">Right</ButtonGroup.Item>
      </ButtonGroup>
    );
  }

  it('renders a named group', async () => {
    render(<Alignment />);
    await flush();

    expect(screen.getByRole('group', { name: 'Text alignment' })).toBeInTheDocument();
  });

  it('presses the item in its value', async () => {
    render(<Alignment />);
    await flush();

    expect(screen.getByRole('button', { name: 'Center' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('renders every item as a toggle button', async () => {
    render(<Alignment />);
    await flush();

    expect(screen.getByRole('button', { name: 'Left' })).toHaveAttribute('aria-pressed', 'false');
  });

  it('releases the pressed item when another is pressed', async () => {
    render(<Alignment />);
    await flush();

    await userEvent.click(screen.getByRole('button', { name: 'Left' }));

    expect(screen.getByRole('button', { name: 'Center' })).toHaveAttribute('aria-pressed', 'false');
  });

  it('reports the new value of a single group', async () => {
    const onValueChange = vi.fn();
    render(<Alignment onValueChange={onValueChange} />);
    await flush();

    await userEvent.click(screen.getByRole('button', { name: 'Right' }));

    expect(onValueChange).toHaveBeenCalledWith('right');
  });

  it('keeps the pressed item of a single group pressed', async () => {
    const onValueChange = vi.fn();
    render(<Alignment onValueChange={onValueChange} />);
    await flush();

    await userEvent.click(screen.getByRole('button', { name: 'Center' }));

    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('reports every pressed item of a multiple group', async () => {
    const onValueChange = vi.fn();
    render(
      <ButtonGroup type="multiple" aria-label="Style" value={['bold']} onValueChange={onValueChange}>
        <ButtonGroup.Item value="bold">Bold</ButtonGroup.Item>
        <ButtonGroup.Item value="italic">Italic</ButtonGroup.Item>
      </ButtonGroup>,
    );
    await flush();

    await userEvent.click(screen.getByRole('button', { name: 'Italic' }));

    expect(onValueChange).toHaveBeenCalledWith(['bold', 'italic']);
  });

  it('reports nothing on correct use', async () => {
    render(<Alignment />);
    await flush();

    expect(document.querySelector('artui-button-group')).not.toHaveAttribute('data-artui-error');
  });

  it('refuses an item outside a group', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});

    expect(() => render(<ButtonGroup.Item value="left">Left</ButtonGroup.Item>)).toThrow('inside a ButtonGroup');
  });
});

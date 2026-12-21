import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, useState } from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Toggle, ToggleGroup, ToggleGroupItem } from '../../../components/toggle/react/toggle';
import { flush, hydrate } from '../../helpers';

import type { ReactElement } from 'react';

const HEART = <svg data-testid="heart" />;
const FILLED_HEART = <svg data-testid="filled-heart" />;

function getHost(): HTMLElement {
  return document.querySelector('artui-toggle') as HTMLElement;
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
    <Toggle pressed={isLiked} onPressedChange={handlePressedChange} pending={isSaving} rollbackMessage="Like not saved">
      Like
    </Toggle>
  );
}

describe('Toggle', () => {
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
      render(<Toggle>Like</Toggle>);
      await flush();

      expect(screen.getByRole('button', { name: 'Like', pressed: false })).toBeInTheDocument();
    });

    it('renders type="button", so it never submits a form', async () => {
      render(<Toggle>Like</Toggle>);
      await flush();

      expect(screen.getByRole('button')).toHaveAttribute('type', 'button');
    });

    it('names an icon toggle with aria-label', async () => {
      render(<Toggle aria-label="Like" icon={HEART} />);
      await flush();

      expect(screen.getByRole('button', { name: 'Like' })).toBeInTheDocument();
    });

    it('hides the icon from screen readers', async () => {
      render(<Toggle icon={HEART}>Like</Toggle>);
      await flush();

      expect(screen.getByTestId('heart').parentElement).toHaveAttribute('aria-hidden', 'true');
    });

    it('marks the pressed icon for the stylesheet', async () => {
      render(<Toggle aria-label="Like" icon={HEART} pressedIcon={FILLED_HEART} />);
      await flush();

      expect(screen.getByTestId('filled-heart').parentElement).toHaveAttribute('data-artui-icon', 'pressed');
    });

    it('puts className on the button', async () => {
      render(<Toggle className="action">Like</Toggle>);
      await flush();

      expect(screen.getByRole('button')).toHaveClass('artui-toggle-button', 'action');
    });

    it('passes the ref to the button', async () => {
      const ref = createRef<HTMLButtonElement>();
      render(<Toggle ref={ref}>Like</Toggle>);
      await flush();

      expect(ref.current).toBe(screen.getByRole('button'));
    });

    it('reports nothing on correct use', async () => {
      render(<Toggle aria-label="Like" icon={HEART} count={12} countLabel="likes" />);
      await flush();

      expect(getHost()).not.toHaveAttribute('data-artui-error');
    });
  });

  describe('uncontrolled', () => {
    it('starts pressed with defaultPressed', async () => {
      render(<Toggle defaultPressed>Like</Toggle>);
      await flush();

      expect(screen.getByRole('button')).toHaveAttribute('aria-pressed', 'true');
    });

    it('presses on a click', async () => {
      render(<Toggle>Like</Toggle>);
      await flush();

      await userEvent.click(screen.getByRole('button'));

      expect(screen.getByRole('button')).toHaveAttribute('aria-pressed', 'true');
    });

    it('reports the new state', async () => {
      const onPressedChange = vi.fn();
      render(<Toggle onPressedChange={onPressedChange}>Like</Toggle>);
      await flush();

      await userEvent.click(screen.getByRole('button'));

      expect(onPressedChange).toHaveBeenCalledWith(true);
    });
  });

  describe('controlled', () => {
    it('asks the app for the new state', async () => {
      const onPressedChange = vi.fn();
      render(
        <Toggle pressed={false} onPressedChange={onPressedChange}>
          Like
        </Toggle>,
      );
      await flush();

      await userEvent.click(screen.getByRole('button'));

      expect(onPressedChange).toHaveBeenCalledWith(true);
    });

    it('stays as it is when the app keeps the state', async () => {
      render(
        <Toggle pressed={false} onPressedChange={() => {}}>
          Like
        </Toggle>,
      );
      await flush();

      await userEvent.click(screen.getByRole('button'));

      expect(getHost()).not.toHaveAttribute('pressed');
    });

    it('follows the state the app sets', async () => {
      function Like(): ReactElement {
        const [isLiked, setIsLiked] = useState(false);
        return (
          <Toggle pressed={isLiked} onPressedChange={setIsLiked}>
            Like
          </Toggle>
        );
      }
      render(<Like />);
      await flush();

      await userEvent.click(screen.getByRole('button'));

      expect(screen.getByRole('button')).toHaveAttribute('aria-pressed', 'true');
    });
  });

  describe('the count', () => {
    it('describes the button with the count and its words', async () => {
      render(
        <Toggle count={12} countLabel="likes">
          Like
        </Toggle>,
      );
      await flush();

      expect(screen.getByRole('button')).toHaveAccessibleDescription('12 likes');
    });

    it('keeps a description passed in', async () => {
      render(
        <>
          <p id="hint">Only friends see it.</p>
          <Toggle count={12} aria-describedby="hint">
            Like
          </Toggle>
        </>,
      );
      await flush();

      expect(screen.getByRole('button')).toHaveAccessibleDescription('Only friends see it. 12');
    });

    it('keeps the count out of the name', async () => {
      render(<Toggle count={12}>Like</Toggle>);
      await flush();

      expect(screen.getByRole('button')).toHaveAccessibleName('Like');
    });
  });

  describe('pending', () => {
    it('marks the button aria-busy', async () => {
      render(
        <Toggle pressed onPressedChange={() => {}} pending>
          Like
        </Toggle>,
      );
      await flush();

      expect(screen.getByRole('button')).toHaveAttribute('aria-busy', 'true');
    });

    it('ignores a press', async () => {
      const onPressedChange = vi.fn();
      render(
        <Toggle pressed onPressedChange={onPressedChange} pending>
          Like
        </Toggle>,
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
    it('renders the state on the host and the button', () => {
      const container = renderServer(<Toggle defaultPressed>Like</Toggle>);

      expect(container.querySelector('button')).toHaveAttribute('aria-pressed', 'true');
    });

    it('renders the host pressed', () => {
      const container = renderServer(<Toggle defaultPressed>Like</Toggle>);

      expect(container.querySelector('artui-toggle')).toHaveAttribute('pressed');
    });

    it('leaves pressed off the host of a released toggle', () => {
      const container = renderServer(<Toggle>Like</Toggle>);

      expect(container.querySelector('artui-toggle')).not.toHaveAttribute('pressed');
    });

    it('hydrates without a mismatch', async () => {
      const onRecoverableError = vi.fn();

      await hydrate(
        <Toggle defaultPressed count={12} countLabel="likes" icon={HEART} pending>
          Like
        </Toggle>,
        { onRecoverableError },
      );

      expect(onRecoverableError).not.toHaveBeenCalled();
    });

    it('logs no hydration warning', async () => {
      await hydrate(
        <Toggle defaultPressed count={12} countLabel="likes" icon={HEART}>
          Like
        </Toggle>,
      );

      expect(errorSpy).not.toHaveBeenCalled();
    });
  });
});

describe('ToggleGroup', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  function Alignment(props: { onValueChange?: (value: string | null) => void }): ReactElement {
    return (
      <ToggleGroup type="single" aria-label="Text alignment" defaultValue="center" onValueChange={props.onValueChange}>
        <ToggleGroupItem value="left">Left</ToggleGroupItem>
        <ToggleGroupItem value="center">Center</ToggleGroupItem>
        <ToggleGroupItem value="right">Right</ToggleGroupItem>
      </ToggleGroup>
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
      <ToggleGroup type="multiple" aria-label="Style" value={['bold']} onValueChange={onValueChange}>
        <ToggleGroupItem value="bold">Bold</ToggleGroupItem>
        <ToggleGroupItem value="italic">Italic</ToggleGroupItem>
      </ToggleGroup>,
    );
    await flush();

    await userEvent.click(screen.getByRole('button', { name: 'Italic' }));

    expect(onValueChange).toHaveBeenCalledWith(['bold', 'italic']);
  });

  it('reports nothing on correct use', async () => {
    render(<Alignment />);
    await flush();

    expect(document.querySelector('artui-toggle-group')).not.toHaveAttribute('data-artui-error');
  });

  it('refuses an item outside a group', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});

    expect(() => render(<ToggleGroupItem value="left">Left</ToggleGroupItem>)).toThrow('inside a ToggleGroup');
  });
});

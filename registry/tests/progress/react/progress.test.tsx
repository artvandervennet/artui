import { render, screen } from '@testing-library/react';
import { createRef, useState } from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Progress } from '../../../components/progress/react/progress';
import { flush, hydrate } from '../../helpers';

import type { ReactElement } from 'react';

function getBar(): HTMLProgressElement {
  return document.querySelector('artui-progress > progress') as HTMLProgressElement;
}

function getHost(): HTMLElement {
  return document.querySelector('artui-progress') as HTMLElement;
}

async function renderProgress(ui: ReactElement): Promise<ReturnType<typeof render>> {
  const result = render(ui);
  await flush();
  return result;
}

/** A load that the page starts and finishes, with the region it loads. */
function Load({ initial }: { initial: number | null }): ReactElement {
  const [value, setValue] = useState(initial);
  return (
    <>
      <Progress label="Loading results" value={value} max={4} region="results" />
      <button type="button" onClick={() => setValue(4)}>
        Finish
      </button>
      <section id="results" aria-label="Results" />
    </>
  );
}

describe('Progress (React)', () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    errorSpy.mockRestore();
    document.body.innerHTML = '';
  });

  describe('markup', () => {
    it('renders a native progress bar', async () => {
      await renderProgress(<Progress label="Uploading files" value={3} max={8} />);

      expect(screen.getByRole('progressbar')).toBe(getBar());
    });

    it('names the bar after the label prop', async () => {
      await renderProgress(<Progress label="Uploading files" value={3} max={8} />);

      expect(screen.getByRole('progressbar')).toHaveAccessibleName('Uploading files');
    });

    it('names the bar with aria-label', async () => {
      await renderProgress(<Progress aria-label="Loading results" />);

      expect(screen.getByRole('progressbar')).toHaveAccessibleName('Loading results');
    });

    it('names the bar with aria-labelledby', async () => {
      await renderProgress(
        <>
          <h2 id="heading">Export</h2>
          <Progress aria-labelledby="heading" value={0.5} />
        </>,
      );

      expect(screen.getByRole('progressbar')).toHaveAccessibleName('Export');
    });

    it('sets the value', async () => {
      await renderProgress(<Progress label="Uploading files" value={3} max={8} />);

      expect(getBar()).toHaveAttribute('value', '3');
    });

    it('leaves value out while the progress is unknown', async () => {
      await renderProgress(<Progress label="Uploading files" value={null} max={8} />);

      expect(getBar()).not.toHaveAttribute('value');
    });

    it('becomes indeterminate when the value goes', async () => {
      const { rerender } = await renderProgress(<Progress label="Uploading files" value={3} max={8} />);

      rerender(<Progress label="Uploading files" value={null} max={8} />);
      await flush();

      expect(getBar().matches(':indeterminate')).toBe(true);
    });

    it('becomes determinate when a value comes', async () => {
      const { rerender } = await renderProgress(<Progress label="Uploading files" max={8} />);

      rerender(<Progress label="Uploading files" value={2} max={8} />);
      await flush();

      expect(getBar().matches(':indeterminate')).toBe(false);
    });

    it('passes other attributes and className to the bar', async () => {
      await renderProgress(<Progress label="Uploading files" value={3} max={8} className="wide" />);

      expect(getBar()).toHaveClass('wide');
    });

    it('forwards the ref to the bar', async () => {
      const ref = createRef<HTMLProgressElement>();

      await renderProgress(<Progress ref={ref} label="Uploading files" value={3} max={8} />);

      expect(ref.current).toBe(getBar());
    });

    it('reports nothing in development', async () => {
      await renderProgress(<Progress label="Uploading files" value={3} max={8} valueText="3 of 8 files" />);

      expect(getHost()).not.toHaveAttribute('data-artui-error');
    });
  });

  describe('value text', () => {
    it('shows the value text', async () => {
      await renderProgress(<Progress label="Uploading files" value={3} max={8} valueText="3 of 8 files" />);

      expect(getHost()).toHaveTextContent('3 of 8 files');
    });

    it('gives the bar the value text as aria-valuetext', async () => {
      await renderProgress(<Progress label="Uploading files" value={3} max={8} valueText="3 of 8 files" />);

      expect(getBar()).toHaveAttribute('aria-valuetext', '3 of 8 files');
    });

    it('leaves aria-valuetext out for a text that only says the percentage', async () => {
      await renderProgress(<Progress label="Uploading files" value={72} max={100} valueText="72%" />);

      expect(getBar()).not.toHaveAttribute('aria-valuetext');
    });
  });

  describe('the region it loads', () => {
    it('marks the region busy while the bar runs', async () => {
      await renderProgress(<Load initial={1} />);

      expect(document.getElementById('results')).toHaveAttribute('aria-busy', 'true');
    });

    it('frees the region when the bar completes', async () => {
      await renderProgress(<Load initial={1} />);

      screen.getByRole('button').click();
      await flush();

      expect(document.getElementById('results')).not.toHaveAttribute('aria-busy');
    });

    it('announces the completion', async () => {
      await renderProgress(<Load initial={null} />);

      screen.getByRole('button').click();
      await flush();

      expect(getHost().shadowRoot?.querySelector('[role="status"]')).toHaveTextContent('Loading results: complete');
    });
  });

  describe('server rendering', () => {
    it('renders the label, the bar and the value text into the server HTML', () => {
      const html = renderToString(
        <Progress id="up" label="Uploading files" value={3} max={8} valueText="3 of 8 files" region="files" />,
      );

      expect(html).toBe(
        '<artui-progress region="files" data-artui-hydrating=""><label for="up" class="artui-progress-label">Uploading files</label><progress id="up" max="8" value="3" aria-valuetext="3 of 8 files"></progress><span data-artui-value="" aria-hidden="true">3 of 8 files</span></artui-progress>',
      );
    });

    it('renders an indeterminate bar without value into the server HTML', () => {
      const html = renderToString(<Progress id="up" aria-label="Loading results" completeMessage="Results loaded" />);

      expect(html).toBe(
        '<artui-progress complete-message="Results loaded"><progress id="up" aria-label="Loading results"></progress></artui-progress>',
      );
    });

    it('hydrates without a recoverable error', async () => {
      const onRecoverableError = vi.fn();

      await hydrate(<Load initial={1} />, { onRecoverableError });

      expect(onRecoverableError).not.toHaveBeenCalled();
    });

    it('hydrates without a console error', async () => {
      await hydrate(<Load initial={1} />);

      expect(errorSpy).not.toHaveBeenCalled();
    });
  });
});

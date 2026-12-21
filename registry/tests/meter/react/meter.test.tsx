import { render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Meter } from '../../../components/meter/react/meter';
import { flush, hydrate } from '../../helpers';

import type { ReactElement } from 'react';

function getMeter(): HTMLMeterElement {
  return document.querySelector('artui-meter > meter') as HTMLMeterElement;
}

function getHost(): HTMLElement {
  return document.querySelector('artui-meter') as HTMLElement;
}

async function renderMeter(ui: ReactElement): Promise<ReturnType<typeof render>> {
  const result = render(ui);
  await flush();
  return result;
}

describe('Meter (React)', () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    errorSpy.mockRestore();
    document.body.innerHTML = '';
  });

  describe('markup', () => {
    it('renders a native meter', async () => {
      await renderMeter(<Meter label="Disk used" value={40} max={100} />);

      expect(screen.getByRole('meter')).toBe(getMeter());
    });

    it('names the meter after the label prop', async () => {
      await renderMeter(<Meter label="Disk used" value={40} max={100} />);

      expect(screen.getByRole('meter')).toHaveAccessibleName('Disk used');
    });

    it('names the meter with aria-label', async () => {
      await renderMeter(<Meter aria-label="Battery" value={0.6} />);

      expect(screen.getByRole('meter')).toHaveAccessibleName('Battery');
    });

    it('names the meter with aria-labelledby', async () => {
      await renderMeter(
        <>
          <h2 id="heading">Storage</h2>
          <Meter aria-labelledby="heading" value={0.4} />
        </>,
      );

      expect(screen.getByRole('meter')).toHaveAccessibleName('Storage');
    });

    it('passes the thresholds to the meter', async () => {
      await renderMeter(<Meter label="Disk used" value={40} max={100} low={70} high={90} optimum={20} valueText="40 GB" />);

      expect(getMeter()).toHaveAttribute('high', '90');
    });

    it('follows a new value', async () => {
      const { rerender } = await renderMeter(<Meter label="Disk used" value={40} max={100} />);

      rerender(<Meter label="Disk used" value={50} max={100} />);

      expect(getMeter()).toHaveAttribute('value', '50');
    });

    it('passes className to the meter', async () => {
      await renderMeter(<Meter label="Disk used" value={40} max={100} className="wide" />);

      expect(getMeter()).toHaveClass('wide');
    });

    it('forwards the ref to the meter', async () => {
      const ref = createRef<HTMLMeterElement>();

      await renderMeter(<Meter ref={ref} label="Disk used" value={40} max={100} />);

      expect(ref.current).toBe(getMeter());
    });

    it('reports nothing in development for a worse value with a value text', async () => {
      await renderMeter(
        <Meter label="Disk used" value={95} max={100} low={70} high={90} optimum={20} valueText="95 GB, full" />,
      );

      expect(getHost()).not.toHaveAttribute('data-artui-error');
    });
  });

  describe('value text', () => {
    it('shows the value text', async () => {
      await renderMeter(<Meter label="Disk used" value={40} max={100} valueText="40 of 100 GB" />);

      expect(getHost()).toHaveTextContent('40 of 100 GB');
    });

    it('gives the meter the value text as aria-valuetext', async () => {
      await renderMeter(<Meter label="Disk used" value={40} max={100} valueText="40 of 100 GB" />);

      expect(getMeter()).toHaveAttribute('aria-valuetext', '40 of 100 GB');
    });

    it('leaves aria-valuetext out for a text that only says the percentage', async () => {
      await renderMeter(<Meter label="Disk used" value={40} max={100} valueText="40%" />);

      expect(getMeter()).not.toHaveAttribute('aria-valuetext');
    });
  });

  describe('server rendering', () => {
    it('renders the label, the meter and the value text into the server HTML', () => {
      const html = renderToString(
        <Meter id="disk" label="Disk used" value={80} max={100} low={70} high={90} optimum={20} valueText="Almost full" />,
      );

      expect(html).toBe(
        '<artui-meter><label for="disk" class="artui-meter-label">Disk used</label><meter id="disk" max="100" low="70" high="90" optimum="20" value="80" aria-valuetext="Almost full"></meter><span data-artui-value="" aria-hidden="true">Almost full</span></artui-meter>',
      );
    });

    it('hydrates without a console error', async () => {
      await hydrate(<Meter label="Disk used" value={80} max={100} low={70} high={90} optimum={20} valueText="Almost full" />);

      expect(errorSpy).not.toHaveBeenCalled();
    });
  });
});

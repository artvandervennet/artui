import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import '../../components/meter/meter-element';
import { flush, mount } from '../helpers';

const ERROR = 'data-artui-error';
// Disk use: below 70 is fine, 70 to 90 a warning, above 90 bad.
const DISK = 'min="0" max="100" low="70" high="90" optimum="20"';

function page(meter = '<meter id="disk" max="100" value="40"></meter>', inner = ''): string {
  return `<label for="disk">Disk used</label><artui-meter>${meter}${inner}</artui-meter>`;
}

function getMeter(): HTMLMeterElement {
  return document.getElementById('disk') as HTMLMeterElement;
}

describe('<artui-meter>', () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    errorSpy.mockRestore();
    document.body.innerHTML = '';
  });

  describe('value text', () => {
    it('gives the meter the visible value text as aria-valuetext', async () => {
      await mount(page(undefined, '<span data-artui-value>40 of 100 GB</span>'), 'artui-meter');

      expect(getMeter()).toHaveAttribute('aria-valuetext', '40 of 100 GB');
    });

    it('hides the visible value text from screen readers, which hear it on the meter', async () => {
      await mount(page(undefined, '<span data-artui-value>40 of 100 GB</span>'), 'artui-meter');

      expect(document.querySelector('[data-artui-value]')).toHaveAttribute('aria-hidden', 'true');
    });

    it('follows a change of the value text', async () => {
      await mount(page(undefined, '<span data-artui-value>40 of 100 GB</span>'), 'artui-meter');

      (document.querySelector('[data-artui-value]') as HTMLElement).textContent = '41 of 100 GB';
      await flush();

      expect(getMeter()).toHaveAttribute('aria-valuetext', '41 of 100 GB');
    });

    it('leaves aria-valuetext out when the text only says the percentage', async () => {
      await mount(page(undefined, '<span data-artui-value>40%</span>'), 'artui-meter');

      expect(getMeter()).not.toHaveAttribute('aria-valuetext');
    });

    it('works the percentage out from min', async () => {
      await mount(page('<meter id="disk" min="50" max="150" value="100"></meter>', '<span data-artui-value>50%</span>'), 'artui-meter');

      expect(getMeter()).not.toHaveAttribute('aria-valuetext');
    });

    it('removes the aria-valuetext it wrote when the value text goes', async () => {
      await mount(page(undefined, '<span data-artui-value>40 of 100 GB</span>'), 'artui-meter');

      document.querySelector('[data-artui-value]')?.remove();
      await flush();

      expect(getMeter()).not.toHaveAttribute('aria-valuetext');
    });

    it('leaves an aria-valuetext the author wrote without a value text', async () => {
      await mount(page('<meter id="disk" max="100" value="40" aria-valuetext="40 GB"></meter>'), 'artui-meter');

      expect(getMeter()).toHaveAttribute('aria-valuetext', '40 GB');
    });
  });

  describe('correct markup', () => {
    it('reports nothing for a meter named by a <label for>', async () => {
      const host = await mount(page(), 'artui-meter');

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('reports nothing for a meter named by aria-label', async () => {
      const host = await mount('<artui-meter><meter aria-label="Battery" value="0.6"></meter></artui-meter>', 'artui-meter');

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('reports nothing for a value in the good range without a value text', async () => {
      const host = await mount(page(`<meter id="disk" ${DISK} value="40"></meter>`), 'artui-meter');

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('reports nothing for a value in a worse range with a value text', async () => {
      const host = await mount(
        page(`<meter id="disk" ${DISK} value="80"></meter>`, '<span data-artui-value>80 GB, almost full</span>'),
        'artui-meter',
      );

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('reports nothing for a value at the edge of the good range', async () => {
      const host = await mount(page(`<meter id="disk" ${DISK} value="70"></meter>`), 'artui-meter');

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('reports nothing for a high value when high is better', async () => {
      const host = await mount(page('<meter id="disk" max="100" low="30" high="70" optimum="90" value="85"></meter>'), 'artui-meter');

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('reports nothing for a value between low and high when the middle is best', async () => {
      const host = await mount(page('<meter id="disk" max="100" low="30" high="70" optimum="50" value="50"></meter>'), 'artui-meter');

      expect(host).not.toHaveAttribute(ERROR);
    });
  });

  describe('a value only colour marks', () => {
    const MESSAGE =
      'The value is in a range the meter marks as worse, which only its colour shows. Add a value text that says so, such as "Almost full": a [data-artui-value] child, or valueText in React and Vue.';

    it('reports a value in the warning range without a value text', async () => {
      const host = await mount(page(`<meter id="disk" ${DISK} value="80"></meter>`), 'artui-meter');

      expect(host.getAttribute(ERROR)).toBe(MESSAGE);
    });

    it('reports a value in the worst range without a value text', async () => {
      const host = await mount(page(`<meter id="disk" ${DISK} value="95"></meter>`), 'artui-meter');

      expect(host.getAttribute(ERROR)).toBe(MESSAGE);
    });

    it('reports a low value when high is better', async () => {
      const host = await mount(page('<meter id="disk" max="100" low="30" high="70" optimum="90" value="10"></meter>'), 'artui-meter');

      expect(host.getAttribute(ERROR)).toBe(MESSAGE);
    });

    it('reports a value outside low and high when the middle is best', async () => {
      const host = await mount(page('<meter id="disk" max="100" low="30" high="70" optimum="50" value="80"></meter>'), 'artui-meter');

      expect(host.getAttribute(ERROR)).toBe(MESSAGE);
    });

    it('reports a value that moves into a worse range', async () => {
      const host = await mount(page(`<meter id="disk" ${DISK} value="40"></meter>`), 'artui-meter');

      getMeter().setAttribute('value', '92');
      await flush();

      expect(host.getAttribute(ERROR)).toBe(MESSAGE);
    });

    it('reports an empty value text', async () => {
      const host = await mount(page(`<meter id="disk" ${DISK} value="95"></meter>`, '<span data-artui-value> </span>'), 'artui-meter');

      expect(host.getAttribute(ERROR)).toBe(MESSAGE);
    });

    it('logs it with WCAG 1.4.1', async () => {
      await mount(page(`<meter id="disk" ${DISK} value="95"></meter>`), 'artui-meter');

      expect(errorSpy).toHaveBeenCalledWith(`[artui] <artui-meter> [WCAG 1.4.1]: ${MESSAGE}`);
    });
  });

  describe('misuse', () => {
    it('reports a host without a <meter>', async () => {
      const host = await mount('<artui-meter></artui-meter>', 'artui-meter');

      expect(host.getAttribute(ERROR)).toBe('Put one <meter> directly inside <artui-meter>.');
    });

    it('reports two meters', async () => {
      const host = await mount(page(undefined, '<meter aria-label="Second" value="0.5"></meter>'), 'artui-meter');

      expect(host.getAttribute(ERROR)).toBe('It wraps one meter. Give each <meter> its own <artui-meter>.');
    });

    it('reports a meter without a name', async () => {
      const host = await mount('<artui-meter><meter value="0.5"></meter></artui-meter>', 'artui-meter');

      expect(host.getAttribute(ERROR)).toBe('The meter has no accessible name. Add a <label>, aria-label or aria-labelledby.');
    });

    it('reports a meter without a value', async () => {
      const host = await mount(page('<meter id="disk" max="100"></meter>'), 'artui-meter');

      expect(host.getAttribute(ERROR)).toBe(
        'The meter has no value. Add one: a meter always measures something, and without value the browser shows the minimum.',
      );
    });

    it('reports a value that is not a number', async () => {
      const host = await mount(page('<meter id="disk" max="100" value="full"></meter>'), 'artui-meter');

      expect(host.getAttribute(ERROR)).toBe('The meter has value="full", which is not a number.');
    });

    it('reports min equal to max', async () => {
      const host = await mount(page('<meter id="disk" min="10" max="10" value="10"></meter>'), 'artui-meter');

      expect(host.getAttribute(ERROR)).toBe('The meter has min="10" and max="10". Make min less than max.');
    });

    it('reports min above the default max', async () => {
      const host = await mount(page('<meter id="disk" min="5" value="5"></meter>'), 'artui-meter');

      expect(host.getAttribute(ERROR)).toBe('The meter has min="5" and max="1". Make min less than max.');
    });

    it('reports a value above max', async () => {
      const host = await mount(page('<meter id="disk" max="100" value="120"></meter>'), 'artui-meter');

      expect(host.getAttribute(ERROR)).toBe(
        'The meter has value="120", outside 0 to 100. Keep it between min and max: the browser shows it as 100.',
      );
    });

    it('reports a percentage on a meter without max', async () => {
      const host = await mount(page('<meter id="disk" value="40"></meter>'), 'artui-meter');

      expect(host.getAttribute(ERROR)).toBe(
        'The meter has value="40", outside 0 to 1. Keep it between min and max: the browser shows it as 1.',
      );
    });

    it('reports low below min', async () => {
      const host = await mount(page('<meter id="disk" min="10" max="100" low="5" value="40"></meter>'), 'artui-meter');

      expect(host.getAttribute(ERROR)).toBe(
        'The meter has low="5", outside 10 to 100. Keep it between min and max: the browser shows it as 10.',
      );
    });

    it('reports optimum above max', async () => {
      const host = await mount(page('<meter id="disk" max="100" optimum="150" value="40"></meter>'), 'artui-meter');

      expect(host.getAttribute(ERROR)).toBe(
        'The meter has optimum="150", outside 0 to 100. Keep it between min and max: the browser shows it as 100.',
      );
    });

    it('reports low above high', async () => {
      const host = await mount(page('<meter id="disk" max="100" low="80" high="60" value="40"></meter>'), 'artui-meter');

      expect(host.getAttribute(ERROR)).toBe(
        'The meter has low="80" above high="60". Make low at most high: low marks where the low range ends, high where the high range starts.',
      );
    });

    it('reports aria-valuemax on the meter', async () => {
      const host = await mount(page('<meter id="disk" max="100" value="40" aria-valuemax="100"></meter>'), 'artui-meter');

      expect(host.getAttribute(ERROR)).toBe(
        'Remove aria-valuemax. The browser reads the value, minimum and maximum from value, min and max, and an ARIA copy that is not kept in step contradicts them.',
      );
    });

    it('clears the report once the markup is fixed', async () => {
      const host = await mount(page('<meter id="disk" max="100" value="120"></meter>'), 'artui-meter');

      getMeter().setAttribute('value', '90');
      await flush();

      expect(host).not.toHaveAttribute(ERROR);
    });
  });
});

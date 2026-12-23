import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import '../../components/progress/progress-element';
import { flush, mount } from '../helpers';

const ERROR = 'data-artui-error';

function page(progress = '<progress id="bar" max="8" value="3"></progress>', inner = '', host = ''): string {
  return `<label for="bar">Uploading files</label><artui-progress ${host}>${progress}${inner}</artui-progress>`;
}

function getBar(): HTMLProgressElement {
  return document.getElementById('bar') as HTMLProgressElement;
}

function getRegion(): HTMLElement {
  return document.getElementById('results') as HTMLElement;
}

function getAnnouncement(host: HTMLElement): string {
  return host.shadowRoot?.querySelector('[role="status"]')?.textContent ?? '';
}

async function setValue(value: string | null): Promise<void> {
  if (value === null) getBar().removeAttribute('value');
  else getBar().setAttribute('value', value);
  await flush();
}

const REGION = '<section id="results" aria-label="Results"></section>';

describe('<artui-progress>', () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;
  let warnSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    errorSpy.mockRestore();
    warnSpy.mockRestore();
    document.body.innerHTML = '';
  });

  describe('value text', () => {
    it('gives the bar the visible value text as aria-valuetext', async () => {
      await mount(page(undefined, '<span data-artui-value>3 of 8 files</span>'), 'artui-progress');

      expect(getBar()).toHaveAttribute('aria-valuetext', '3 of 8 files');
    });

    it('hides the visible value text from screen readers, which hear it on the bar', async () => {
      await mount(page(undefined, '<span data-artui-value>3 of 8 files</span>'), 'artui-progress');

      expect(document.querySelector('[data-artui-value]')).toHaveAttribute('aria-hidden', 'true');
    });

    it('follows a change of the value text', async () => {
      await mount(page(undefined, '<span data-artui-value>3 of 8 files</span>'), 'artui-progress');

      (document.querySelector('[data-artui-value]') as HTMLElement).textContent = '4 of 8 files';
      await flush();

      expect(getBar()).toHaveAttribute('aria-valuetext', '4 of 8 files');
    });

    it('leaves aria-valuetext out when the text only says the percentage', async () => {
      await mount(page('<progress id="bar" max="100" value="72"></progress>', '<span data-artui-value>72%</span>'), 'artui-progress');

      expect(getBar()).not.toHaveAttribute('aria-valuetext');
    });

    it('keeps aria-valuetext for a percentage that is not the bar\'s', async () => {
      await mount(page('<progress id="bar" max="100" value="72"></progress>', '<span data-artui-value>70%</span>'), 'artui-progress');

      expect(getBar()).toHaveAttribute('aria-valuetext', '70%');
    });

    it('gives an indeterminate bar its value text', async () => {
      await mount(page('<progress id="bar"></progress>', '<span data-artui-value>Waiting for the server</span>'), 'artui-progress');

      expect(getBar()).toHaveAttribute('aria-valuetext', 'Waiting for the server');
    });

    it('removes the aria-valuetext it wrote when the value text goes', async () => {
      await mount(page(undefined, '<span data-artui-value>3 of 8 files</span>'), 'artui-progress');

      document.querySelector('[data-artui-value]')?.remove();
      await flush();

      expect(getBar()).not.toHaveAttribute('aria-valuetext');
    });

    it('leaves an aria-valuetext the author wrote without a value text', async () => {
      await mount(page('<progress id="bar" max="8" value="3" aria-valuetext="3 of 8"></progress>'), 'artui-progress');

      expect(getBar()).toHaveAttribute('aria-valuetext', '3 of 8');
    });
  });

  describe('the region it loads', () => {
    it('marks the region busy while the bar runs', async () => {
      await mount(`${page(undefined, '', 'region="results"')}${REGION}`, 'artui-progress');

      expect(getRegion()).toHaveAttribute('aria-busy', 'true');
    });

    it('describes the region by the bar while it runs', async () => {
      await mount(`${page(undefined, '', 'region="results"')}${REGION}`, 'artui-progress');

      expect(getRegion()).toHaveAttribute('aria-describedby', 'bar');
    });

    it('marks the region busy while the bar is indeterminate', async () => {
      await mount(`${page('<progress id="bar"></progress>', '', 'region="results"')}${REGION}`, 'artui-progress');

      expect(getRegion()).toHaveAttribute('aria-busy', 'true');
    });

    it('keeps the region\'s own aria-describedby', async () => {
      await mount(
        `${page(undefined, '', 'region="results"')}<section id="results" aria-label="Results" aria-describedby="hint"></section>`,
        'artui-progress',
      );

      expect(getRegion()).toHaveAttribute('aria-describedby', 'hint bar');
    });

    it('gives a bar without an id one, to describe the region by', async () => {
      await mount(
        `<artui-progress region="results"><progress aria-label="Loading" max="8" value="3"></progress></artui-progress>${REGION}`,
        'artui-progress',
      );

      expect(getRegion().getAttribute('aria-describedby')).toBe(document.querySelector('progress')?.id);
    });

    it('takes aria-busy off the region once the bar is complete', async () => {
      await mount(`${page(undefined, '', 'region="results"')}${REGION}`, 'artui-progress');

      await setValue('8');

      expect(getRegion()).not.toHaveAttribute('aria-busy');
    });

    it('takes its id out of aria-describedby once the bar is complete', async () => {
      await mount(
        `${page(undefined, '', 'region="results"')}<section id="results" aria-label="Results" aria-describedby="hint"></section>`,
        'artui-progress',
      );

      await setValue('8');

      expect(getRegion()).toHaveAttribute('aria-describedby', 'hint');
    });

    it('removes an aria-describedby it emptied', async () => {
      await mount(`${page(undefined, '', 'region="results"')}${REGION}`, 'artui-progress');

      await setValue('8');

      expect(getRegion()).not.toHaveAttribute('aria-describedby');
    });

    it('leaves the region alone when the bar starts complete', async () => {
      await mount(`${page('<progress id="bar" max="8" value="8"></progress>', '', 'region="results"')}${REGION}`, 'artui-progress');

      expect(getRegion()).not.toHaveAttribute('aria-busy');
    });

    it('frees the region when the bar leaves the page', async () => {
      const host = await mount(`${page(undefined, '', 'region="results"')}${REGION}`, 'artui-progress');

      host.remove();

      expect(getRegion()).not.toHaveAttribute('aria-busy');
    });

    it('frees the old region when region points elsewhere', async () => {
      const host = await mount(
        `${page(undefined, '', 'region="results"')}${REGION}<section id="other" aria-label="Other"></section>`,
        'artui-progress',
      );

      host.setAttribute('region', 'other');
      await flush();

      expect(getRegion()).not.toHaveAttribute('aria-busy');
    });

    it('leaves the region alone while a framework hydrates', async () => {
      await mount(`${page(undefined, '', 'region="results" data-artui-hydrating')}${REGION}`, 'artui-progress');

      expect(getRegion()).not.toHaveAttribute('aria-busy');
    });

    it('marks the region busy once hydration is done', async () => {
      const host = await mount(`${page(undefined, '', 'region="results" data-artui-hydrating')}${REGION}`, 'artui-progress');

      host.removeAttribute('data-artui-hydrating');
      await flush();

      expect(getRegion()).toHaveAttribute('aria-busy', 'true');
    });

    it('marks the new region busy when region points elsewhere', async () => {
      const host = await mount(
        `${page(undefined, '', 'region="results"')}${REGION}<section id="other" aria-label="Other"></section>`,
        'artui-progress',
      );

      host.setAttribute('region', 'other');
      await flush();

      expect(document.getElementById('other')).toHaveAttribute('aria-busy', 'true');
    });
  });

  describe('completion', () => {
    it('announces the bar reaching its max', async () => {
      const host = await mount(page(), 'artui-progress');

      await setValue('8');

      expect(getAnnouncement(host)).toBe('Uploading files: complete');
    });

    it('announces an indeterminate bar that completes', async () => {
      const host = await mount(page('<progress id="bar" max="8"></progress>'), 'artui-progress');

      await setValue('8');

      expect(getAnnouncement(host)).toBe('Uploading files: complete');
    });

    it('announces complete-message, with {label} filled in', async () => {
      const host = await mount(page(undefined, '', 'complete-message="{label}: klaar"'), 'artui-progress');

      await setValue('8');

      expect(getAnnouncement(host)).toBe('Uploading files: klaar');
    });

    it('does not announce a step that does not complete it', async () => {
      const host = await mount(page(), 'artui-progress');

      await setValue('4');

      expect(getAnnouncement(host)).toBe('');
    });

    it('does not announce a bar that is complete on the page from the start', async () => {
      const host = await mount(page('<progress id="bar" max="8" value="8"></progress>'), 'artui-progress');
      await flush();

      expect(getAnnouncement(host)).toBe('');
    });

    it('announces once while the bar stays complete', async () => {
      const host = await mount(page(), 'artui-progress');
      await setValue('8');
      (host.shadowRoot?.querySelector('[role="status"]') as HTMLElement).textContent = '';

      getBar().setAttribute('data-x', '1');
      await flush();

      expect(getAnnouncement(host)).toBe('');
    });

    it('announces again when the bar runs and completes a second time', async () => {
      const host = await mount(page(), 'artui-progress');
      await setValue('8');
      (host.shadowRoot?.querySelector('[role="status"]') as HTMLElement).textContent = '';
      await setValue('0');

      await setValue('8');

      expect(getAnnouncement(host)).toBe('Uploading files: complete');
    });
  });

  describe('correct markup', () => {
    it('reports nothing for a bar named by a <label for>', async () => {
      const host = await mount(page(), 'artui-progress');

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('reports nothing for an indeterminate bar named by aria-label', async () => {
      const host = await mount('<artui-progress><progress aria-label="Loading results"></progress></artui-progress>', 'artui-progress');

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('reports nothing for a bar without max', async () => {
      const host = await mount(page('<progress id="bar" value="0.4"></progress>'), 'artui-progress');

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('does not warn about a region with a role and a name', async () => {
      await mount(`${page(undefined, '', 'region="results"')}${REGION}`, 'artui-progress');

      expect(warnSpy).not.toHaveBeenCalled();
    });
  });

  describe('misuse', () => {
    it('reports a host without a <progress>', async () => {
      const host = await mount('<artui-progress></artui-progress>', 'artui-progress');

      expect(host.getAttribute(ERROR)).toBe('Put one <progress> directly inside <artui-progress>.');
    });

    it('reports two bars', async () => {
      const host = await mount(page(undefined, '<progress aria-label="Second"></progress>'), 'artui-progress');

      expect(host.getAttribute(ERROR)).toBe('It wraps one progress bar. Give each <progress> its own <artui-progress>.');
    });

    it('reports a bar without a name', async () => {
      const host = await mount('<artui-progress><progress max="8" value="3"></progress></artui-progress>', 'artui-progress');

      expect(host.getAttribute(ERROR)).toBe(
        'The progress bar has no accessible name. Add a <label>, aria-label or aria-labelledby.',
      );
    });

    it('reports a <label> next to an aria-label', async () => {
      const host = await mount(page('<progress id="bar" aria-label="Upload"></progress>'), 'artui-progress');

      expect(host.getAttribute(ERROR)).toBe(
        'The progress bar has both a <label> and aria-label. Keep one: aria-label replaces the visible label for screen readers.',
      );
    });

    it('reports max of 0', async () => {
      const host = await mount(page('<progress id="bar" max="0" value="0"></progress>'), 'artui-progress');

      expect(host.getAttribute(ERROR)).toBe(
        'The progress bar has max="0". Use a number above 0: the browser replaces it with 1.',
      );
    });

    it('reports a max that is not a number', async () => {
      const host = await mount(page('<progress id="bar" max="lots" value="3"></progress>'), 'artui-progress');

      expect(host.getAttribute(ERROR)).toBe(
        'The progress bar has max="lots". Use a number above 0: the browser replaces it with 1.',
      );
    });

    it('reports a value above max', async () => {
      const host = await mount(page('<progress id="bar" max="8" value="12"></progress>'), 'artui-progress');

      expect(host.getAttribute(ERROR)).toBe(
        'The progress bar has value="12", outside 0 to 8. Keep value between 0 and max: the browser shows it as 8.',
      );
    });

    it('reports a negative value', async () => {
      const host = await mount(page('<progress id="bar" max="8" value="-1"></progress>'), 'artui-progress');

      expect(host.getAttribute(ERROR)).toBe(
        'The progress bar has value="-1", outside 0 to 8. Keep value between 0 and max: the browser shows it as 0.',
      );
    });

    it('reports a percentage on a bar without max', async () => {
      const host = await mount(page('<progress id="bar" value="40"></progress>'), 'artui-progress');

      expect(host.getAttribute(ERROR)).toBe(
        'The progress bar has value="40", outside 0 to 1. Keep value between 0 and max: the browser shows it as 1.',
      );
    });

    it('reports a value that is not a number', async () => {
      const host = await mount(page('<progress id="bar" max="8" value="half"></progress>'), 'artui-progress');

      expect(host.getAttribute(ERROR)).toBe(
        'The progress bar has value="half", which is not a number. Write a number, or leave value out while the progress is unknown.',
      );
    });

    it('reports aria-valuenow on the bar', async () => {
      const host = await mount(page('<progress id="bar" max="8" value="3" aria-valuenow="3"></progress>'), 'artui-progress');

      expect(host.getAttribute(ERROR)).toBe(
        'Remove aria-valuenow. The browser reads the value, minimum and maximum from value and max, and an ARIA copy that is not kept in step contradicts them.',
      );
    });

    it('reports a region that is not on the page', async () => {
      const host = await mount(page(undefined, '', 'region="results"'), 'artui-progress');

      expect(host.getAttribute(ERROR)).toBe(
        'It has region="results", but no element has that id. Use the id of the part of the page the progress loads.',
      );
    });

    it('warns about a region that is a plain <div>', async () => {
      await mount(`${page(undefined, '', 'region="results"')}<div id="results"></div>`, 'artui-progress');

      expect(warnSpy).toHaveBeenCalledWith(
        '[artui] <artui-progress> [WCAG 1.3.1]: The region "results" is a <div> without a role, so screen readers ignore its aria-busy and aria-describedby. Make it a named landmark, such as <section aria-label="Results">.',
      );
    });

    it('logs the problem with its WCAG criterion', async () => {
      await mount('<artui-progress><progress max="8" value="3"></progress></artui-progress>', 'artui-progress');

      expect(errorSpy).toHaveBeenCalledWith(
        '[artui] <artui-progress> [WCAG 4.1.2]: The progress bar has no accessible name. Add a <label>, aria-label or aria-labelledby.',
      );
    });

    it('clears the report once the markup is fixed', async () => {
      const host = await mount(page('<progress id="bar" max="8" value="12"></progress>'), 'artui-progress');

      await setValue('8');

      expect(host).not.toHaveAttribute(ERROR);
    });
  });
});

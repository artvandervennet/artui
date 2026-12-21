import { screen } from '@testing-library/dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { defineComponent, h, ref } from 'vue';

import Progress from '../../../components/progress/vue/progress.vue';
import { flush } from '../../helpers';
import { hydrateVue, mountVue } from '../../vue-helpers';

function getBar(): HTMLProgressElement {
  return document.querySelector('artui-progress > progress') as HTMLProgressElement;
}

function getHost(): HTMLElement {
  return document.querySelector('artui-progress') as HTMLElement;
}

/** A load the page finishes with the Finish button, or turns indeterminate with Wait. */
function createLoad(initial: number | null) {
  return defineComponent({
    setup() {
      const value = ref<number | null>(initial);
      return () => [
        h(Progress, { label: 'Loading results', value: value.value, max: 4, region: 'results' }),
        h('button', { type: 'button', onClick: () => (value.value = 4) }, 'Finish'),
        h('button', { type: 'button', onClick: () => (value.value = null) }, 'Wait'),
        h('section', { id: 'results', 'aria-label': 'Results' }),
      ];
    },
  });
}

async function press(name: string): Promise<void> {
  screen.getByRole('button', { name }).click();
  await flush();
}

describe('Progress (Vue)', () => {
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
      await mountVue(() => h(Progress, { label: 'Uploading files', value: 3, max: 8 }));

      expect(screen.getByRole('progressbar')).toBe(getBar());
    });

    it('names the bar after the label prop', async () => {
      await mountVue(() => h(Progress, { label: 'Uploading files', value: 3, max: 8 }));

      expect(screen.getByRole('progressbar')).toHaveAccessibleName('Uploading files');
    });

    it('names the bar with aria-label', async () => {
      await mountVue(() => h(Progress, { 'aria-label': 'Loading results' }));

      expect(screen.getByRole('progressbar')).toHaveAccessibleName('Loading results');
    });

    it('names the bar with aria-labelledby', async () => {
      await mountVue(() => [h('h2', { id: 'heading' }, 'Export'), h(Progress, { 'aria-labelledby': 'heading', value: 0.5 })]);

      expect(screen.getByRole('progressbar')).toHaveAccessibleName('Export');
    });

    it('sets the value', async () => {
      await mountVue(() => h(Progress, { label: 'Uploading files', value: 3, max: 8 }));

      expect(getBar()).toHaveAttribute('value', '3');
    });

    it('leaves value out while the progress is unknown', async () => {
      await mountVue(() => h(Progress, { label: 'Uploading files', value: null, max: 8 }));

      expect(getBar()).not.toHaveAttribute('value');
    });

    it('becomes indeterminate when the value goes', async () => {
      await mountVue(createLoad(1));

      await press('Wait');

      expect(getBar().matches(':indeterminate')).toBe(true);
    });

    it('becomes determinate when a value comes', async () => {
      await mountVue(createLoad(null));

      await press('Finish');

      expect(getBar().matches(':indeterminate')).toBe(false);
    });

    it('passes class to the bar', async () => {
      await mountVue(() => h(Progress, { label: 'Uploading files', value: 3, max: 8, class: 'wide' }));

      expect(getBar()).toHaveClass('wide');
    });

    it('reports nothing in development', async () => {
      await mountVue(() => h(Progress, { label: 'Uploading files', value: 3, max: 8, valueText: '3 of 8 files' }));

      expect(getHost()).not.toHaveAttribute('data-artui-error');
    });
  });

  describe('value text', () => {
    it('gives the bar the value text as aria-valuetext', async () => {
      await mountVue(() => h(Progress, { label: 'Uploading files', value: 3, max: 8, valueText: '3 of 8 files' }));

      expect(getBar()).toHaveAttribute('aria-valuetext', '3 of 8 files');
    });

    it('leaves aria-valuetext out for a text that only says the percentage', async () => {
      await mountVue(() => h(Progress, { label: 'Uploading files', value: 72, max: 100, valueText: '72%' }));

      expect(getBar()).not.toHaveAttribute('aria-valuetext');
    });
  });

  describe('the region it loads', () => {
    it('marks the region busy while the bar runs', async () => {
      await mountVue(createLoad(1));

      expect(document.getElementById('results')).toHaveAttribute('aria-busy', 'true');
    });

    it('frees the region when the bar completes', async () => {
      await mountVue(createLoad(1));

      await press('Finish');

      expect(document.getElementById('results')).not.toHaveAttribute('aria-busy');
    });

    it('announces the completion', async () => {
      await mountVue(createLoad(null));

      await press('Finish');

      expect(getHost().shadowRoot?.querySelector('[role="status"]')).toHaveTextContent('Loading results: complete');
    });
  });

  describe('server HTML', () => {
    it('hydrates without a Vue warning', async () => {
      const { warnings } = await hydrateVue(createLoad(1));

      expect(warnings).toEqual([]);
    });

    it('marks the region busy after hydration', async () => {
      await hydrateVue(createLoad(1));

      expect(document.getElementById('results')).toHaveAttribute('aria-busy', 'true');
    });
  });
});

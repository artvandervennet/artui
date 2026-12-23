import { screen } from '@testing-library/dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { defineComponent, h, ref } from 'vue';

import Meter from '../../../components/meter/vue/meter.vue';
import { flush } from '../../helpers';
import { hydrateVue, mountVue } from '../../vue-helpers';

function getMeter(): HTMLMeterElement {
  return document.querySelector('artui-meter > meter') as HTMLMeterElement;
}

function getHost(): HTMLElement {
  return document.querySelector('artui-meter') as HTMLElement;
}

const DISK = { label: 'Disk used', max: 100, low: 70, high: 90, optimum: 20 };

describe('Meter (Vue)', () => {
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
      await mountVue(() => h(Meter, { label: 'Disk used', value: 40, max: 100 }));

      expect(screen.getByRole('meter')).toBe(getMeter());
    });

    it('names the meter after the label prop', async () => {
      await mountVue(() => h(Meter, { label: 'Disk used', value: 40, max: 100 }));

      expect(screen.getByRole('meter')).toHaveAccessibleName('Disk used');
    });

    it('names the meter with aria-label', async () => {
      await mountVue(() => h(Meter, { 'aria-label': 'Battery', value: 0.6 }));

      expect(screen.getByRole('meter')).toHaveAccessibleName('Battery');
    });

    it('names the meter with aria-labelledby', async () => {
      await mountVue(() => [h('h2', { id: 'heading' }, 'Storage'), h(Meter, { 'aria-labelledby': 'heading', value: 0.4 })]);

      expect(screen.getByRole('meter')).toHaveAccessibleName('Storage');
    });

    it('passes the thresholds to the meter', async () => {
      await mountVue(() => h(Meter, { ...DISK, value: 40, valueText: '40 GB' }));

      expect(getMeter()).toHaveAttribute('high', '90');
    });

    it('follows a new value', async () => {
      const value = ref(40);
      await mountVue(defineComponent({ setup: () => () => h(Meter, { label: 'Disk used', value: value.value, max: 100 }) }));

      value.value = 50;
      await flush();

      expect(getMeter()).toHaveAttribute('value', '50');
    });

    it('passes class to the meter', async () => {
      await mountVue(() => h(Meter, { label: 'Disk used', value: 40, max: 100, class: 'wide' }));

      expect(getMeter()).toHaveClass('wide');
    });

    it('reports nothing in development for a worse value with a value text', async () => {
      await mountVue(() => h(Meter, { ...DISK, value: 95, valueText: '95 GB, full' }));

      expect(getHost()).not.toHaveAttribute('data-artui-error');
    });
  });

  describe('value text', () => {
    it('gives the meter the value text as aria-valuetext', async () => {
      await mountVue(() => h(Meter, { label: 'Disk used', value: 40, max: 100, valueText: '40 of 100 GB' }));

      expect(getMeter()).toHaveAttribute('aria-valuetext', '40 of 100 GB');
    });

    it('leaves aria-valuetext out for a text that only says the percentage', async () => {
      await mountVue(() => h(Meter, { label: 'Disk used', value: 40, max: 100, valueText: '40%' }));

      expect(getMeter()).not.toHaveAttribute('aria-valuetext');
    });
  });

  describe('server HTML', () => {
    it('hydrates without a Vue warning', async () => {
      const { warnings } = await hydrateVue(() => h(Meter, { ...DISK, value: 80, valueText: 'Almost full' }));

      expect(warnings).toEqual([]);
    });
  });
});

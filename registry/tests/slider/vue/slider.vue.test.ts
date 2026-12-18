import { fireEvent, screen } from '@testing-library/dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createSSRApp, defineComponent, h, ref } from 'vue';

import Slider from '../../../components/slider/vue/slider.vue';
import { flush } from '../../helpers';
import { hydrateVue, mountVue, renderVueToString } from '../../vue-helpers';

import type { ComponentPublicInstance } from 'vue';

function getThumb(name?: string): HTMLInputElement {
  if (name) return screen.getByRole('slider', { name }) as HTMLInputElement;
  return screen.getAllByRole('slider')[0] as HTMLInputElement;
}

function getThumbs(): HTMLInputElement[] {
  return screen.getAllByRole('slider') as HTMLInputElement[];
}

function getHost(): HTMLElement {
  return document.querySelector('artui-slider') as HTMLElement;
}

function getPart(name: string): HTMLElement {
  return getHost().shadowRoot?.querySelector(`[part~="${name}"]`) as HTMLElement;
}

/** What the browser does when the user moves a thumb by keyboard or pointer. */
function moveThumb(thumb: HTMLInputElement, value: string): void {
  fireEvent.input(thumb, { target: { value } });
}

function pressTrack(clientX: number): void {
  const rail = getPart('rail');
  vi.spyOn(rail, 'getBoundingClientRect').mockReturnValue({
    left: 0,
    right: 100,
    top: 0,
    bottom: 6,
    width: 100,
    height: 6,
  } as DOMRect);
  fireEvent.pointerDown(rail, { clientX, button: 0 });
}

const RANGE_THUMBS = [{ 'aria-label': 'Min' }, { 'aria-label': 'Max' }] as const;
const noop = (): void => {};

// h() does not infer the bound value's type the way a template does, so the
// listeners say it themselves.
const StatefulSingle = defineComponent(() => {
  const value = ref(30);
  return () =>
    h(Slider, {
      min: 0,
      max: 100,
      modelValue: value.value,
      'onUpdate:modelValue': (next) => (value.value = next as number),
      'aria-label': 'Vol',
    });
});

const StatefulRange = defineComponent(() => {
  const value = ref<readonly [number, number]>([20, 80]);
  return () =>
    h(Slider, {
      min: 0,
      max: 100,
      modelValue: value.value,
      'onUpdate:modelValue': (next) => (value.value = next as readonly [number, number]),
      'aria-label': 'Range',
      thumbs: RANGE_THUMBS,
    });
});

describe('Slider (Vue)', () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    errorSpy.mockRestore();
    vi.restoreAllMocks();
    document.body.innerHTML = '';
  });

  describe('single-thumb rendering', () => {
    it('renders a single slider', async () => {
      await mountVue(() => h(Slider, { min: 0, max: 100, defaultValue: 50, 'aria-label': 'Volume' }));

      expect(getThumbs()).toHaveLength(1);
    });

    it('renders the thumb as a native range input', async () => {
      await mountVue(() => h(Slider, { min: 0, max: 100, defaultValue: 50, 'aria-label': 'Volume' }));

      expect(getThumb()).toHaveAttribute('type', 'range');
    });

    it('sets min on the thumb', async () => {
      await mountVue(() => h(Slider, { min: 10, max: 90, defaultValue: 50, 'aria-label': 'Volume' }));

      expect(getThumb()).toHaveAttribute('min', '10');
    });

    it('sets max on the thumb', async () => {
      await mountVue(() => h(Slider, { min: 10, max: 90, defaultValue: 50, 'aria-label': 'Volume' }));

      expect(getThumb()).toHaveAttribute('max', '90');
    });

    it('sets the value from defaultValue', async () => {
      await mountVue(() => h(Slider, { min: 0, max: 100, defaultValue: 42, 'aria-label': 'Volume' }));

      expect(getThumb()).toHaveValue('42');
    });

    it('starts at min without a defaultValue', async () => {
      await mountVue(() => h(Slider, { min: 10, max: 100, 'aria-label': 'Volume' }));

      expect(getThumb()).toHaveValue('10');
    });

    it('defaults step to a hundredth of the range', async () => {
      await mountVue(() => h(Slider, { min: 0, max: 1000, 'aria-label': 'Volume' }));

      expect(getThumb()).toHaveAttribute('step', '10');
    });

    it('sets aria-orientation to horizontal by default', async () => {
      await mountVue(() => h(Slider, { min: 0, max: 100, 'aria-label': 'Volume' }));

      expect(getThumb()).toHaveAttribute('aria-orientation', 'horizontal');
    });

    it('sets aria-orientation to vertical when specified', async () => {
      await mountVue(() => h(Slider, { min: 0, max: 100, orientation: 'vertical', 'aria-label': 'Volume' }));

      expect(getThumb()).toHaveAttribute('aria-orientation', 'vertical');
    });

    it('sets aria-label from the prop', async () => {
      await mountVue(() => h(Slider, { min: 0, max: 100, 'aria-label': 'Brightness' }));

      expect(getThumb('Brightness')).toBeInTheDocument();
    });

    it('sets accessible name from aria-labelledby', async () => {
      await mountVue(() => [
        h('span', { id: 'lbl' }, 'Speed'),
        h(Slider, { min: 0, max: 100, 'aria-labelledby': 'lbl' }),
      ]);

      expect(getThumb('Speed')).toBeInTheDocument();
    });

    it('does not set aria-valuetext when formatValue is absent', async () => {
      await mountVue(() => h(Slider, { min: 0, max: 100, defaultValue: 50, 'aria-label': 'Volume' }));

      expect(getThumb()).not.toHaveAttribute('aria-valuetext');
    });

    it('wires aria-valuetext from formatValue', async () => {
      await mountVue(() =>
        h(Slider, {
          min: 0,
          max: 1000,
          step: 10,
          defaultValue: 250,
          'aria-label': 'Price',
          formatValue: (v) => `€${v}`,
        }),
      );

      expect(getThumb()).toHaveAttribute('aria-valuetext', '€250');
    });

    it('keeps aria-valuetext current after the user moves the thumb', async () => {
      await mountVue(() =>
        h(Slider, {
          min: 0,
          max: 1000,
          step: 10,
          defaultValue: 250,
          'aria-label': 'Price',
          formatValue: (v) => `€${v}`,
        }),
      );

      moveThumb(getThumb(), '260');
      await flush();

      expect(getThumb()).toHaveAttribute('aria-valuetext', '€260');
    });

    it('disables the thumb when disabled', async () => {
      await mountVue(() => h(Slider, { min: 0, max: 100, disabled: true, 'aria-label': 'Volume' }));

      expect(getThumb()).toBeDisabled();
    });

    it('leaves the thumb enabled when not disabled', async () => {
      await mountVue(() => h(Slider, { min: 0, max: 100, 'aria-label': 'Volume' }));

      expect(getThumb()).toBeEnabled();
    });

    it('renders the thumb inside an artui-slider element', async () => {
      const { container } = await mountVue(() => h(Slider, { min: 0, max: 100, 'aria-label': 'Volume' }));

      expect(container.firstElementChild?.localName).toBe('artui-slider');
    });

    it('adds class to the host', async () => {
      await mountVue(() => h(Slider, { min: 0, max: 100, 'aria-label': 'Volume', class: 'custom' }));

      expect(getHost()).toHaveClass('custom');
    });

    it('sets orientation=horizontal on the host', async () => {
      await mountVue(() => h(Slider, { min: 0, max: 100, 'aria-label': 'Volume' }));

      expect(getHost()).toHaveAttribute('orientation', 'horizontal');
    });

    it('sets orientation=vertical on the host when vertical', async () => {
      await mountVue(() => h(Slider, { min: 0, max: 100, orientation: 'vertical', 'aria-label': 'Volume' }));

      expect(getHost()).toHaveAttribute('orientation', 'vertical');
    });

    it('mounts without a Vue warning', async () => {
      const { warnings } = await mountVue(() =>
        h(Slider, { min: 0, max: 100, defaultValue: 50, 'aria-label': 'Volume' }),
      );

      expect(warnings).toEqual([]);
    });
  });

  describe('range slider rendering', () => {
    it('renders two sliders', async () => {
      await mountVue(() => h(Slider, { min: 0, max: 100, 'aria-label': 'Price range', thumbs: RANGE_THUMBS }));

      expect(getThumbs()).toHaveLength(2);
    });

    it('wraps in role=group', async () => {
      await mountVue(() => h(Slider, { min: 0, max: 100, 'aria-label': 'Price range', thumbs: RANGE_THUMBS }));

      expect(screen.getByRole('group')).toBeInTheDocument();
    });

    it('sets aria-label on the group', async () => {
      await mountVue(() => h(Slider, { min: 0, max: 100, 'aria-label': 'Price range', thumbs: RANGE_THUMBS }));

      expect(screen.getByRole('group', { name: 'Price range' })).toBeInTheDocument();
    });

    it('names the first thumb', async () => {
      await mountVue(() =>
        h(Slider, {
          min: 0,
          max: 100,
          'aria-label': 'Range',
          thumbs: [{ 'aria-label': 'Minimum price' }, { 'aria-label': 'Maximum price' }],
        }),
      );

      expect(getThumb('Minimum price')).toBeInTheDocument();
    });

    it('names the second thumb', async () => {
      await mountVue(() =>
        h(Slider, {
          min: 0,
          max: 100,
          'aria-label': 'Range',
          thumbs: [{ 'aria-label': 'Minimum price' }, { 'aria-label': 'Maximum price' }],
        }),
      );

      expect(getThumb('Maximum price')).toBeInTheDocument();
    });

    it('names a thumb from its children', async () => {
      await mountVue(() =>
        h(Slider, {
          min: 0,
          max: 100,
          'aria-label': 'Date range',
          thumbs: [{ children: 'Start date' }, { children: 'End date' }],
        }),
      );

      expect(getThumb('Start date')).toBeInTheDocument();
    });

    it('starts at [min, max] without a defaultValue', async () => {
      await mountVue(() => h(Slider, { min: 0, max: 100, 'aria-label': 'Range', thumbs: RANGE_THUMBS }));

      expect(getThumb('Max')).toHaveValue('100');
    });

    it('sets the first thumb value from defaultValue', async () => {
      await mountVue(() =>
        h(Slider, { min: 0, max: 100, defaultValue: [20, 80], 'aria-label': 'Range', thumbs: RANGE_THUMBS }),
      );

      expect(getThumb('Min')).toHaveValue('20');
    });

    it('sets the second thumb value from defaultValue', async () => {
      await mountVue(() =>
        h(Slider, { min: 0, max: 100, defaultValue: [20, 80], 'aria-label': 'Range', thumbs: RANGE_THUMBS }),
      );

      expect(getThumb('Max')).toHaveValue('80');
    });

    it('leaves the thumbs to the native min and max', async () => {
      await mountVue(() =>
        h(Slider, { min: 0, max: 100, defaultValue: [20, 80], 'aria-label': 'Range', thumbs: RANGE_THUMBS }),
      );

      expect(getThumb('Min')).not.toHaveAttribute('aria-valuemax');
    });

    it('wires aria-valuetext on the first thumb from thumb-level formatValue', async () => {
      await mountVue(() =>
        h(Slider, {
          min: 0,
          max: 100,
          defaultValue: [10, 90],
          'aria-label': 'Range',
          thumbs: [
            { 'aria-label': 'Min', formatValue: (v) => `$${v}` },
            { 'aria-label': 'Max', formatValue: (v) => `$${v}` },
          ],
        }),
      );

      expect(getThumb('Min')).toHaveAttribute('aria-valuetext', '$10');
    });

    it('wires aria-valuetext on the second thumb from thumb-level formatValue', async () => {
      await mountVue(() =>
        h(Slider, {
          min: 0,
          max: 100,
          defaultValue: [10, 90],
          'aria-label': 'Range',
          thumbs: [
            { 'aria-label': 'Min', formatValue: (v) => `$${v}` },
            { 'aria-label': 'Max', formatValue: (v) => `$${v}` },
          ],
        }),
      );

      expect(getThumb('Max')).toHaveAttribute('aria-valuetext', '$90');
    });

    it('wires aria-valuetext on the first thumb from root formatValue', async () => {
      await mountVue(() =>
        h(Slider, {
          min: 0,
          max: 100,
          defaultValue: [10, 90],
          'aria-label': 'Range',
          formatValue: (v) => `${v}%`,
          thumbs: RANGE_THUMBS,
        }),
      );

      expect(getThumb('Min')).toHaveAttribute('aria-valuetext', '10%');
    });

    it('wires aria-valuetext on the second thumb from root formatValue', async () => {
      await mountVue(() =>
        h(Slider, {
          min: 0,
          max: 100,
          defaultValue: [10, 90],
          'aria-label': 'Range',
          formatValue: (v) => `${v}%`,
          thumbs: RANGE_THUMBS,
        }),
      );

      expect(getThumb('Max')).toHaveAttribute('aria-valuetext', '90%');
    });

    it('renders the first thumb first in the DOM', async () => {
      await mountVue(() =>
        h(Slider, {
          min: 0,
          max: 100,
          defaultValue: [20, 80],
          'aria-label': 'Range',
          thumbs: [{ 'aria-label': 'First' }, { 'aria-label': 'Second' }],
        }),
      );

      expect(getThumbs()[0]).toHaveAttribute('aria-label', 'First');
    });

    it('renders the second thumb second in the DOM', async () => {
      await mountVue(() =>
        h(Slider, {
          min: 0,
          max: 100,
          defaultValue: [20, 80],
          'aria-label': 'Range',
          thumbs: [{ 'aria-label': 'First' }, { 'aria-label': 'Second' }],
        }),
      );

      expect(getThumbs()[1]).toHaveAttribute('aria-label', 'Second');
    });
  });

  // Arrow keys, Home and End are the browser's own range input behaviour
  // (jsdom has none); PageUp/PageDown with largeStep is the element's.
  describe('single-thumb keyboard', () => {
    it('renders step so the arrow keys move by it', async () => {
      await mountVue(() => h(Slider, { min: 0, max: 100, step: 5, defaultValue: 50, 'aria-label': 'Vol' }));

      expect(getThumb()).toHaveAttribute('step', '5');
    });

    it('PageUp increases value by largeStep', async () => {
      await mountVue(() =>
        h(Slider, { min: 0, max: 100, step: 1, largeStep: 20, defaultValue: 50, 'aria-label': 'Vol' }),
      );

      fireEvent.keyDown(getThumb(), { key: 'PageUp' });

      expect(getThumb()).toHaveValue('70');
    });

    it('PageDown decreases value by largeStep', async () => {
      await mountVue(() =>
        h(Slider, { min: 0, max: 100, step: 1, largeStep: 20, defaultValue: 50, 'aria-label': 'Vol' }),
      );

      fireEvent.keyDown(getThumb(), { key: 'PageDown' });

      expect(getThumb()).toHaveValue('30');
    });

    it('PageUp does not exceed max', async () => {
      await mountVue(() =>
        h(Slider, { min: 0, max: 100, step: 10, largeStep: 20, defaultValue: 100, 'aria-label': 'Vol' }),
      );

      fireEvent.keyDown(getThumb(), { key: 'PageUp' });

      expect(getThumb()).toHaveValue('100');
    });

    it('PageDown does not go below min', async () => {
      await mountVue(() =>
        h(Slider, { min: 0, max: 100, step: 10, largeStep: 20, defaultValue: 0, 'aria-label': 'Vol' }),
      );

      fireEvent.keyDown(getThumb(), { key: 'PageDown' });

      expect(getThumb()).toHaveValue('0');
    });

    it('does not respond to keys when disabled', async () => {
      await mountVue(() =>
        h(Slider, { min: 0, max: 100, largeStep: 20, defaultValue: 50, disabled: true, 'aria-label': 'Vol' }),
      );

      fireEvent.keyDown(getThumb(), { key: 'PageUp' });

      expect(getThumb()).toHaveValue('50');
    });

    it('emits update:modelValue with the value the user moved to', async () => {
      const handler = vi.fn();
      await mountVue(() =>
        h(Slider, {
          min: 0,
          max: 100,
          step: 5,
          defaultValue: 50,
          'aria-label': 'Vol',
          'onUpdate:modelValue': handler,
        }),
      );

      moveThumb(getThumb(), '55');

      expect(handler).toHaveBeenCalledWith(55);
    });

    it('emits update:modelValue after PageUp', async () => {
      const handler = vi.fn();
      await mountVue(() =>
        h(Slider, {
          min: 0,
          max: 100,
          largeStep: 20,
          defaultValue: 50,
          'aria-label': 'Vol',
          'onUpdate:modelValue': handler,
        }),
      );

      fireEvent.keyDown(getThumb(), { key: 'PageUp' });

      expect(handler).toHaveBeenCalledWith(70);
    });
  });

  describe('range slider keyboard', () => {
    it('emits update:modelValue with a pair when the lower thumb moves', async () => {
      const handler = vi.fn();
      await mountVue(() =>
        h(Slider, {
          min: 0,
          max: 100,
          step: 5,
          defaultValue: [20, 80],
          'aria-label': 'Range',
          thumbs: RANGE_THUMBS,
          'onUpdate:modelValue': handler,
        }),
      );

      moveThumb(getThumb('Min'), '25');

      expect(handler).toHaveBeenCalledWith([25, 80]);
    });

    it('emits update:modelValue with a pair when the upper thumb moves', async () => {
      const handler = vi.fn();
      await mountVue(() =>
        h(Slider, {
          min: 0,
          max: 100,
          step: 5,
          defaultValue: [20, 80],
          'aria-label': 'Range',
          thumbs: RANGE_THUMBS,
          'onUpdate:modelValue': handler,
        }),
      );

      moveThumb(getThumb('Max'), '75');

      expect(handler).toHaveBeenCalledWith([20, 75]);
    });
  });

  describe('thumbs meeting', () => {
    it('stops the lower thumb at the upper thumb', async () => {
      await mountVue(() =>
        h(Slider, { min: 0, max: 100, defaultValue: [20, 50], 'aria-label': 'Range', thumbs: RANGE_THUMBS }),
      );

      moveThumb(getThumb('Min'), '60');

      expect(getThumb('Min')).toHaveValue('50');
    });

    it('stops the upper thumb at the lower thumb', async () => {
      await mountVue(() =>
        h(Slider, { min: 0, max: 100, defaultValue: [50, 80], 'aria-label': 'Range', thumbs: RANGE_THUMBS }),
      );

      moveThumb(getThumb('Max'), '40');

      expect(getThumb('Max')).toHaveValue('50');
    });

    it('keeps a lower thumb at equal values from passing the upper one', async () => {
      await mountVue(() =>
        h(Slider, { min: 0, max: 100, defaultValue: [50, 50], 'aria-label': 'Range', thumbs: RANGE_THUMBS }),
      );

      moveThumb(getThumb('Min'), '51');

      expect(getThumb('Min')).toHaveValue('50');
    });

    it('stops PageUp on the lower thumb at the upper thumb', async () => {
      await mountVue(() =>
        h(Slider, {
          min: 0,
          max: 100,
          step: 1,
          largeStep: 10,
          defaultValue: [10, 15],
          'aria-label': 'Range',
          thumbs: RANGE_THUMBS,
        }),
      );

      fireEvent.keyDown(getThumb('Min'), { key: 'PageUp' });

      expect(getThumb('Min')).toHaveValue('15');
    });

    it('stops the upper thumb moved to the minimum at the lower thumb', async () => {
      await mountVue(() =>
        h(Slider, { min: 0, max: 100, defaultValue: [30, 80], 'aria-label': 'Range', thumbs: RANGE_THUMBS }),
      );

      moveThumb(getThumb('Max'), '0');

      expect(getThumb('Max')).toHaveValue('30');
    });

    it('stops the lower thumb moved to the maximum at the upper thumb', async () => {
      await mountVue(() =>
        h(Slider, { min: 0, max: 100, defaultValue: [20, 70], 'aria-label': 'Range', thumbs: RANGE_THUMBS }),
      );

      moveThumb(getThumb('Min'), '100');

      expect(getThumb('Min')).toHaveValue('70');
    });

    it('leaves the upper thumb alone when the lower thumb does not reach it', async () => {
      await mountVue(() =>
        h(Slider, { min: 0, max: 100, defaultValue: [10, 80], 'aria-label': 'Range', thumbs: RANGE_THUMBS }),
      );

      moveThumb(getThumb('Min'), '15');

      expect(getThumb('Max')).toHaveValue('80');
    });

    it('emits update:modelValue with both thumbs in order after a hand-over', async () => {
      const handler = vi.fn();
      await mountVue(() =>
        h(Slider, {
          min: 0,
          max: 100,
          defaultValue: [40, 50],
          'aria-label': 'Range',
          thumbs: RANGE_THUMBS,
          'onUpdate:modelValue': handler,
        }),
      );

      moveThumb(getThumb('Min'), '60');

      expect(handler).toHaveBeenLastCalledWith([50, 60]);
    });
  });

  describe('bound single-thumb', () => {
    it('reflects the bound value on the thumb', async () => {
      await mountVue(() => h(Slider, { min: 0, max: 100, modelValue: 30, 'aria-label': 'Vol', 'onUpdate:modelValue': noop }));

      expect(getThumb()).toHaveValue('30');
    });

    it('keeps the bound value while the parent does not update it', async () => {
      await mountVue(() =>
        h(Slider, { min: 0, max: 100, modelValue: 30, step: 5, 'aria-label': 'Vol', 'onUpdate:modelValue': noop }),
      );

      moveThumb(getThumb(), '35');
      await flush();

      expect(getThumb()).toHaveValue('30');
    });

    it('emits update:modelValue with the new value', async () => {
      const handler = vi.fn();
      await mountVue(() =>
        h(Slider, { min: 0, max: 100, modelValue: 30, step: 5, 'aria-label': 'Vol', 'onUpdate:modelValue': handler }),
      );

      moveThumb(getThumb(), '35');

      expect(handler).toHaveBeenCalledWith(35);
    });

    it('follows the new value once the parent passes it', async () => {
      const value = ref(30);
      await mountVue(() =>
        h(Slider, { min: 0, max: 100, modelValue: value.value, step: 5, 'aria-label': 'Vol', 'onUpdate:modelValue': noop }),
      );
      moveThumb(getThumb(), '35');

      value.value = 35;
      await flush();

      expect(getThumb()).toHaveValue('35');
    });
  });

  // Vue renders the parent's answer a microtask after the event, where React
  // flushes it synchronously: the tests wait for it.
  describe('bound to a parent ref', () => {
    it('keeps the new single value the parent stores', async () => {
      await mountVue(StatefulSingle);

      moveThumb(getThumb(), '35');
      await flush();

      expect(getThumb()).toHaveValue('35');
    });

    it('keeps the new range value the parent stores', async () => {
      await mountVue(StatefulRange);

      moveThumb(getThumb('Max'), '70');
      await flush();

      expect(getThumb('Max')).toHaveValue('70');
    });
  });

  describe('unbound single-thumb', () => {
    it('initializes from defaultValue', async () => {
      await mountVue(() => h(Slider, { min: 0, max: 100, defaultValue: 42, 'aria-label': 'Vol' }));

      expect(getThumb()).toHaveValue('42');
    });

    it('keeps the value the user moved to without external state', async () => {
      await mountVue(() => h(Slider, { min: 0, max: 100, step: 10, defaultValue: 50, 'aria-label': 'Vol' }));

      moveThumb(getThumb(), '60');
      await flush();

      expect(getThumb()).toHaveValue('60');
    });
  });

  describe('bound range', () => {
    it('reflects the bound lower value', async () => {
      await mountVue(() =>
        h(Slider, {
          min: 0,
          max: 100,
          modelValue: [15, 85],
          'aria-label': 'Range',
          thumbs: RANGE_THUMBS,
          'onUpdate:modelValue': noop,
        }),
      );

      expect(getThumb('Min')).toHaveValue('15');
    });

    it('reflects the bound upper value', async () => {
      await mountVue(() =>
        h(Slider, {
          min: 0,
          max: 100,
          modelValue: [15, 85],
          'aria-label': 'Range',
          thumbs: RANGE_THUMBS,
          'onUpdate:modelValue': noop,
        }),
      );

      expect(getThumb('Max')).toHaveValue('85');
    });

    it('emits update:modelValue with the new pair', async () => {
      const handler = vi.fn();
      await mountVue(() =>
        h(Slider, {
          min: 0,
          max: 100,
          step: 5,
          modelValue: [20, 80],
          'aria-label': 'Range',
          thumbs: RANGE_THUMBS,
          'onUpdate:modelValue': handler,
        }),
      );

      moveThumb(getThumb('Min'), '25');

      expect(handler).toHaveBeenCalledWith([25, 80]);
    });

    it('keeps the bound pair while the parent does not update it', async () => {
      await mountVue(() =>
        h(Slider, {
          min: 0,
          max: 100,
          step: 5,
          modelValue: [20, 80],
          'aria-label': 'Range',
          thumbs: RANGE_THUMBS,
          'onUpdate:modelValue': noop,
        }),
      );

      moveThumb(getThumb('Min'), '25');
      await flush();

      expect(getThumb('Min')).toHaveValue('20');
    });
  });

  // A single thumb's track is the native input's own; a press on the bare
  // track of a range moves the nearest thumb.
  describe('pointer interactions', () => {
    it('pressing the range track emits update:modelValue for the nearest thumb', async () => {
      const handler = vi.fn();
      await mountVue(() =>
        h(Slider, {
          min: 0,
          max: 100,
          defaultValue: [20, 60],
          'aria-label': 'Range',
          thumbs: RANGE_THUMBS,
          'onUpdate:modelValue': handler,
        }),
      );

      pressTrack(70);

      expect(handler).toHaveBeenCalledWith([20, 70]);
    });

    it('does not respond to a track press when disabled', async () => {
      const handler = vi.fn();
      await mountVue(() =>
        h(Slider, {
          min: 0,
          max: 100,
          defaultValue: [20, 60],
          disabled: true,
          'aria-label': 'Range',
          thumbs: RANGE_THUMBS,
          'onUpdate:modelValue': handler,
        }),
      );

      pressTrack(70);

      expect(handler).not.toHaveBeenCalled();
    });
  });

  // The element marks the host with data-artui-error and logs
  // `[artui] <artui-slider> [WCAG x]: message` once.
  describe('invalid step guard', () => {
    it('marks the host when step=0', async () => {
      await mountVue(() => h(Slider, { min: 0, max: 100, step: 0, defaultValue: 50, 'aria-label': 'Vol' }));

      expect(getHost()).toHaveAttribute('data-artui-error');
    });

    it('logs the invalid step when step=0', async () => {
      await mountVue(() => h(Slider, { min: 0, max: 100, step: 0, defaultValue: 50, 'aria-label': 'Vol' }));

      expect(errorSpy).toHaveBeenCalledWith(
        '[artui] <artui-slider> [WCAG 2.1.1]: step="0" is invalid. Use a number above 0 and at most max - min (100), or "any".',
      );
    });

    it('marks the host when step exceeds range', async () => {
      await mountVue(() => h(Slider, { min: 0, max: 100, step: 200, defaultValue: 50, 'aria-label': 'Vol' }));

      expect(getHost()).toHaveAttribute('data-artui-error');
    });

    it('does not mark the host when step is valid', async () => {
      await mountVue(() => h(Slider, { min: 0, max: 100, step: 5, 'aria-label': 'Vol' }));

      expect(getHost()).not.toHaveAttribute('data-artui-error');
    });
  });

  describe('value out of range guard', () => {
    it('marks the host when the bound value > max', async () => {
      await mountVue(() => h(Slider, { min: 0, max: 100, modelValue: 150, 'aria-label': 'Vol', 'onUpdate:modelValue': noop }));

      expect(getHost()).toHaveAttribute('data-artui-error');
    });

    it('logs the out-of-range value when the bound value > max', async () => {
      await mountVue(() => h(Slider, { min: 0, max: 100, modelValue: 150, 'aria-label': 'Vol', 'onUpdate:modelValue': noop }));

      expect(errorSpy).toHaveBeenCalledWith(
        '[artui] <artui-slider> [WCAG 4.1.2]: The value 150 is outside min 0 and max 100. Use a value in that range.',
      );
    });

    it('marks the host when the bound value < min', async () => {
      await mountVue(() => h(Slider, { min: 10, max: 100, modelValue: 5, 'aria-label': 'Vol', 'onUpdate:modelValue': noop }));

      expect(getHost()).toHaveAttribute('data-artui-error');
    });

    it('marks the host when defaultValue > max', async () => {
      await mountVue(() => h(Slider, { min: 0, max: 100, defaultValue: 120, 'aria-label': 'Vol' }));

      expect(getHost()).toHaveAttribute('data-artui-error');
    });

    it('logs the out-of-range value when defaultValue > max', async () => {
      await mountVue(() => h(Slider, { min: 0, max: 100, defaultValue: 120, 'aria-label': 'Vol' }));

      expect(errorSpy).toHaveBeenCalledWith(
        '[artui] <artui-slider> [WCAG 4.1.2]: The value 120 is outside min 0 and max 100. Use a value in that range.',
      );
    });

    it('marks the host when defaultValue < min', async () => {
      await mountVue(() => h(Slider, { min: 10, max: 100, defaultValue: 5, 'aria-label': 'Vol' }));

      expect(getHost()).toHaveAttribute('data-artui-error');
    });

    it('does not mark the host when the bound value is in range', async () => {
      await mountVue(() => h(Slider, { min: 0, max: 100, modelValue: 50, 'aria-label': 'Vol', 'onUpdate:modelValue': noop }));

      expect(getHost()).not.toHaveAttribute('data-artui-error');
    });

    it('clamps an out-of-range value silently in the rendered thumb', async () => {
      await mountVue(() => h(Slider, { min: 0, max: 100, modelValue: 150, 'aria-label': 'Vol', 'onUpdate:modelValue': noop }));

      expect(getThumb()).toHaveValue('100');
    });

    it('announces the clamped value of an out-of-range value', async () => {
      await mountVue(() =>
        h(Slider, {
          min: 0,
          max: 100,
          modelValue: 150,
          'aria-label': 'Vol',
          formatValue: (v) => `€${v}`,
          'onUpdate:modelValue': noop,
        }),
      );

      expect(getThumb()).toHaveAttribute('aria-valuetext', '€100');
    });

    it('announces the value snapped to the step', async () => {
      await mountVue(() =>
        h(Slider, { min: 0, max: 100, step: 5, defaultValue: 52, 'aria-label': 'Vol', formatValue: (v) => `€${v}` }),
      );

      expect(getThumb()).toHaveAttribute('aria-valuetext', '€50');
    });

    it('marks the host when the bound range value[0] < min', async () => {
      await mountVue(() =>
        h(Slider, {
          min: 10,
          max: 100,
          modelValue: [5, 80],
          'aria-label': 'Range',
          thumbs: RANGE_THUMBS,
          'onUpdate:modelValue': noop,
        }),
      );

      expect(getHost()).toHaveAttribute('data-artui-error');
    });

    it('logs the out-of-range value when the bound range value[0] < min', async () => {
      await mountVue(() =>
        h(Slider, {
          min: 10,
          max: 100,
          modelValue: [5, 80],
          'aria-label': 'Range',
          thumbs: RANGE_THUMBS,
          'onUpdate:modelValue': noop,
        }),
      );

      expect(errorSpy).toHaveBeenCalledWith(
        '[artui] <artui-slider> [WCAG 4.1.2]: The value 5 is outside min 10 and max 100. Use a value in that range.',
      );
    });

    it('marks the host when range defaultValue[1] > max', async () => {
      await mountVue(() =>
        h(Slider, { min: 0, max: 100, defaultValue: [20, 120], 'aria-label': 'Range', thumbs: RANGE_THUMBS }),
      );

      expect(getHost()).toHaveAttribute('data-artui-error');
    });

    it('logs the out-of-range value when range defaultValue[1] > max', async () => {
      await mountVue(() =>
        h(Slider, { min: 0, max: 100, defaultValue: [20, 120], 'aria-label': 'Range', thumbs: RANGE_THUMBS }),
      );

      expect(errorSpy).toHaveBeenCalledWith(
        '[artui] <artui-slider> [WCAG 4.1.2]: The value 120 is outside min 0 and max 100. Use a value in that range.',
      );
    });
  });

  describe('range without group name guard', () => {
    it('marks the host when a range slider has no aria-label or aria-labelledby', async () => {
      await mountVue(() => h(Slider, { min: 0, max: 100, thumbs: RANGE_THUMBS }));

      expect(getHost()).toHaveAttribute('data-artui-error');
    });

    it('logs the missing group name', async () => {
      await mountVue(() => h(Slider, { min: 0, max: 100, thumbs: RANGE_THUMBS }));

      expect(errorSpy).toHaveBeenCalledWith(
        '[artui] <artui-slider> [WCAG 1.3.1]: The <artui-slider> that groups the two range inputs has no accessible name. Add aria-label or aria-labelledby.',
      );
    });

    it('logs an aria-labelledby that points to a nonexistent element', async () => {
      await mountVue(() => h(Slider, { min: 0, max: 100, 'aria-labelledby': 'does-not-exist', thumbs: RANGE_THUMBS }));

      expect(errorSpy).toHaveBeenCalledWith(
        '[artui] <artui-slider> [WCAG 1.3.1]: The <artui-slider> that groups the two range inputs has aria-labelledby="does-not-exist", but no element has that id. Use the id of the element that holds its name.',
      );
    });

    it('does not mark the host when aria-label is set', async () => {
      await mountVue(() => h(Slider, { min: 0, max: 100, 'aria-label': 'Range', thumbs: RANGE_THUMBS }));

      expect(getHost()).not.toHaveAttribute('data-artui-error');
    });

    it('does not mark the host when aria-labelledby resolves to an existing element', async () => {
      await mountVue(() => [
        h('span', { id: 'range-lbl' }, 'Price range'),
        h(Slider, { min: 0, max: 100, 'aria-labelledby': 'range-lbl', thumbs: RANGE_THUMBS }),
      ]);

      expect(getHost()).not.toHaveAttribute('data-artui-error');
    });
  });

  describe('thumb without name guard', () => {
    it('marks the host when a thumb has no accessible name (JS bypass)', async () => {
      await mountVue(() =>
        h(Slider, { min: 0, max: 100, 'aria-label': 'Range', thumbs: [{} as never, { 'aria-label': 'Max' }] }),
      );

      expect(getHost()).toHaveAttribute('data-artui-error');
    });

    it('logs the unnamed thumb', async () => {
      await mountVue(() =>
        h(Slider, { min: 0, max: 100, 'aria-label': 'Range', thumbs: [{} as never, { 'aria-label': 'Max' }] }),
      );

      expect(errorSpy).toHaveBeenCalledWith(
        '[artui] <artui-slider> [WCAG 4.1.2]: The first range input has no accessible name. Add a <label>, aria-label or aria-labelledby.',
      );
    });

    it('does not mark the host when both thumbs have names', async () => {
      await mountVue(() => h(Slider, { min: 0, max: 100, 'aria-label': 'Range', thumbs: RANGE_THUMBS }));

      expect(getHost()).not.toHaveAttribute('data-artui-error');
    });
  });

  describe('value count mismatch guard', () => {
    it('marks the host when the bound range value has the wrong length', async () => {
      await mountVue(() =>
        h(Slider, {
          min: 0,
          max: 100,
          'aria-label': 'Range',
          modelValue: [10, 50, 90] as never,
          thumbs: RANGE_THUMBS,
          'onUpdate:modelValue': noop,
        }),
      );

      expect(getHost()).toHaveAttribute('data-artui-error');
    });

    it('logs the wrong count', async () => {
      await mountVue(() =>
        h(Slider, {
          min: 0,
          max: 100,
          'aria-label': 'Range',
          modelValue: [10, 50, 90] as never,
          thumbs: RANGE_THUMBS,
          'onUpdate:modelValue': noop,
        }),
      );

      expect(errorSpy).toHaveBeenCalledWith(
        '[artui] <artui-slider> [WCAG 4.1.2]: value="10 50 90" needs two numbers separated by a space, one per range input.',
      );
    });
  });

  // Drawn in the element's shadow root.
  describe('showValues', () => {
    it('renders min bound text when showValues is true', async () => {
      await mountVue(() => h(Slider, { min: 10, max: 90, defaultValue: 50, 'aria-label': 'Vol', showValues: true }));

      expect(getPart('min-label')).toHaveTextContent('10');
    });

    it('renders max bound text when showValues is true', async () => {
      await mountVue(() => h(Slider, { min: 10, max: 90, defaultValue: 50, 'aria-label': 'Vol', showValues: true }));

      expect(getPart('max-label')).toHaveTextContent('90');
    });

    it('renders the current thumb value text when showValues is true (single mode)', async () => {
      await mountVue(() => h(Slider, { min: 0, max: 100, defaultValue: 42, 'aria-label': 'Vol', showValues: true }));

      expect(getPart('value-end')).toHaveTextContent('42');
    });

    it('formats min bound through formatValue when showValues is true', async () => {
      await mountVue(() =>
        h(Slider, {
          min: 0,
          max: 1000,
          defaultValue: 250,
          'aria-label': 'Price',
          showValues: true,
          formatValue: (v) => `€${v}`,
        }),
      );

      expect(getPart('min-label')).toHaveTextContent('€0');
    });

    it('formats max bound through formatValue when showValues is true', async () => {
      await mountVue(() =>
        h(Slider, {
          min: 0,
          max: 1000,
          defaultValue: 250,
          'aria-label': 'Price',
          showValues: true,
          formatValue: (v) => `€${v}`,
        }),
      );

      expect(getPart('max-label')).toHaveTextContent('€1000');
    });

    it('formats thumb value through formatValue when showValues is true', async () => {
      await mountVue(() =>
        h(Slider, {
          min: 0,
          max: 1000,
          defaultValue: 250,
          'aria-label': 'Price',
          showValues: true,
          formatValue: (v) => `€${v}`,
        }),
      );

      expect(getPart('value-end')).toHaveTextContent('€250');
    });

    it('min bound element is aria-hidden', async () => {
      await mountVue(() => h(Slider, { min: 0, max: 100, defaultValue: 50, 'aria-label': 'Vol', showValues: true }));

      expect(getPart('min-label')).toHaveAttribute('aria-hidden', 'true');
    });

    it('max bound element is aria-hidden', async () => {
      await mountVue(() => h(Slider, { min: 0, max: 100, defaultValue: 50, 'aria-label': 'Vol', showValues: true }));

      expect(getPart('max-label')).toHaveAttribute('aria-hidden', 'true');
    });

    it('thumb value element is aria-hidden', async () => {
      await mountVue(() => h(Slider, { min: 0, max: 100, defaultValue: 50, 'aria-label': 'Vol', showValues: true }));

      expect(getPart('value-end')).toHaveAttribute('aria-hidden', 'true');
    });

    it('does not show the min bound when showValues is false', async () => {
      await mountVue(() => h(Slider, { min: 10, max: 90, defaultValue: 50, 'aria-label': 'Vol' }));

      expect(getPart('min-label')).not.toBeVisible();
    });

    it('does not show the max bound when showValues is false', async () => {
      await mountVue(() => h(Slider, { min: 10, max: 90, defaultValue: 50, 'aria-label': 'Vol' }));

      expect(getPart('max-label')).not.toBeVisible();
    });

    it('does not show the thumb value when showValues is false', async () => {
      await mountVue(() => h(Slider, { min: 0, max: 100, defaultValue: 42, 'aria-label': 'Vol' }));

      expect(getPart('value-end')).not.toBeVisible();
    });

    it('thumb value updates when the value changes', async () => {
      await mountVue(() =>
        h(Slider, { min: 0, max: 100, step: 10, defaultValue: 50, 'aria-label': 'Vol', showValues: true }),
      );

      moveThumb(getThumb(), '60');

      expect(getPart('value-end')).toHaveTextContent('60');
    });

    it('formatted thumb value updates when the value changes', async () => {
      await mountVue(() =>
        h(Slider, {
          min: 0,
          max: 1000,
          step: 10,
          defaultValue: 250,
          'aria-label': 'Price',
          showValues: true,
          formatValue: (v) => `€${v}`,
        }),
      );

      moveThumb(getThumb(), '260');
      await flush();

      expect(getPart('value-end')).toHaveTextContent('€260');
    });

    it('renders a value for the first thumb in range mode', async () => {
      await mountVue(() =>
        h(Slider, {
          min: 0,
          max: 100,
          defaultValue: [20, 80],
          'aria-label': 'Range',
          showValues: true,
          thumbs: RANGE_THUMBS,
        }),
      );

      expect(getPart('value-start')).toHaveTextContent('20');
    });

    it('renders a value for the second thumb in range mode', async () => {
      await mountVue(() =>
        h(Slider, {
          min: 0,
          max: 100,
          defaultValue: [20, 80],
          'aria-label': 'Range',
          showValues: true,
          thumbs: RANGE_THUMBS,
        }),
      );

      expect(getPart('value-end')).toHaveTextContent('80');
    });

    it('adds show-values to the host when showValues is true', async () => {
      await mountVue(() => h(Slider, { min: 0, max: 100, defaultValue: 50, 'aria-label': 'Vol', showValues: true }));

      expect(getHost()).toHaveAttribute('show-values');
    });

    it('does not add show-values when showValues is false', async () => {
      await mountVue(() => h(Slider, { min: 0, max: 100, defaultValue: 50, 'aria-label': 'Vol' }));

      expect(getHost()).not.toHaveAttribute('show-values');
    });
  });

  // console.error fires once, and the mark stays when the layer renders again.
  describe('guard deduplication', () => {
    it('logs the missing group name only once across re-renders', async () => {
      const slider = ref<ComponentPublicInstance | null>(null);
      await mountVue(() => h(Slider, { ref: slider, min: 0, max: 100, thumbs: RANGE_THUMBS }));

      slider.value?.$forceUpdate();
      await flush();

      const hits = errorSpy.mock.calls.filter((call: unknown[]) =>
        String(call[0]).includes('groups the two range inputs has no accessible name'),
      );
      expect(hits).toHaveLength(1);
    });

    it('keeps the mark on re-render after first log', async () => {
      const slider = ref<ComponentPublicInstance | null>(null);
      await mountVue(() => h(Slider, { ref: slider, min: 0, max: 100, thumbs: RANGE_THUMBS }));

      slider.value?.$forceUpdate();
      await flush();

      expect(getHost()).toHaveAttribute('data-artui-error');
    });
  });
});

describe('server rendering (Vue)', () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;

  const rangeUi = () =>
    h(Slider, {
      min: 0,
      max: 1000,
      step: 10,
      defaultValue: [100, 750],
      'aria-label': 'Price range',
      showValues: true,
      formatValue: (v) => `€${v}`,
      thumbs: [{ 'aria-label': 'Minimum price' }, { 'aria-label': 'Maximum price' }],
    });

  const boundSingleUi = () =>
    h(Slider, {
      min: 0,
      max: 100,
      modelValue: 40,
      'aria-label': 'Volume',
      orientation: 'vertical',
      disabled: true,
      'onUpdate:modelValue': noop,
    });

  beforeEach(() => {
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    errorSpy.mockRestore();
    document.body.innerHTML = '';
  });

  it('renders a working range input into the server HTML', async () => {
    const html = await renderVueToString(() =>
      h(Slider, { min: 0, max: 100, step: 1, defaultValue: 40, 'aria-label': 'Volume' }),
    );

    expect(html).toContain(
      '<input type="range" min="0" max="100" step="1" aria-orientation="horizontal" aria-label="Volume" value="40">',
    );
  });

  // The same string as slider.vue.server.test.ts, which renders the SSR build.
  it('renders the range into the server HTML that the SSR build renders', async () => {
    const html = await renderVueToString(rangeUi);

    expect(html).toBe(RANGE_HTML);
  });

  it('renders the bound single thumb into the server HTML that the SSR build renders', async () => {
    const html = await renderVueToString(boundSingleUi);

    expect(html).toBe(BOUND_SINGLE_HTML);
  });

  // Vue's server renderer writes a boolean-named attribute bound to "false"
  // as present, so the layer binds `disabled` as a boolean or leaves it out.
  it('renders no disabled attribute when disabled is false', async () => {
    const html = await renderVueToString(() =>
      h(Slider, { min: 0, max: 100, disabled: false, 'aria-label': 'Volume', thumbs: RANGE_THUMBS }),
    );

    expect(html).not.toContain('disabled');
  });

  it('hydrates a range without a mismatch', async () => {
    const { warnings } = await hydrateVue(rangeUi);

    expect(warnings).toEqual([]);
  });

  it('hydrates a range without a console error', async () => {
    await hydrateVue(rangeUi);

    expect(errorSpy).not.toHaveBeenCalled();
  });

  it('hydrates a bound single thumb without a mismatch', async () => {
    const { warnings } = await hydrateVue(boundSingleUi);

    expect(warnings).toEqual([]);
  });

  it('emits update:modelValue after hydration when the user moves a thumb', async () => {
    const handler = vi.fn();
    await hydrateVue(() =>
      h(Slider, { min: 0, max: 100, defaultValue: 40, 'aria-label': 'Volume', 'onUpdate:modelValue': handler }),
    );

    moveThumb(getThumb(), '45');

    expect(handler).toHaveBeenCalledWith(45);
  });

  // The value goes in as an attribute, as React's defaultValue does, so
  // hydration leaves a thumb the user moved before it where it is.
  it('keeps a value the user chose before hydration', async () => {
    const ui = () => h(Slider, { min: 0, max: 100, defaultValue: 40, 'aria-label': 'Volume' });
    const container = document.createElement('div');
    container.innerHTML = await renderVueToString(ui);
    document.body.append(container);
    await flush();
    moveThumb(getThumb(), '45');

    const app = createSSRApp(ui);
    app.mount(container);
    await flush();
    const value = getThumb().value;
    app.unmount();

    expect(value).toBe('45');
  });
});

const RANGE_HTML =
  '<artui-slider orientation="horizontal" show-values min-label="€0" max-label="€1000" role="group" aria-label="Price range" style="--artui-slider-start:0.1;--artui-slider-end:0.75;">' +
  '<!--[--><input type="range" min="0" max="1000" step="10" aria-orientation="horizontal" aria-valuetext="€100" aria-label="Minimum price" value="100">' +
  '<input type="range" min="0" max="1000" step="10" aria-orientation="horizontal" aria-valuetext="€750" aria-label="Maximum price" value="750"><!--]--></artui-slider>';

const BOUND_SINGLE_HTML =
  '<artui-slider value="40" orientation="vertical" disabled style="--artui-slider-start:0;--artui-slider-end:0.4;">' +
  '<!--[--><input type="range" min="0" max="100" step="1" disabled aria-orientation="vertical" aria-label="Volume" value="40"><!--]--></artui-slider>';

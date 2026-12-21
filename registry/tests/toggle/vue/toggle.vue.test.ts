import { screen } from '@testing-library/dom';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { h, ref } from 'vue';

import Toggle from '../../../components/toggle/vue/toggle.vue';
import ToggleGroup from '../../../components/toggle/vue/toggle-group.vue';
import ToggleGroupItem from '../../../components/toggle/vue/toggle-group-item.vue';
import { flush } from '../../helpers';
import { hydrateVue, mountVue } from '../../vue-helpers';

function getHost(): HTMLElement {
  return document.querySelector('artui-toggle') as HTMLElement;
}

function alignment(model = ref<string | null>('center')) {
  return () =>
    h(
      ToggleGroup,
      {
        type: 'single',
        'aria-label': 'Text alignment',
        modelValue: model.value,
        'onUpdate:modelValue': (value: string | string[] | null) => (model.value = value as string | null),
      },
      () => [
        h(ToggleGroupItem, { value: 'left', label: 'Left' }),
        h(ToggleGroupItem, { value: 'center', label: 'Center' }),
        h(ToggleGroupItem, { value: 'right', label: 'Right' }),
      ],
    );
}

describe('Toggle (Vue)', () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    errorSpy.mockRestore();
    document.body.innerHTML = '';
  });

  describe('the button', () => {
    it('renders a toggle button named by its label', async () => {
      await mountVue(() => h(Toggle, { label: 'Like' }));

      expect(screen.getByRole('button', { name: 'Like', pressed: false })).toBeInTheDocument();
    });

    it('renders type="button", so it never submits a form', async () => {
      await mountVue(() => h(Toggle, { label: 'Like' }));

      expect(screen.getByRole('button')).toHaveAttribute('type', 'button');
    });

    it('names an icon toggle with aria-label', async () => {
      await mountVue(() => h(Toggle, { 'aria-label': 'Like' }, { icon: () => h('svg') }));

      expect(screen.getByRole('button', { name: 'Like' })).toBeInTheDocument();
    });

    it('hides the icon slot from screen readers', async () => {
      await mountVue(() => h(Toggle, { label: 'Like' }, { icon: () => h('svg', { id: 'heart' }) }));

      expect(document.getElementById('heart')?.parentElement).toHaveAttribute('aria-hidden', 'true');
    });

    it('marks the pressed icon for the stylesheet', async () => {
      await mountVue(() =>
        h(Toggle, { 'aria-label': 'Like' }, { icon: () => h('svg'), 'pressed-icon': () => h('svg', { id: 'filled' }) }),
      );

      expect(document.getElementById('filled')?.parentElement).toHaveAttribute('data-artui-icon', 'pressed');
    });

    it('puts class on the button', async () => {
      await mountVue(() => h(Toggle, { label: 'Like', class: 'action' }));

      expect(screen.getByRole('button')).toHaveClass('artui-toggle-button', 'action');
    });

    it('reports nothing on correct use', async () => {
      await mountVue(() => h(Toggle, { 'aria-label': 'Like', count: 12, countLabel: 'likes' }, { icon: () => h('svg') }));

      expect(getHost()).not.toHaveAttribute('data-artui-error');
    });
  });

  describe('state', () => {
    it('presses on a click without v-model', async () => {
      await mountVue(() => h(Toggle, { label: 'Like' }));

      await userEvent.click(screen.getByRole('button'));

      expect(screen.getByRole('button')).toHaveAttribute('aria-pressed', 'true');
    });

    it('updates v-model:pressed', async () => {
      const liked = ref(false);
      await mountVue(() =>
        h(Toggle, { label: 'Like', pressed: liked.value, 'onUpdate:pressed': (value: boolean) => (liked.value = value) }),
      );

      await userEvent.click(screen.getByRole('button'));

      expect(liked.value).toBe(true);
    });

    it('stays as it is when the parent keeps the state', async () => {
      await mountVue(() => h(Toggle, { label: 'Like', pressed: false, 'onUpdate:pressed': () => {} }));

      await userEvent.click(screen.getByRole('button'));
      await flush();

      expect(screen.getByRole('button')).toHaveAttribute('aria-pressed', 'false');
    });
  });

  describe('the count', () => {
    it('describes the button with the count and its words', async () => {
      await mountVue(() => h(Toggle, { label: 'Like', count: 12, countLabel: 'likes' }));

      expect(screen.getByRole('button')).toHaveAccessibleDescription('12 likes');
    });

    it('keeps a description passed in', async () => {
      await mountVue(() => [
        h('p', { id: 'hint' }, 'Only friends see it.'),
        h(Toggle, { label: 'Like', count: 12, 'aria-describedby': 'hint' }),
      ]);

      expect(screen.getByRole('button')).toHaveAccessibleDescription('Only friends see it. 12');
    });
  });

  describe('pending', () => {
    it('marks the button aria-busy', async () => {
      await mountVue(() => h(Toggle, { label: 'Like', pending: true }));

      expect(screen.getByRole('button')).toHaveAttribute('aria-busy', 'true');
    });

    it('ignores a press', async () => {
      const onUpdate = vi.fn();
      await mountVue(() => h(Toggle, { label: 'Like', pending: true, 'onUpdate:pressed': onUpdate }));

      await userEvent.click(screen.getByRole('button'));

      expect(onUpdate).not.toHaveBeenCalled();
    });
  });

  describe('hydration', () => {
    it('hydrates without a warning', async () => {
      const { warnings } = await hydrateVue(() =>
        h(Toggle, { 'aria-label': 'Like', pressed: true, count: 12, countLabel: 'likes', pending: true }, { icon: () => h('svg') }),
      );

      expect(warnings).toEqual([]);
    });

    it('keeps the server state on the host after hydration', async () => {
      await hydrateVue(() => h(Toggle, { label: 'Like', pressed: true }));

      expect(getHost()).toHaveAttribute('pressed');
    });

    it('leaves a released host unpressed after hydration', async () => {
      await hydrateVue(() => h(Toggle, { label: 'Like', pressed: false }));

      expect(screen.getByRole('button')).toHaveAttribute('aria-pressed', 'false');
    });
  });
});

describe('ToggleGroup (Vue)', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('renders a named group', async () => {
    await mountVue(alignment());

    expect(screen.getByRole('group', { name: 'Text alignment' })).toBeInTheDocument();
  });

  it('presses the item in its v-model', async () => {
    await mountVue(alignment());

    expect(screen.getByRole('button', { name: 'Center' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('updates v-model to the pressed item', async () => {
    const model = ref<string | null>('center');
    await mountVue(alignment(model));

    await userEvent.click(screen.getByRole('button', { name: 'Right' }));

    expect(model.value).toBe('right');
  });

  it('releases the pressed item when another is pressed', async () => {
    await mountVue(alignment());

    await userEvent.click(screen.getByRole('button', { name: 'Left' }));

    expect(screen.getByRole('button', { name: 'Center' })).toHaveAttribute('aria-pressed', 'false');
  });

  it('keeps the pressed item of a single group pressed', async () => {
    const model = ref<string | null>('center');
    await mountVue(alignment(model));

    await userEvent.click(screen.getByRole('button', { name: 'Center' }));

    expect(model.value).toBe('center');
  });

  it('adds to the list of a multiple group', async () => {
    const model = ref<string[]>(['bold']);
    await mountVue(() =>
      h(
        ToggleGroup,
        {
          type: 'multiple',
          'aria-label': 'Style',
          modelValue: model.value,
          'onUpdate:modelValue': (value: string | string[] | null) => (model.value = value as string[]),
        },
        () => [h(ToggleGroupItem, { value: 'bold', label: 'Bold' }), h(ToggleGroupItem, { value: 'italic', label: 'Italic' })],
      ),
    );

    await userEvent.click(screen.getByRole('button', { name: 'Italic' }));

    expect(model.value).toEqual(['bold', 'italic']);
  });

  it('hydrates without a warning', async () => {
    const { warnings } = await hydrateVue(alignment());

    expect(warnings).toEqual([]);
  });

  it('refuses an item outside a group', async () => {
    await expect(mountVue(() => h(ToggleGroupItem, { value: 'left', label: 'Left' }))).rejects.toThrow(
      'inside a ToggleGroup',
    );
  });
});

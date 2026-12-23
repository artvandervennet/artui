import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { defineComponent, h, ref } from 'vue';

import Disclosure from '../../../components/disclosure/vue/disclosure.vue';
import { flush } from '../../helpers';
import { installPlatformShims } from '../../platform-shims';
import { hydrateVue, mountVue } from '../../vue-helpers';

import type { Component } from 'vue';

function getHost(): HTMLElement {
  return document.querySelector('artui-disclosure') as HTMLElement;
}

function getDetails(): HTMLDetailsElement {
  return document.querySelector('details') as HTMLDetailsElement;
}

function getSummary(): HTMLElement {
  return document.querySelector('summary') as HTMLElement;
}

function getButton(): HTMLButtonElement {
  return document.querySelector('artui-disclosure > h3 > button') as HTMLButtonElement;
}

function getPanel(): HTMLElement {
  return document.querySelector('artui-disclosure > h3 + div') as HTMLElement;
}

// A real click: the browser toggles the <details> or runs the button's
// command, the element follows, and Vue renders what the listeners changed.
async function userClick(element: HTMLElement): Promise<void> {
  element.click();
  await flush();
  await flush();
}

function filters(props: Record<string, unknown> = {}): Component {
  return defineComponent(() => () => h(Disclosure, { summary: 'Show filters', ...props }, () => h('p', 'Colour and size')));
}

function headingFilters(props: Record<string, unknown> = {}): Component {
  return filters({ summary: 'Filters', headingLevel: 3, ...props });
}

// The parent binds v-model:open and can flip it from outside.
function controlledFilters(onChange: (open: boolean) => void = () => {}): Component {
  return defineComponent(() => {
    const open = ref(false);
    return () => [
      h('button', { type: 'button', class: 'outside', onClick: () => (open.value = !open.value) }, 'Outside'),
      h(
        Disclosure,
        {
          summary: 'Show filters',
          open: open.value,
          'onUpdate:open': (value: boolean) => {
            open.value = value;
            onChange(value);
          },
        },
        () => h('p', 'Colour and size'),
      ),
    ];
  });
}

function rerendering(props: Record<string, unknown> = {}): Component {
  return defineComponent(() => {
    const count = ref(0);
    return () => [
      h('button', { type: 'button', class: 'rerender', onClick: () => (count.value += 1) }, `Renders ${count.value}`),
      h(Disclosure, { summary: 'Filters', ...props }, () => h('p', `Colour and size ${count.value}`)),
    ];
  });
}

describe('Disclosure (Vue)', () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    installPlatformShims();
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    errorSpy.mockRestore();
    document.body.innerHTML = '';
  });

  describe('markup', () => {
    it('renders the summary inside a <details> in <artui-disclosure>', async () => {
      await mountVue(filters());

      expect(document.querySelector('artui-disclosure > details > summary')).toHaveTextContent('Show filters');
    });

    it('renders the content after the summary', async () => {
      await mountVue(filters());

      expect(document.querySelector('details > summary + p')).toHaveTextContent('Colour and size');
    });

    it('starts open with defaultOpen', async () => {
      await mountVue(filters({ defaultOpen: true }));

      expect(getDetails().open).toBe(true);
    });

    it('passes name to the <details>', async () => {
      await mountVue(filters({ name: 'filters' }));

      expect(getDetails()).toHaveAttribute('name', 'filters');
    });

    it('puts class on the host', async () => {
      await mountVue(filters({ class: 'filters' }));

      expect(getHost()).toHaveClass('filters');
    });

    it('renders the summary slot in place of the summary prop', async () => {
      await mountVue(
        defineComponent(() => () => h(Disclosure, null, { summary: () => h('span', { class: 'name' }, 'Ana'), default: () => 'x' })),
      );

      expect(getSummary().querySelector('.name')).toHaveTextContent('Ana');
    });

    it('renders the open wording in its own part', async () => {
      await mountVue(filters({ summary: 'Show more', openSummary: 'Show less' }));

      expect(getSummary().querySelector('[data-artui-when="open"]')).toHaveTextContent('Show less');
    });

    it('renders the closed wording in its own part', async () => {
      await mountVue(filters({ summary: 'Show more', openSummary: 'Show less' }));

      expect(getSummary().querySelector('[data-artui-when="closed"]')).toHaveTextContent('Show more');
    });

    it('reports no misuse for its own markup', async () => {
      await mountVue(filters({ summary: 'Show more', openSummary: 'Show less' }));

      expect(getHost()).not.toHaveAttribute('data-artui-error');
    });

    it('mounts without a Vue warning', async () => {
      const { warnings } = await mountVue(filters());

      expect(warnings).toEqual([]);
    });
  });

  describe('heading shape', () => {
    it('renders the button inside the heading level it is given', async () => {
      await mountVue(headingFilters());

      expect(getButton()).toHaveTextContent('Filters');
    });

    it('points the button at the panel', async () => {
      await mountVue(headingFilters());

      expect(getButton()).toHaveAttribute('commandfor', getPanel().id);
    });

    it('hides the closed panel with hidden="until-found"', async () => {
      await mountVue(headingFilters());

      expect(getPanel()).toHaveAttribute('hidden', 'until-found');
    });

    it('opens the panel on click', async () => {
      await mountVue(headingFilters());

      await userClick(getButton());

      expect(getPanel()).not.toHaveAttribute('hidden');
    });

    it('keeps the panel open the user opened when the parent re-renders', async () => {
      await mountVue(rerendering({ headingLevel: 3 }));
      await userClick(getButton());

      await userClick(document.querySelector('.rerender') as HTMLElement);

      expect(getPanel()).not.toHaveAttribute('hidden');
    });

    it('reports no misuse for its own markup', async () => {
      await mountVue(headingFilters());

      expect(getHost()).not.toHaveAttribute('data-artui-error');
    });
  });

  describe('v-model:open', () => {
    it('emits update:open when the user opens it', async () => {
      const onChange = vi.fn();
      await mountVue(controlledFilters(onChange));

      await userClick(getSummary());

      expect(onChange).toHaveBeenCalledWith(true);
    });

    it('opens the <details> when the bound value becomes true', async () => {
      await mountVue(controlledFilters());

      await userClick(document.querySelector('.outside') as HTMLElement);

      expect(getDetails().open).toBe(true);
    });

    it('does not emit for a change the bound value made', async () => {
      const onChange = vi.fn();
      await mountVue(controlledFilters(onChange));

      await userClick(document.querySelector('.outside') as HTMLElement);

      expect(onChange).not.toHaveBeenCalled();
    });

    it('closes the <details> when the bound value becomes false after the user opened it', async () => {
      await mountVue(controlledFilters());
      await userClick(getSummary());

      await userClick(document.querySelector('.outside') as HTMLElement);

      expect(getDetails().open).toBe(false);
    });

    it('keeps the <details> closed the user closed when the parent re-renders', async () => {
      await mountVue(rerendering({ defaultOpen: true }));
      await userClick(getSummary());

      await userClick(document.querySelector('.rerender') as HTMLElement);

      expect(getDetails().open).toBe(false);
    });

    it('ignores the change of a disclosure inside it', async () => {
      const onChange = vi.fn();
      await mountVue(
        defineComponent(
          () => () =>
            h(Disclosure, { summary: 'Show filters', defaultOpen: true, 'onUpdate:open': onChange }, () =>
              h(Disclosure, { summary: 'Show colours' }, () => 'Red'),
            ),
        ),
      );

      await userClick(document.querySelectorAll('summary')[1] as HTMLElement);

      expect(onChange).not.toHaveBeenCalled();
    });
  });

  describe('hydration', () => {
    it('hydrates without a Vue warning', async () => {
      const { warnings } = await hydrateVue(filters({ defaultOpen: true }));

      expect(warnings).toEqual([]);
    });

    it('hydrates the heading shape without a Vue warning', async () => {
      const { warnings } = await hydrateVue(headingFilters());

      expect(warnings).toEqual([]);
    });

    it('hydrates a controlled disclosure without a Vue warning', async () => {
      const { warnings } = await hydrateVue(controlledFilters());

      expect(warnings).toEqual([]);
    });

    it('keeps the <details> open after hydration', async () => {
      await hydrateVue(filters({ defaultOpen: true }));

      expect(getDetails().open).toBe(true);
    });
  });
});

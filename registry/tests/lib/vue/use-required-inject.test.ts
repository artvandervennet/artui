import { describe, expect, it } from 'vitest';
import { createApp, defineComponent, h, provide } from 'vue';

import { useRequiredInject } from '../../../lib/vue/use-required-inject';

import type { InjectionKey } from 'vue';

const LEVEL: InjectionKey<number> = Symbol('level');

const Part = defineComponent(() => {
  const level = useRequiredInject(LEVEL, 'Part must be inside Root.');
  return () => h('span', String(level));
});

const Root = defineComponent((_, { slots }) => {
  provide(LEVEL, 3);
  return () => slots.default?.();
});

function mount(render: () => ReturnType<typeof h>): HTMLElement {
  const container = document.createElement('div');
  const app = createApp(render);
  app.config.errorHandler = (error) => {
    throw error;
  };
  app.mount(container);
  return container;
}

describe('useRequiredInject', () => {
  it('returns what an ancestor provides', () => {
    const container = mount(() => h(Root, null, () => h(Part)));

    expect(container.textContent).toBe('3');
  });

  it('throws the message when no ancestor provides the key', () => {
    expect(() => mount(() => h(Part))).toThrow('Part must be inside Root.');
  });
});

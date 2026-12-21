import { screen } from '@testing-library/dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { h } from 'vue';

import SkipLink from '../../../components/skip-link/vue/skip-link.vue';
import { hydrateVue, mountVue } from '../../vue-helpers';

function page() {
  return () => [
    h(SkipLink, { href: '#main', label: 'Skip to main content', class: 'skip' }),
    h('main', { id: 'main' }, 'Content'),
  ];
}

describe('SkipLink (Vue)', () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    HTMLElement.prototype.checkVisibility = () => true;
  });

  afterEach(() => {
    errorSpy.mockRestore();
    Reflect.deleteProperty(HTMLElement.prototype, 'checkVisibility');
    document.body.innerHTML = '';
  });

  it('renders a link to the target, named by its label', async () => {
    await mountVue(page());

    expect(screen.getByRole('link', { name: 'Skip to main content' })).toHaveAttribute('href', '#main');
  });

  it('puts class on the link', async () => {
    await mountVue(page());

    expect(screen.getByRole('link')).toHaveClass('skip');
  });

  it('renders a skip link the element accepts', async () => {
    await mountVue(page());

    expect(document.querySelector('artui-skip-link')).not.toHaveAttribute('data-artui-error');
  });

  it('hydrates without a warning', async () => {
    const { warnings } = await hydrateVue(page());

    expect(warnings).toEqual([]);
  });
});

import { screen } from '@testing-library/dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { h } from 'vue';

import Breadcrumb from '../../../components/breadcrumb/vue/breadcrumb.vue';
import BreadcrumbItem from '../../../components/breadcrumb/vue/breadcrumb-item.vue';
import { hydrateVue, mountVue } from '../../vue-helpers';

function trail({ markCurrent = true, collapse = false } = {}) {
  return () =>
    h(Breadcrumb, { 'aria-label': 'Breadcrumb', collapse, class: 'trail' }, () => [
      h(BreadcrumbItem, { href: '/', label: 'Home' }),
      h(BreadcrumbItem, { href: '/guides', label: 'Guides', class: 'step' }),
      h(BreadcrumbItem, { href: '/guides/paint', label: 'Paint', current: markCurrent }),
    ]);
}

function getHost(): HTMLElement {
  return document.querySelector('artui-breadcrumb') as HTMLElement;
}

describe('Breadcrumb (Vue)', () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    errorSpy.mockRestore();
    document.body.innerHTML = '';
  });

  describe('markup', () => {
    it('renders a navigation landmark named by aria-label', async () => {
      await mountVue(trail());

      expect(screen.getByRole('navigation', { name: 'Breadcrumb' })).toBeInTheDocument();
    });

    it('passes aria-labelledby to the <nav>', async () => {
      await mountVue(() => [
        h('h2', { id: 'trail-title' }, 'You are here'),
        h(Breadcrumb, { 'aria-labelledby': 'trail-title' }, () => [
          h(BreadcrumbItem, { href: '/', label: 'Home' }),
          h(BreadcrumbItem, { href: '/guides', label: 'Guides' }),
        ]),
      ]);

      expect(screen.getByRole('navigation', { name: 'You are here' })).toBeInTheDocument();
    });

    it('renders each item as a link to its href', async () => {
      await mountVue(trail());

      expect(screen.getByRole('link', { name: 'Guides' })).toHaveAttribute('href', '/guides');
    });

    it('marks the current item with aria-current="page"', async () => {
      await mountVue(trail());

      expect(screen.getByRole('link', { name: 'Paint' })).toHaveAttribute('aria-current', 'page');
    });

    it('leaves the current page to the element when no item is marked', async () => {
      await mountVue(trail({ markCurrent: false }));

      expect(screen.getByRole('link', { name: 'Paint' })).toHaveAttribute('aria-current', 'page');
    });

    it('puts collapse on the host', async () => {
      await mountVue(trail({ collapse: true }));

      expect(getHost()).toHaveAttribute('collapse');
    });

    it('puts class on the host', async () => {
      await mountVue(trail());

      expect(getHost()).toHaveClass('trail');
    });

    it("puts an item's class on its <li>", async () => {
      await mountVue(trail());

      expect(screen.getByRole('link', { name: 'Guides' }).parentElement).toHaveClass('step');
    });

    it('renders a trail the element accepts', async () => {
      await mountVue(trail());

      expect(getHost()).not.toHaveAttribute('data-artui-error');
    });

    it('throws when an item is rendered outside a Breadcrumb', async () => {
      await expect(mountVue(() => h(BreadcrumbItem, { href: '/', label: 'Home' }))).rejects.toThrow('<Breadcrumb>');
    });
  });

  describe('hydration', () => {
    it('hydrates without a warning when the element marked the current page first', async () => {
      const { warnings } = await hydrateVue(trail({ markCurrent: false }));

      expect(warnings).toEqual([]);
    });

    it('keeps the mark of the element through hydration', async () => {
      await hydrateVue(trail({ markCurrent: false }));

      expect(screen.getByRole('link', { name: 'Paint' })).toHaveAttribute('aria-current', 'page');
    });
  });
});

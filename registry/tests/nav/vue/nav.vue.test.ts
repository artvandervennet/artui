import { screen } from '@testing-library/dom';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createSSRApp, h } from 'vue';

import Nav from '../../../components/nav/vue/nav.vue';
import NavItem from '../../../components/nav/vue/nav-item.vue';
import NavLinks from '../../../components/nav/vue/nav-links.vue';
import NavToggle from '../../../components/nav/vue/nav-toggle.vue';
import { flush } from '../../helpers';
import { installPlatformShims } from '../../platform-shims';
import { hydrateVue, mountVue, renderVueToString } from '../../vue-helpers';
import { installFakeObservers, reportIntersections } from '../fake-observers';

interface MainNavProps {
  spy?: boolean;
  onOpenChange?: (open: boolean) => void;
  onCurrentChange?: (link: HTMLAnchorElement | null) => void;
}

function mainNav(props: MainNavProps = {}, toggle = () => h(NavToggle)) {
  return () => [
    h(Nav, { 'aria-label': 'Main', class: 'site-nav', ...props }, () => [
      toggle(),
      h(NavLinks, () => [
        h(NavItem, () => h('a', { href: '#about' }, 'About')),
        h(NavItem, () => h('a', { href: '#work' }, 'Work')),
        h(NavItem, { fold: true }, () => h('button', { type: 'button' }, 'Log out')),
      ]),
    ]),
    h('section', { id: 'about' }, 'About me'),
    h('section', { id: 'work' }, 'My work'),
  ];
}

function getToggle(): HTMLElement {
  return screen.getByRole('button', { name: 'Menu' });
}

describe('Nav (Vue)', () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    installPlatformShims();
    installFakeObservers();
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    errorSpy.mockRestore();
    vi.unstubAllGlobals();
    document.body.innerHTML = '';
  });

  describe('markup', () => {
    it('renders a navigation landmark named by aria-label', async () => {
      await mountVue(mainNav());

      expect(screen.getByRole('navigation', { name: 'Main' })).toBeInTheDocument();
    });

    it('passes aria-labelledby to the <nav>', async () => {
      await mountVue(() => [
        h('h2', { id: 'nav-title' }, 'Sections'),
        h(Nav, { 'aria-labelledby': 'nav-title' }, () =>
          h(NavLinks, () => h(NavItem, () => h('a', { href: '#about' }, 'About'))),
        ),
      ]);

      expect(screen.getByRole('navigation', { name: 'Sections' })).toBeInTheDocument();
    });

    it('names the toggle "Menu" by default', async () => {
      await mountVue(mainNav());

      expect(getToggle()).toHaveAttribute('type', 'button');
    });

    it('takes the toggle name from its slot', async () => {
      await mountVue(mainNav({}, () => h(NavToggle, () => 'Menu openen')));

      expect(screen.getByRole('button', { name: 'Menu openen' })).toBeInTheDocument();
    });

    it('leaves the default text out when aria-label names the toggle', async () => {
      await mountVue(mainNav({}, () => h(NavToggle, { 'aria-label': 'Open the menu' })));

      expect(screen.getByRole('button', { name: 'Open the menu' })).toHaveTextContent('');
    });

    it('points the toggle at the links', async () => {
      await mountVue(mainNav());

      expect(getToggle()).toHaveAttribute('aria-controls', screen.getByRole('list').id);
    });

    it('marks a fold item with data-fold', async () => {
      await mountVue(mainNav());

      expect(screen.getByRole('button', { name: 'Log out' }).closest('li')).toHaveAttribute('data-fold');
    });

    it('writes spy on the host', async () => {
      const { container } = await mountVue(mainNav({ spy: true }));

      expect(container.querySelector('artui-nav')).toHaveAttribute('spy');
    });

    it('puts class on the host', async () => {
      const { container } = await mountVue(mainNav());

      expect(container.querySelector('artui-nav')).toHaveClass('site-nav');
    });

    it('raises no development error on correct use', async () => {
      const { container } = await mountVue(mainNav({ spy: true }));

      expect(container.querySelector('[data-artui-error]')).toBeNull();
    });

    it('throws when a part is rendered outside Nav', async () => {
      await expect(mountVue(() => h(NavToggle))).rejects.toThrow('<NavToggle> must be rendered inside <Nav>');
    });
  });

  describe('events', () => {
    it('emits open-change with true when the toggle opens the menu', async () => {
      const onOpenChange = vi.fn();
      await mountVue(mainNav({ onOpenChange }));

      await userEvent.click(getToggle());

      expect(onOpenChange).toHaveBeenLastCalledWith(true);
    });

    it('ignores an open change that bubbles up from a nested element', async () => {
      const onOpenChange = vi.fn();
      await mountVue(mainNav({ onOpenChange }));

      screen
        .getByRole('list')
        .dispatchEvent(new CustomEvent('artui-open-change', { detail: { open: true }, bubbles: true }));

      expect(onOpenChange).not.toHaveBeenCalled();
    });

    it('emits current-change with the link of the section in view', async () => {
      const onCurrentChange = vi.fn();
      await mountVue(mainNav({ spy: true, onCurrentChange }));

      reportIntersections([[document.getElementById('work') as HTMLElement, true]]);
      await flush();

      expect(onCurrentChange).toHaveBeenCalledWith(screen.getByRole('link', { name: 'Work' }));
    });
  });

  describe('hydration', () => {
    it('hydrates the upgraded server HTML without a warning', async () => {
      const { warnings } = await hydrateVue(mainNav({ spy: true }));

      expect(warnings).toEqual([]);
    });

    // The first sections are often in view before Vue hydrates.
    it('hydrates without a warning when a section is in view before hydration', async () => {
      const component = mainNav({ spy: true });
      const container = document.body.appendChild(document.createElement('div'));
      container.innerHTML = await renderVueToString(component);
      await flush();
      reportIntersections([[document.getElementById('about') as HTMLElement, true]]);
      const warnings: string[] = [];
      const app = createSSRApp(component);
      app.config.warnHandler = (message) => {
        warnings.push(message);
      };

      app.mount(container);
      await flush();
      app.unmount();

      expect(warnings).toEqual([]);
    });

    it('opens the hydrated menu with the toggle', async () => {
      const { container } = await hydrateVue(mainNav());

      await userEvent.click(getToggle());

      expect(container.querySelector('artui-nav')).toHaveAttribute('data-open');
    });
  });
});

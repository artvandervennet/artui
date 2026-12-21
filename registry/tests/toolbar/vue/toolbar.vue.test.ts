import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { h } from 'vue';

import Toggle from '../../../components/toggle/vue/toggle.vue';
import Toolbar from '../../../components/toolbar/vue/toolbar.vue';
import ToolbarGroup from '../../../components/toolbar/vue/toolbar-group.vue';
import ToolbarSeparator from '../../../components/toolbar/vue/toolbar-separator.vue';
import { flush } from '../../helpers';
import { installPlatformShims } from '../../platform-shims';
import { hydrateVue, mountVue, renderVueToString } from '../../vue-helpers';

function formatting(orientation?: 'horizontal' | 'vertical') {
  return () =>
    h(Toolbar, { 'aria-label': 'Formatting', orientation, class: 'editor-tools' }, () => [
      h(ToolbarGroup, { 'aria-label': 'Style' }, () => [h(Toggle, { label: 'Bold' }), h(Toggle, { label: 'Italic' })]),
      h(ToolbarSeparator),
      h('button', { type: 'button' }, 'Copy'),
    ]);
}

function getHost(root: ParentNode = document): HTMLElement {
  return root.querySelector('artui-toolbar') as HTMLElement;
}

function getButton(name: string): HTMLButtonElement {
  return Array.from(document.querySelectorAll('button')).find((button) => button.textContent === name) as HTMLButtonElement;
}

function getTabIndexes(root: ParentNode = document): (string | null)[] {
  return Array.from(getHost(root).querySelectorAll('button'), (control) => control.getAttribute('tabindex'));
}

function parseServerHtml(html: string): DocumentFragment {
  const template = document.createElement('template');
  template.innerHTML = html;
  return template.content;
}

describe('Toolbar (Vue)', () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    installPlatformShims();
    HTMLElement.prototype.checkVisibility = () => true;
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    errorSpy.mockRestore();
    Reflect.deleteProperty(HTMLElement.prototype, 'checkVisibility');
    document.body.innerHTML = '';
  });

  describe('markup', () => {
    it('renders role="toolbar" on the host', async () => {
      await mountVue(formatting());

      expect(getHost()).toHaveAttribute('role', 'toolbar');
    });

    it('names the toolbar', async () => {
      await mountVue(formatting());

      expect(getHost()).toHaveAttribute('aria-label', 'Formatting');
    });

    it('names the toolbar by aria-labelledby', async () => {
      await mountVue(() => h(Toolbar, { 'aria-labelledby': 'tools-heading' }, () => h('button', { type: 'button' }, 'Cut')));

      expect(getHost()).toHaveAttribute('aria-labelledby', 'tools-heading');
    });

    it('writes a vertical orientation on the element', async () => {
      await mountVue(formatting('vertical'));

      expect(getHost()).toHaveAttribute('orientation', 'vertical');
    });

    it('names a group', async () => {
      await mountVue(formatting());

      expect(document.querySelector('[role="group"]')).toHaveAttribute('aria-label', 'Style');
    });

    it('renders a vertical separator in a horizontal toolbar', async () => {
      await mountVue(formatting());

      expect(document.querySelector('[role="separator"]')).toHaveAttribute('aria-orientation', 'vertical');
    });

    it('renders a horizontal separator in a vertical toolbar', async () => {
      await mountVue(formatting('vertical'));

      expect(document.querySelector('[role="separator"]')).toHaveAttribute('aria-orientation', 'horizontal');
    });

    it('puts class on the element', async () => {
      await mountVue(formatting());

      expect(getHost()).toHaveClass('editor-tools');
    });

    it('mounts without a Vue warning', async () => {
      const { warnings } = await mountVue(formatting());

      expect(warnings).toEqual([]);
    });
  });

  describe('keyboard', () => {
    it('makes the first control the only Tab stop once mounted', async () => {
      await mountVue(formatting());

      expect(getTabIndexes()).toEqual(['0', '-1', '-1']);
    });

    it('moves focus out of a group to the button after the separator with ArrowRight', async () => {
      await mountVue(formatting());
      const user = userEvent.setup();

      getButton('Italic').focus();
      await user.keyboard('{ArrowRight}');
      await flush();

      expect(document.activeElement).toBe(getButton('Copy'));
    });
  });

  describe('server rendering and hydration', () => {
    it('leaves the server HTML of the controls without tabindex', async () => {
      const html = parseServerHtml(await renderVueToString(formatting()));

      expect(getTabIndexes(html)).toEqual([null, null, null]);
    });

    it('hydrates without a mismatch', async () => {
      const { warnings } = await hydrateVue(formatting());

      expect(warnings).toEqual([]);
    });

    it('sets the Tab stop after hydration', async () => {
      await hydrateVue(formatting());
      await flush();

      expect(getTabIndexes()).toEqual(['0', '-1', '-1']);
    });
  });
});

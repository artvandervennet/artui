import { screen } from '@testing-library/dom';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { h, ref } from 'vue';

import Share from '../../../components/share/vue/share.vue';
import { flush } from '../../helpers';
import { hydrateVue, mountVue } from '../../vue-helpers';

import type { ShareDetail } from '../../../components/share/share-element';

const LIST = 'https://example.com/lists/kerst';
const WORDINGS = { share: 'Share', copy: 'Copy link', copied: 'Copied' };

function installClipboard(): ReturnType<typeof vi.fn<(text: string) => Promise<void>>> {
  const writeText = vi.fn<(text: string) => Promise<void>>(() => Promise.resolve());
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
  return writeText;
}

function getHost(): HTMLElement {
  return document.querySelector('artui-share') as HTMLElement;
}

describe('Share (Vue)', () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    errorSpy.mockRestore();
    Reflect.deleteProperty(navigator, 'clipboard');
    document.body.innerHTML = '';
  });

  describe('the button', () => {
    it('renders a button named by the slot text', async () => {
      await mountVue(() => h(Share, { url: LIST }, () => 'Share the list'));

      expect(screen.getByRole('button', { name: 'Share the list' })).toBeInTheDocument();
    });

    it('renders type="button", so it never submits a form', async () => {
      await mountVue(() => h(Share, { url: LIST }, () => 'Share the list'));

      expect(screen.getByRole('button')).toHaveAttribute('type', 'button');
    });

    it('names an icon button with aria-label', async () => {
      await mountVue(() => h(Share, { url: LIST, 'aria-label': 'Share the list' }, { icon: () => h('svg') }));

      expect(screen.getByRole('button', { name: 'Share the list' })).toBeInTheDocument();
    });

    it('hides the icon slot from screen readers', async () => {
      await mountVue(() => h(Share, { url: LIST }, { default: () => 'Share', icon: () => h('svg', { id: 'icon' }) }));

      expect(document.getElementById('icon')?.parentElement).toHaveAttribute('aria-hidden', 'true');
    });

    it('puts class on the button', async () => {
      await mountVue(() => h(Share, { url: LIST, class: 'primary' }, () => 'Share the list'));

      expect(screen.getByRole('button')).toHaveClass('artui-share-button', 'primary');
    });

    it('passes other attributes to the button', async () => {
      await mountVue(() => h(Share, { url: LIST, 'aria-disabled': 'true' }, () => 'Share the list'));

      expect(screen.getByRole('button')).toHaveAttribute('aria-disabled', 'true');
    });

    it('reports nothing on correct use', async () => {
      await mountVue(() => h(Share, { url: LIST, wordings: WORDINGS }));

      expect(getHost()).not.toHaveAttribute('data-artui-error');
    });
  });

  describe('wordings', () => {
    it('renders one element per wording', async () => {
      await mountVue(() => h(Share, { url: LIST, wordings: WORDINGS }));

      const states = [...getHost().querySelectorAll('[data-artui-wording]')].map((wording) =>
        wording.getAttribute('data-artui-wording'),
      );
      expect(states).toEqual(['share', 'copy', 'copied']);
    });

    it('puts a per-state icon slot inside its wording', async () => {
      await mountVue(() => h(Share, { url: LIST, wordings: WORDINGS }, { 'copied-icon': () => h('svg', { id: 'check' }) }));

      expect(document.getElementById('check')?.closest('[data-artui-wording]')).toHaveAttribute('data-artui-wording', 'copied');
    });

    it('hides a per-state icon slot from screen readers', async () => {
      await mountVue(() => h(Share, { url: LIST, wordings: WORDINGS }, { 'copied-icon': () => h('svg', { id: 'check' }) }));

      expect(document.getElementById('check')?.parentElement).toHaveAttribute('aria-hidden', 'true');
    });

    it('leaves out the share wording when there is none', async () => {
      await mountVue(() => h(Share, { url: LIST, copyOnly: true, wordings: { copy: 'Copy link', copied: 'Copied' } }));

      expect(getHost().querySelector('[data-artui-wording="share"]')).toBeNull();
    });
  });

  describe('attributes on the element', () => {
    it('writes url', async () => {
      await mountVue(() => h(Share, { url: LIST }, () => 'Share'));

      expect(getHost()).toHaveAttribute('url', LIST);
    });

    it('writes text', async () => {
      await mountVue(() => h(Share, { url: LIST, text: 'Here is my wishlist.' }, () => 'Share'));

      expect(getHost()).toHaveAttribute('text', 'Here is my wishlist.');
    });

    it('writes shareTitle as share-title', async () => {
      await mountVue(() => h(Share, { url: LIST, shareTitle: 'Christmas list' }, () => 'Share'));

      expect(getHost()).toHaveAttribute('share-title', 'Christmas list');
    });

    it('writes copyOnly as copy-only', async () => {
      await mountVue(() => h(Share, { url: LIST, copyOnly: true }, () => 'Copy link'));

      expect(getHost()).toHaveAttribute('copy-only', '');
    });

    it('leaves copy-only off by default', async () => {
      await mountVue(() => h(Share, { url: LIST }, () => 'Share'));

      expect(getHost()).not.toHaveAttribute('copy-only');
    });

    it('writes copiedLabel as copied-label', async () => {
      await mountVue(() => h(Share, { url: LIST, copiedLabel: 'Link gekopieerd' }, () => 'Deel'));

      expect(getHost()).toHaveAttribute('copied-label', 'Link gekopieerd');
    });

    it('writes manualLabel as manual-label', async () => {
      await mountVue(() => h(Share, { url: LIST, manualLabel: 'Kopieer deze link' }, () => 'Deel'));

      expect(getHost()).toHaveAttribute('manual-label', 'Kopieer deze link');
    });
  });

  describe('sharing', () => {
    it('emits share with how the link went out', async () => {
      installClipboard();
      const onShare = vi.fn<(detail: ShareDetail) => void>();
      await mountVue(() => h(Share, { url: LIST, onShare }, () => 'Share the list'));

      await userEvent.click(screen.getByRole('button'));
      await flush();

      expect(onShare).toHaveBeenCalledWith({ via: 'clipboard', url: LIST });
    });

    it('does not copy when a click listener cancels the press', async () => {
      const writeText = installClipboard();
      await mountVue(() =>
        h(Share, { url: LIST, onClick: (event: MouseEvent) => event.preventDefault() }, () => 'Share the list'),
      );

      await userEvent.click(screen.getByRole('button'));
      await flush();

      expect(writeText).not.toHaveBeenCalled();
    });

    it('exposes copy()', async () => {
      const writeText = installClipboard();
      const share = ref<InstanceType<typeof Share> | null>(null);
      await mountVue(() => h(Share, { ref: share, url: LIST }, () => 'Share the list'));

      await share.value?.copy();

      expect(writeText).toHaveBeenCalledWith(LIST);
    });

    it('exposes share(), which resolves false without a share sheet', async () => {
      const share = ref<InstanceType<typeof Share> | null>(null);
      await mountVue(() => h(Share, { ref: share, url: LIST }, () => 'Share the list'));

      await expect(share.value?.share()).resolves.toBe(false);
    });
  });

  describe('hydration', () => {
    it('hydrates without a mismatch', async () => {
      const { warnings } = await hydrateVue(() => h(Share, { url: LIST, wordings: WORDINGS }));

      expect(warnings).toEqual([]);
    });

    it('hydrates without a console error', async () => {
      await hydrateVue(() => h(Share, { url: LIST, wordings: WORDINGS }));

      expect(errorSpy).not.toHaveBeenCalled();
    });

    it('emits share after hydration', async () => {
      installClipboard();
      const onShare = vi.fn<(detail: ShareDetail) => void>();
      await hydrateVue(() => h(Share, { url: LIST, onShare }, () => 'Share the list'));

      await userEvent.click(screen.getByRole('button'));
      await flush();

      expect(onShare).toHaveBeenCalledWith({ via: 'clipboard', url: LIST });
    });
  });
});

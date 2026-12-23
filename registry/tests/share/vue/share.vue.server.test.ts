// @vitest-environment node
// In the node environment the .vue files compile to their SSR render
// functions, as in a Nuxt or Vite SSR build; the jsdom tests render the
// client ones. This also proves the element module imports cleanly without a DOM.

import { describe, expect, it } from 'vitest';
import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';

import Share from '../../../components/share/vue/share.vue';

describe('Share (Vue) on the server', () => {
  it('renders the element, its button and every wording into the server HTML', async () => {
    const html = await renderToString(
      createSSRApp(() =>
        h(Share, {
          url: '/lists/kerst',
          text: 'Here is my wishlist.',
          shareTitle: 'Christmas list',
          copiedLabel: 'Link gekopieerd',
          manualLabel: 'Kopieer deze link',
          wordings: { share: 'Share', copy: 'Copy link', copied: 'Copied' },
        }),
      ),
    );

    expect(html).toBe(
      '<artui-share url="/lists/kerst" text="Here is my wishlist." share-title="Christmas list" copied-label="Link gekopieerd" manual-label="Kopieer deze link">' +
        '<button type="button" class="artui-share-button"><!--v-if-->' +
        '<span class="artui-share-wordings"><span class="artui-share-wording" data-artui-wording="share"><!--v-if-->Share</span><span class="artui-share-wording" data-artui-wording="copy"><!--v-if-->Copy link</span><span class="artui-share-wording" data-artui-wording="copied"><!--v-if-->Copied</span></span>' +
        '</button></artui-share>',
    );
  });

  it('renders copy-only on the host of a copy-only share', async () => {
    const html = await renderToString(createSSRApp(() => h(Share, { copyOnly: true }, () => 'Copy link')));

    expect(html.startsWith('<artui-share copy-only>')).toBe(true);
  });
});

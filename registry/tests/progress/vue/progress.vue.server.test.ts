// @vitest-environment node
// In the node environment the .vue files compile to their SSR render
// functions, as in a Nuxt or Vite SSR build; the jsdom tests render the
// client ones. Both must produce the same HTML, which also proves the
// element module imports cleanly without a DOM.

import { describe, expect, it } from 'vitest';
import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';

import Progress from '../../../components/progress/vue/progress.vue';

describe('Progress (Vue) on the server', () => {
  it('renders the label, the bar and the value text into the server HTML', async () => {
    const html = await renderToString(
      createSSRApp(() =>
        h(Progress, { id: 'up', label: 'Uploading files', value: 3, max: 8, valueText: '3 of 8 files', region: 'files' }),
      ),
    );

    expect(html).toBe(
      '<artui-progress region="files" data-artui-hydrating><label for="up" class="artui-progress-label">Uploading files</label><progress id="up" max="8" value="3" aria-valuetext="3 of 8 files"></progress><span data-artui-value aria-hidden="true">3 of 8 files</span></artui-progress>',
    );
  });

  it('renders an indeterminate bar without value', async () => {
    const html = await renderToString(
      createSSRApp(() => h(Progress, { id: 'up', 'aria-label': 'Loading results', completeMessage: 'Results loaded' })),
    );

    expect(html).toBe(
      '<artui-progress complete-message="Results loaded"><!--v-if--><progress id="up" aria-label="Loading results"></progress><!--v-if--></artui-progress>',
    );
  });
});

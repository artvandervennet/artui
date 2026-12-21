// @vitest-environment node
// In the node environment the .vue files compile to their SSR render
// functions, as in a Nuxt or Vite SSR build; the jsdom tests render the
// client ones. Both must produce the same HTML, which also proves the
// element module imports cleanly without a DOM.

import { describe, expect, it } from 'vitest';
import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';

import ErrorSummary from '../../../components/error-summary/vue/error-summary.vue';

describe('ErrorSummary (Vue) on the server', () => {
  it('renders the heading and the errors into the server HTML', async () => {
    const html = await renderToString(
      createSSRApp(() =>
        h(ErrorSummary, {
          heading: 'There is a problem',
          for: 'signup',
          errors: [{ href: '#email', message: 'Enter your email address' }],
        }),
      ),
    );

    expect(html).toBe(
      '<artui-error-summary for="signup"><h2>There is a problem</h2><ul><!--[--><li><a href="#email">Enter your email address</a></li><!--]--></ul></artui-error-summary>',
    );
  });
});

// @vitest-environment node
// In the node environment the .vue files compile to their SSR render
// functions, as in a Nuxt or Vite SSR build; the jsdom tests render the
// client ones. Both must produce the same HTML, which also proves the
// element module imports cleanly without a DOM.

import { describe, expect, it } from 'vitest';
import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';

import Password from '../../../components/password/vue/password.vue';

describe('Password (Vue) on the server', () => {
  it('renders the label, the input and the button into the server HTML', async () => {
    const html = await renderToString(
      createSSRApp(() => h(Password, { id: 'pw', label: 'Password', autocomplete: 'current-password', name: 'password' })),
    );

    expect(html).toBe(
      '<artui-password><label for="pw" class="artui-password-label">Password</label><input name="password" data-allow-mismatch="attribute" id="pw" type="password" autocomplete="current-password">' +
        '<button type="button" aria-pressed="false" aria-label="Show password" data-allow-mismatch="attribute">' +
        '<svg data-artui-icon="eye" aria-hidden="true" focusable="false" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">' +
        '<path d="M2.5 12c2.2-4.2 5.6-6.5 9.5-6.5s7.3 2.3 9.5 6.5c-2.2 4.2-5.6 6.5-9.5 6.5S4.7 16.2 2.5 12z"></path><circle cx="12" cy="12" r="3.2"></circle></svg>' +
        '<svg data-artui-icon="eye-off" aria-hidden="true" focusable="false" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">' +
        '<path d="M2.5 10.5c2.2 3.4 5.6 5.3 9.5 5.3s7.3-1.9 9.5-5.3"></path><path d="M5.4 13.8 3.8 16M9.5 15.5l-.7 2.6M14.5 15.5l.7 2.6M18.6 13.8l1.6 2.2"></path></svg>' +
        '</button></artui-password>',
    );
  });

  it('renders the strings it is given and a disabled button', async () => {
    const html = await renderToString(
      createSSRApp(() =>
        h(Password, {
          'aria-label': 'Wachtwoord',
          autocomplete: 'new-password',
          toggleLabel: 'Wachtwoord tonen',
          shownMessage: 'Wachtwoord zichtbaar',
          hiddenMessage: 'Wachtwoord verborgen',
          disabled: true,
        }),
      ),
    );

    expect(html).toContain(
      '<artui-password shown-message="Wachtwoord zichtbaar" hidden-message="Wachtwoord verborgen"><!--v-if--><input data-allow-mismatch="attribute" id="v-0-password" type="password" autocomplete="new-password" disabled aria-label="Wachtwoord"><button type="button" aria-pressed="false" aria-label="Wachtwoord tonen" disabled data-allow-mismatch="attribute">',
    );
  });
});

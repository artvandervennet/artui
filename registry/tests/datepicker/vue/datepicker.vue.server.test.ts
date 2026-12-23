// @vitest-environment node
// In the node environment the .vue files compile to their SSR render
// functions, as in a Nuxt or Vite SSR build; the jsdom tests render the
// client ones. Both must produce the same HTML, which also proves the
// element module imports cleanly without a DOM.

import { describe, expect, it } from 'vitest';
import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';

import Datepicker from '../../../components/datepicker/vue/datepicker.vue';

const MAY_15 = new Date(2026, 4, 15);

describe('Datepicker (Vue) on the server', () => {
  it('renders the label, the date input and the error message into the server HTML', async () => {
    const html = await renderToString(
      createSSRApp(() => h(Datepicker, { label: 'Date', modelValue: MAY_15, locale: 'en-US' })),
    );

    expect(html).toBe(
      '<artui-datepicker value="2026-05-15" locale="en-US"><label for="v-0-input">Date</label>' +
        '<p id="v-0-error" data-artui-error-message></p>' +
        '<input id="v-0-input" type="date" value="2026-05-15" aria-describedby="v-0-error" aria-invalid="false"></artui-datepicker>',
    );
  });

  it('renders every input attribute and the error into the server HTML', async () => {
    const html = await renderToString(
      createSSRApp(() =>
        h(Datepicker, {
          'aria-label': 'Date',
          modelValue: null,
          name: 'appointment',
          min: MAY_15,
          max: new Date(2026, 11, 31),
          required: true,
          error: 'This date is taken',
        }),
      ),
    );

    expect(html).toBe(
      '<artui-datepicker value><!--v-if-->' +
        '<p id="v-0-error" data-artui-error-message>This date is taken</p>' +
        '<input id="v-0-input" type="date" name="appointment" value min="2026-05-15" max="2026-12-31" required aria-label="Date" aria-describedby="v-0-error" aria-invalid="true"></artui-datepicker>',
    );
  });
});

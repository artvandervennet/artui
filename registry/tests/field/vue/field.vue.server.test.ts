// @vitest-environment node
// In the node environment the .vue files compile to their SSR render
// functions, as in a Nuxt or Vite SSR build; the jsdom tests render the
// client ones. Both must produce the same HTML, which also proves the
// element module imports cleanly without a DOM.

import { describe, expect, it } from 'vitest';
import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';

import Field from '../../../components/field/vue/field.vue';

import type { FieldControlAttributes } from '../../../components/field/vue/field.vue';

describe('Field (Vue) on the server', () => {
  it('renders the label, hint, error message and control, in that order, into the server HTML', async () => {
    const html = await renderToString(
      createSSRApp(() =>
        h(
          Field,
          { id: 'email', label: 'Email', hint: 'For the receipt.', error: 'Taken.' },
          {
            default: ({ control }: { control: FieldControlAttributes }) =>
              h('input', { type: 'email', autocomplete: 'email', ...control }),
          },
        ),
      ),
    );

    expect(html).toBe(
      '<artui-field error="Taken." data-artui-hydrating>' +
        '<label id="v-0-label" for="email" class="artui-field-label">Email</label>' +
        '<p id="v-0-hint" class="artui-field-hint" data-artui-hint>For the receipt.</p>' +
        '<p id="v-0-error" class="artui-field-error" data-artui-error-message>Taken.</p>' +
        '<!--[--><input type="email" autocomplete="email" id="email" aria-labelledby="v-0-label" aria-describedby="v-0-hint v-0-error" aria-invalid="true"><!--]-->' +
        '</artui-field>',
    );
  });

  it('renders the validation and counter settings on the host', async () => {
    const html = await renderToString(
      createSSRApp(() =>
        h(
          Field,
          {
            label: 'Bio',
            validate: true,
            counter: true,
            messages: { valueMissing: 'Write something.' },
            optionalText: '(optioneel)',
            marker: 'optional',
          },
          { default: () => h('textarea', { maxlength: 200 }) },
        ),
      ),
    );

    expect(html).toContain(
      '<artui-field validation marker="optional" counter data-artui-hydrating style="--artui-field-optional-text:&quot;(optioneel)&quot;;" value-missing-message="Write something.">',
    );
  });
});

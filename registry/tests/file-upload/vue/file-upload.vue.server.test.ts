// @vitest-environment node
// In the node environment the .vue files compile to their SSR render
// functions, as in a Nuxt or Vite SSR build; the jsdom tests render the
// client ones. This also proves the element module imports cleanly without
// a DOM.

import { describe, expect, it } from 'vitest';
import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';

import Field from '../../../components/field/vue/field.vue';
import FileUpload from '../../../components/file-upload/vue/file-upload.vue';

import type { FieldControlAttributes } from '../../../components/field/vue/field.vue';

describe('FileUpload (Vue) on the server', () => {
  it('renders a labelled file input that submits without script', async () => {
    const html = await renderToString(
      createSSRApp(() =>
        h(
          Field,
          { id: 'docs', label: 'Documents' },
          { default: ({ control }: { control: FieldControlAttributes }) => h(FileUpload, { ...control, name: 'docs' }) },
        ),
      ),
    );

    expect(html).toBe(
      '<artui-field data-artui-hydrating><label id="v-0-label" for="docs" class="artui-field-label">Documents</label><!--v-if--><p id="v-0-error" class="artui-field-error" data-artui-error-message></p><!--[--><artui-file-upload><input aria-invalid="false" name="docs" data-allow-mismatch="attribute" id="docs" type="file" aria-labelledby="v-0-label"><ul hidden data-artui-file-list data-allow-mismatch="children,attribute"></ul></artui-file-upload><!--]--></artui-field>',
    );
  });

  it('renders the limits and drop area, described by the hint and error of the Field', async () => {
    const html = await renderToString(
      createSSRApp(() =>
        h(
          Field,
          { id: 'docs', label: 'Documents', hint: 'PDF, up to 1 MB.', error: 'The upload failed.' },
          {
            default: ({ control }: { control: FieldControlAttributes }) =>
              h(FileUpload, { ...control, accept: '.pdf', multiple: true, maxFiles: 2, maxSize: 1000000, dropArea: true }),
          },
        ),
      ),
    );

    expect(html).toBe(
      '<artui-field error="The upload failed." data-artui-hydrating><label id="v-0-label" for="docs" class="artui-field-label">Documents</label><p id="v-0-hint" class="artui-field-hint" data-artui-hint>PDF, up to 1 MB.</p><p id="v-0-error" class="artui-field-error" data-artui-error-message>The upload failed.</p><!--[--><artui-file-upload drop-area max-size="1000000" max-files="2"><input aria-describedby="v-0-hint v-0-error" aria-invalid="true" data-allow-mismatch="attribute" id="docs" type="file" accept=".pdf" multiple aria-labelledby="v-0-label"><ul hidden data-artui-file-list data-allow-mismatch="children,attribute"></ul></artui-file-upload><!--]--></artui-field>',
    );
  });
});

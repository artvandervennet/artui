// @vitest-environment node
// In the node environment the .vue files compile to their SSR render
// functions, as in a Nuxt or Vite SSR build; the jsdom tests render the
// client ones. This also proves the element module imports cleanly without
// a DOM.

import { describe, expect, it } from 'vitest';
import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';

import FileUpload from '../../../components/file-upload/vue/file-upload.vue';

describe('FileUpload (Vue) on the server', () => {
  it('renders a labelled file input that submits without script', async () => {
    const html = await renderToString(createSSRApp(() => h(FileUpload, { id: 'docs', label: 'Documents', name: 'docs' })));

    expect(html).toBe(
      '<artui-file-upload><label for="docs">Documents</label><!--v-if--><p id="v-0-error" data-artui-error-message></p><input name="docs" data-allow-mismatch="attribute" id="docs" type="file" aria-invalid="false"><ul hidden data-artui-file-list data-allow-mismatch="children,attribute"></ul></artui-file-upload>',
    );
  });

  it('renders the hint, error, limits and drop area', async () => {
    const html = await renderToString(
      createSSRApp(() =>
        h(FileUpload, {
          id: 'docs',
          label: 'Documents',
          hint: 'PDF, up to 1 MB.',
          error: 'The upload failed.',
          accept: '.pdf',
          multiple: true,
          maxFiles: 2,
          maxSize: 1000000,
          dropArea: true,
        }),
      ),
    );

    expect(html).toBe(
      '<artui-file-upload drop-area max-size="1000000" max-files="2" error="The upload failed."><label for="docs">Documents</label><p id="v-0-hint" data-artui-hint>PDF, up to 1 MB.</p><p id="v-0-error" data-artui-error-message>The upload failed.</p><input data-allow-mismatch="attribute" id="docs" type="file" accept=".pdf" multiple aria-describedby="v-0-hint v-0-error" aria-invalid="true"><ul hidden data-artui-file-list data-allow-mismatch="children,attribute"></ul></artui-file-upload>',
    );
  });
});

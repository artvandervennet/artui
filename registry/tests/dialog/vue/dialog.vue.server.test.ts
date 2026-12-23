// @vitest-environment node
// In the node environment the .vue files compile to their SSR render
// functions, as in a Nuxt or Vite SSR build; the jsdom tests render the
// client ones. Both must produce the same HTML, which also proves the
// element module imports cleanly without a DOM.

import { describe, expect, it } from 'vitest';
import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';

import Dialog from '../../../components/dialog/vue/dialog.vue';
import DialogTrigger from '../../../components/dialog/vue/dialog-trigger.vue';

describe('Dialog (Vue) on the server', () => {
  it('renders the trigger and the complete dialog into the server HTML', async () => {
    const html = await renderToString(
      createSSRApp(() => [
        h(DialogTrigger, { controls: 'confirm', open: false }, () => 'Delete item'),
        h(
          Dialog,
          { id: 'confirm', open: false, onClose: () => {}, title: 'Confirm deletion', description: 'This cannot be undone.' },
          () => h('button', { type: 'button' }, 'Delete'),
        ),
      ]),
    );

    expect(html).toBe(
      '<!--[--><button type="button" aria-haspopup="dialog" aria-expanded="false" aria-controls="confirm" commandfor="confirm" command="show-modal"><!--[-->Delete item<!--]--></button>' +
        '<artui-dialog><dialog id="confirm" class="artui-dialog" aria-labelledby="v-0-title" aria-describedby="v-0-description" closedby="any">' +
        '<h2 id="v-0-title" class="artui-dialog-title">Confirm deletion</h2>' +
        '<p id="v-0-description" class="artui-dialog-description" data-artui-description>This cannot be undone.</p>' +
        '<button type="button" class="artui-dialog-close" aria-label="Close" commandfor="confirm" command="close">' +
        '<svg aria-hidden="true" focusable="false" width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
        '<line x1="4" y1="4" x2="16" y2="16"></line><line x1="16" y1="4" x2="4" y2="16"></line></svg></button>' +
        '<div class="artui-dialog-body"><!--[--><button type="button">Delete</button><!--]--></div></dialog></artui-dialog><!--]-->',
    );
  });

  it('renders an alert dialog with its role, its cancel button and no close button', async () => {
    const html = await renderToString(
      createSSRApp(() =>
        h(
          Dialog,
          {
            alert: true,
            id: 'delete-project',
            open: false,
            onClose: () => {},
            title: 'Delete project?',
            description: 'Its files are removed for good.',
            cancelLabel: 'Keep project',
          },
          () => h('button', { type: 'button' }, 'Delete'),
        ),
      ),
    );

    expect(html).toBe(
      '<artui-dialog alert><dialog id="delete-project" class="artui-dialog" aria-labelledby="v-0-title" aria-describedby="v-0-description" role="alertdialog" closedby="closerequest">' +
        '<h2 id="v-0-title" class="artui-dialog-title">Delete project?</h2>' +
        '<p id="v-0-description" class="artui-dialog-description" data-artui-description>Its files are removed for good.</p>' +
        '<!--v-if--><div class="artui-dialog-body"><!--[--><!--[--><button type="button">Delete</button><!--]-->' +
        '<button type="button" class="artui-dialog-cancel" data-artui-cancel autofocus commandfor="delete-project" command="close">Keep project</button>' +
        '<!--]--></div></dialog></artui-dialog>',
    );
  });

  it('renders open on the host of an open dialog', async () => {
    const html = await renderToString(
      createSSRApp(() => h(Dialog, { open: true, onClose: () => {}, title: 'Confirm deletion' }, () => 'Content')),
    );

    expect(html.startsWith('<artui-dialog open>')).toBe(true);
  });
});

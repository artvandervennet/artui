import { screen } from '@testing-library/dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { defineComponent, h, nextTick, ref } from 'vue';

import FileUpload from '../../../components/file-upload/vue/file-upload.vue';
import { flush } from '../../helpers';
import { hydrateVue, mountVue } from '../../vue-helpers';
import { createFile, installFileListShim, pick } from '../file-list-shim';

function getInput(): HTMLInputElement {
  return document.querySelector('artui-file-upload > input') as HTMLInputElement;
}

function getHost(): HTMLElement {
  return document.querySelector('artui-file-upload') as HTMLElement;
}

/** A parent that binds the files with v-model, shows their names and can clear them. */
function createBoundUpload() {
  return defineComponent({
    setup() {
      const files = ref<File[]>([]);
      return () =>
        h('div', [
          h(FileUpload, {
            label: 'Documents',
            multiple: true,
            accept: '.pdf',
            modelValue: files.value,
            'onUpdate:modelValue': (next: File[]) => {
              files.value = next;
            },
          }),
          h('button', { type: 'button', onClick: () => (files.value = []) }, 'Clear'),
          h('output', { id: 'bound' }, files.value.map((file) => file.name).join(',')),
        ]);
    },
  });
}

function getBound(): string {
  return document.getElementById('bound')?.textContent ?? '';
}

describe('FileUpload (Vue)', () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    installFileListShim();
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    errorSpy.mockRestore();
    document.body.innerHTML = '';
  });

  describe('markup', () => {
    it('renders a file input', async () => {
      await mountVue(() => h(FileUpload, { label: 'Documents' }));

      expect(getInput()).toHaveAttribute('type', 'file');
    });

    it('names the input after the label prop', async () => {
      await mountVue(() => h(FileUpload, { label: 'Documents' }));

      expect(screen.getByLabelText('Documents')).toBe(getInput());
    });

    it('names the input with aria-label', async () => {
      await mountVue(() => h(FileUpload, { 'aria-label': 'Documents' }));

      expect(getInput()).toHaveAccessibleName('Documents');
    });

    it('describes the input with the hint', async () => {
      await mountVue(() => h(FileUpload, { label: 'Documents', hint: 'PDF, up to 5 MB.' }));

      expect(getInput()).toHaveAccessibleDescription('PDF, up to 5 MB.');
    });

    it('passes accept to the input', async () => {
      await mountVue(() => h(FileUpload, { label: 'Documents', accept: '.pdf' }));

      expect(getInput()).toHaveAttribute('accept', '.pdf');
    });

    it('puts class on the host', async () => {
      await mountVue(() => h(FileUpload, { label: 'Documents', class: 'wide' }));

      expect(getHost()).toHaveClass('wide');
    });

    it('passes other attributes to the input', async () => {
      await mountVue(() => h(FileUpload, { label: 'Documents', name: 'docs' }));

      expect(getInput()).toHaveAttribute('name', 'docs');
    });

    it('puts a translated message on the host', async () => {
      await mountVue(() => h(FileUpload, { label: 'Documents', messages: { valueMissing: 'Kies een bestand.' } }));

      expect(getHost()).toHaveAttribute('value-missing-message', 'Kies een bestand.');
    });

    it('raises no development error for correct use', async () => {
      await mountVue(() => h(FileUpload, { label: 'Documents', hint: 'PDF.', accept: '.pdf', multiple: true, maxFiles: 2 }));

      expect(getHost()).not.toHaveAttribute('data-artui-error');
    });
  });

  describe('v-model', () => {
    it('updates the model with the files the input keeps', async () => {
      await mountVue(createBoundUpload());

      pick(getInput(), [createFile('a.pdf'), createFile('b.png')]);
      await flush();

      expect(getBound()).toBe('a.pdf');
    });

    it('clears the input when the model is emptied', async () => {
      await mountVue(createBoundUpload());
      pick(getInput(), [createFile('a.pdf')]);
      await flush();

      screen.getByRole('button', { name: 'Clear' }).click();
      await nextTick();
      await flush();

      expect(getInput().files).toHaveLength(0);
    });

    it('keeps the list when the parent renders again', async () => {
      await mountVue(createBoundUpload());

      pick(getInput(), [createFile('a.pdf'), createFile('b.pdf')]);
      await flush();

      expect(screen.getAllByRole('listitem')).toHaveLength(2);
    });
  });

  describe('hydration', () => {
    it('hydrates without a mismatch', async () => {
      const { warnings } = await hydrateVue(() =>
        h(FileUpload, { label: 'Documents', hint: 'PDF.', accept: '.pdf', dropArea: true }),
      );

      expect(warnings).toEqual([]);
    });
  });
});

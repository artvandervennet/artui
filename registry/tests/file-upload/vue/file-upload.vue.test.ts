import { screen } from '@testing-library/dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { defineComponent, h, nextTick, ref } from 'vue';

import Field from '../../../components/field/vue/field.vue';
import FileUpload from '../../../components/file-upload/vue/file-upload.vue';
import { flush } from '../../helpers';
import { hydrateVue, mountVue } from '../../vue-helpers';
import { createFile, installFileListShim, pick } from '../file-list-shim';

import type { FieldControlAttributes } from '../../../components/field/vue/field.vue';
import type { VNode } from 'vue';

/** A FileUpload in a Field labelled `label`, with the slot's control bound on it. */
function inField(label: string, props: Record<string, unknown> = {}, fieldProps: Record<string, unknown> = {}): VNode {
  return h(Field, { label, ...fieldProps }, {
    default: ({ control }: { control: FieldControlAttributes }) => h(FileUpload, { ...control, ...props }),
  });
}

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
          inField('Documents', {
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
      await mountVue(() => inField('Documents'));

      expect(getInput()).toHaveAttribute('type', 'file');
    });

    it('names the input after the label of its Field', async () => {
      await mountVue(() => inField('Documents'));

      expect(screen.getByLabelText('Documents')).toBe(getInput());
    });

    it('describes the input with the hint', async () => {
      await mountVue(() => inField('Documents', {}, { hint: 'PDF, up to 5 MB.' }));

      expect(getInput()).toHaveAccessibleDescription('PDF, up to 5 MB.');
    });

    it('passes accept to the input', async () => {
      await mountVue(() => inField('Documents', { accept: '.pdf' }));

      expect(getInput()).toHaveAttribute('accept', '.pdf');
    });

    it('puts class on the host', async () => {
      await mountVue(() => inField('Documents', { class: 'wide' }));

      expect(getHost()).toHaveClass('wide');
    });

    it('passes other attributes to the input', async () => {
      await mountVue(() => inField('Documents', { name: 'docs' }));

      expect(getInput()).toHaveAttribute('name', 'docs');
    });

    it('puts a translated message on the host', async () => {
      await mountVue(() => inField('Documents', { messages: { valueMissing: 'Kies een bestand.' } }));

      expect(getHost()).toHaveAttribute('value-missing-message', 'Kies een bestand.');
    });

    it('raises no development error for correct use', async () => {
      await mountVue(() => inField('Documents', { accept: '.pdf', multiple: true, maxFiles: 2 }, { hint: 'PDF.' }));

      expect(document.querySelectorAll('[data-artui-error]')).toHaveLength(0);
    });

    it('shows the reason for a refused file in its Field', async () => {
      await mountVue(() => inField('Documents', { accept: '.pdf' }));

      pick(getInput(), [createFile('b.png')]);
      await flush();

      expect(getInput()).toHaveAccessibleDescription('b.png must be of type PDF.');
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
        inField('Documents', { accept: '.pdf', dropArea: true }, { hint: 'PDF.' }),
      );

      expect(warnings).toEqual([]);
    });
  });
});

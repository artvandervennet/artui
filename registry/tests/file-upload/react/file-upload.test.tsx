import { render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Field } from '../../../components/field/react/field';
import { FileUpload } from '../../../components/file-upload/react/file-upload';
import { flush, hydrate } from '../../helpers';
import { createFile, installFileListShim, pick } from '../file-list-shim';

import type { ReactElement } from 'react';

function getInput(): HTMLInputElement {
  return document.querySelector('artui-file-upload > input') as HTMLInputElement;
}

function getHost(): HTMLElement {
  return document.querySelector('artui-file-upload') as HTMLElement;
}

async function renderUpload(ui: ReactElement): Promise<void> {
  render(ui);
  await flush();
}

describe('FileUpload (React)', () => {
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
      await renderUpload(<Field label="Documents">{(control) => <FileUpload {...control} />}</Field>);

      expect(getInput()).toHaveAttribute('type', 'file');
    });

    it('names the input after the label of its Field', async () => {
      await renderUpload(<Field label="Documents">{(control) => <FileUpload {...control} />}</Field>);

      expect(screen.getByLabelText('Documents')).toBe(getInput());
    });

    it('describes the input with the hint of its Field', async () => {
      await renderUpload(<Field label="Documents" hint="PDF, up to 5 MB.">{(control) => <FileUpload {...control} />}</Field>);

      expect(getInput()).toHaveAccessibleDescription('PDF, up to 5 MB.');
    });

    it('passes accept to the input, so the picker offers those files first', async () => {
      await renderUpload(<Field label="Documents">{(control) => <FileUpload {...control} accept=".pdf" />}</Field>);

      expect(getInput()).toHaveAttribute('accept', '.pdf');
    });

    it('passes multiple to the input', async () => {
      await renderUpload(<Field label="Documents">{(control) => <FileUpload {...control} multiple />}</Field>);

      expect(getInput()).toHaveAttribute('multiple');
    });

    it('puts max-files on the host', async () => {
      await renderUpload(<Field label="Documents">{(control) => <FileUpload {...control} multiple maxFiles={3} />}</Field>);

      expect(getHost()).toHaveAttribute('max-files', '3');
    });

    it('puts max-size on the host', async () => {
      await renderUpload(<Field label="Documents">{(control) => <FileUpload {...control} maxSize={1000} />}</Field>);

      expect(getHost()).toHaveAttribute('max-size', '1000');
    });

    it('turns on the drop area', async () => {
      await renderUpload(<Field label="Documents">{(control) => <FileUpload {...control} dropArea />}</Field>);

      expect(getHost()).toHaveAttribute('drop-area');
    });

    it('puts a translated message on the host', async () => {
      await renderUpload(<Field label="Documents">{(control) => <FileUpload {...control} messages={{ valueMissing: 'Kies een bestand.' }} />}</Field>);

      expect(getHost()).toHaveAttribute('value-missing-message', 'Kies een bestand.');
    });

    it('puts className on the host', async () => {
      await renderUpload(<Field label="Documents">{(control) => <FileUpload {...control} className="wide" />}</Field>);

      expect(getHost()).toHaveClass('wide');
    });

    it('forwards the ref to the input', async () => {
      const ref = createRef<HTMLInputElement>();

      await renderUpload(<Field label="Documents">{(control) => <FileUpload {...control} ref={ref} />}</Field>);

      expect(ref.current).toBe(getInput());
    });

    it('describes the input with the error of its Field', async () => {
      await renderUpload(<Field label="Documents" error="The upload failed.">{(control) => <FileUpload {...control} />}</Field>);

      expect(getInput()).toHaveAccessibleDescription('The upload failed.');
    });

    it('marks the input invalid while its Field has an error', async () => {
      await renderUpload(<Field label="Documents" error="The upload failed.">{(control) => <FileUpload {...control} />}</Field>);

      expect(getInput()).toHaveAttribute('aria-invalid', 'true');
    });

    it('raises no development error for correct use', async () => {
      await renderUpload(
        <Field label="Documents" hint="PDF.">{(control) => <FileUpload {...control} accept=".pdf" multiple maxFiles={2} />}</Field>,
      );

      expect(document.querySelectorAll('[data-artui-error]')).toHaveLength(0);
    });
  });

  describe('choosing files', () => {
    it('calls onFilesChange with the files the input keeps', async () => {
      const onFilesChange = vi.fn();
      await renderUpload(<Field label="Documents">{(control) => <FileUpload {...control} accept=".pdf" multiple onFilesChange={onFilesChange} />}</Field>);

      pick(getInput(), [createFile('a.pdf'), createFile('b.png')]);
      await flush();

      expect(onFilesChange.mock.calls[0]?.[0].map((file: File) => file.name)).toEqual(['a.pdf']);
    });

    it('shows the reason for a refused file in its Field', async () => {
      await renderUpload(<Field label="Documents">{(control) => <FileUpload {...control} accept=".pdf" />}</Field>);

      pick(getInput(), [createFile('b.png')]);
      await flush();

      expect(getInput()).toHaveAccessibleDescription('b.png must be of type PDF.');
    });

    it('lists the chosen files', async () => {
      await renderUpload(<Field label="Documents">{(control) => <FileUpload {...control} multiple />}</Field>);

      pick(getInput(), [createFile('a.pdf'), createFile('b.pdf')]);
      await flush();

      expect(screen.getAllByRole('listitem')).toHaveLength(2);
    });

    it('keeps the list when the component renders again', async () => {
      const { rerender } = render(<Field label="Documents">{(control) => <FileUpload {...control} multiple />}</Field>);
      await flush();
      pick(getInput(), [createFile('a.pdf')]);
      await flush();

      rerender(<Field label="Documents" hint="Any file.">{(control) => <FileUpload {...control} multiple />}</Field>);
      await flush();

      expect(screen.getAllByRole('listitem')).toHaveLength(1);
    });
  });

  describe('server rendering', () => {
    it('renders a labelled file input that submits without script', () => {
      const html = renderToString(<Field id="docs" label="Documents">{(control) => <FileUpload {...control} name="docs" />}</Field>);

      expect(html).toBe(
        '<artui-field data-artui-hydrating=""><label id="_R_0_label" for="docs" class="artui-field-label">Documents</label><p id="_R_0_error" class="artui-field-error" data-artui-error-message=""></p><artui-file-upload><input id="docs" aria-invalid="false" type="file" aria-labelledby="_R_0_label" name="docs"/><ul data-artui-file-list="" hidden=""></ul></artui-file-upload></artui-field>',
      );
    });

    it('hydrates without a mismatch', async () => {
      const onRecoverableError = vi.fn();

      await hydrate(<Field label="Documents" hint="PDF.">{(control) => <FileUpload {...control} accept=".pdf" dropArea />}</Field>, {
        onRecoverableError,
      });

      expect(onRecoverableError).not.toHaveBeenCalled();
    });
  });
});

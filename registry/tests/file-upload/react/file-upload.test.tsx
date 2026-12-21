import { render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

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
      await renderUpload(<FileUpload label="Documents" />);

      expect(getInput()).toHaveAttribute('type', 'file');
    });

    it('names the input after the label prop', async () => {
      await renderUpload(<FileUpload label="Documents" />);

      expect(screen.getByLabelText('Documents')).toBe(getInput());
    });

    it('names the input with aria-label', async () => {
      await renderUpload(<FileUpload aria-label="Documents" />);

      expect(getInput()).toHaveAccessibleName('Documents');
    });

    it('describes the input with the hint', async () => {
      await renderUpload(<FileUpload label="Documents" hint="PDF, up to 5 MB." />);

      expect(getInput()).toHaveAccessibleDescription('PDF, up to 5 MB.');
    });

    it('passes accept to the input, so the picker offers those files first', async () => {
      await renderUpload(<FileUpload label="Documents" accept=".pdf" />);

      expect(getInput()).toHaveAttribute('accept', '.pdf');
    });

    it('passes multiple to the input', async () => {
      await renderUpload(<FileUpload label="Documents" multiple />);

      expect(getInput()).toHaveAttribute('multiple');
    });

    it('puts max-files on the host', async () => {
      await renderUpload(<FileUpload label="Documents" multiple maxFiles={3} />);

      expect(getHost()).toHaveAttribute('max-files', '3');
    });

    it('puts max-size on the host', async () => {
      await renderUpload(<FileUpload label="Documents" maxSize={1000} />);

      expect(getHost()).toHaveAttribute('max-size', '1000');
    });

    it('turns on the drop area', async () => {
      await renderUpload(<FileUpload label="Documents" dropArea />);

      expect(getHost()).toHaveAttribute('drop-area');
    });

    it('puts a translated message on the host', async () => {
      await renderUpload(<FileUpload label="Documents" messages={{ valueMissing: 'Kies een bestand.' }} />);

      expect(getHost()).toHaveAttribute('value-missing-message', 'Kies een bestand.');
    });

    it('puts className on the host', async () => {
      await renderUpload(<FileUpload label="Documents" className="wide" />);

      expect(getHost()).toHaveClass('wide');
    });

    it('forwards the ref to the input', async () => {
      const ref = createRef<HTMLInputElement>();

      await renderUpload(<FileUpload label="Documents" ref={ref} />);

      expect(ref.current).toBe(getInput());
    });

    it('shows the error prop above the input', async () => {
      await renderUpload(<FileUpload label="Documents" error="The upload failed." />);

      expect(getInput()).toHaveAccessibleDescription('The upload failed.');
    });

    it('marks the input invalid for the error prop', async () => {
      await renderUpload(<FileUpload label="Documents" error="The upload failed." />);

      expect(getInput()).toHaveAttribute('aria-invalid', 'true');
    });

    it('raises no development error for correct use', async () => {
      await renderUpload(<FileUpload label="Documents" hint="PDF." accept=".pdf" multiple maxFiles={2} />);

      expect(getHost()).not.toHaveAttribute('data-artui-error');
    });
  });

  describe('choosing files', () => {
    it('calls onFilesChange with the files the input keeps', async () => {
      const onFilesChange = vi.fn();
      await renderUpload(<FileUpload label="Documents" accept=".pdf" multiple onFilesChange={onFilesChange} />);

      pick(getInput(), [createFile('a.pdf'), createFile('b.png')]);
      await flush();

      expect(onFilesChange.mock.calls[0]?.[0].map((file: File) => file.name)).toEqual(['a.pdf']);
    });

    it('lists the chosen files', async () => {
      await renderUpload(<FileUpload label="Documents" multiple />);

      pick(getInput(), [createFile('a.pdf'), createFile('b.pdf')]);
      await flush();

      expect(screen.getAllByRole('listitem')).toHaveLength(2);
    });

    it('keeps the list when the component renders again', async () => {
      const { rerender } = render(<FileUpload label="Documents" multiple />);
      await flush();
      pick(getInput(), [createFile('a.pdf')]);
      await flush();

      rerender(<FileUpload label="Documents" multiple hint="Any file." />);
      await flush();

      expect(screen.getAllByRole('listitem')).toHaveLength(1);
    });
  });

  describe('server rendering', () => {
    it('renders a labelled file input that submits without script', () => {
      const html = renderToString(<FileUpload id="docs" label="Documents" name="docs" />);

      expect(html).toBe(
        '<artui-file-upload><label for="docs">Documents</label><p id="_R_0_error" data-artui-error-message=""></p><input id="docs" type="file" aria-invalid="false" name="docs"/><ul data-artui-file-list="" hidden=""></ul></artui-file-upload>',
      );
    });

    it('hydrates without a mismatch', async () => {
      const onRecoverableError = vi.fn();

      await hydrate(<FileUpload label="Documents" hint="PDF." accept=".pdf" dropArea />, { onRecoverableError });

      expect(onRecoverableError).not.toHaveBeenCalled();
    });
  });
});

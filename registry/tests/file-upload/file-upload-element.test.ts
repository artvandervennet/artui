import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import '../../components/field/field-element';
import '../../components/file-upload/file-upload-element';
import { flush, mount } from '../helpers';
import { createDragEvent, createFile, installFileListShim, pick } from './file-list-shim';

import type { ArtuiFileUploadElement, FileUploadChangeDetail } from '../../components/file-upload/file-upload-element';

const LABEL = '<label for="docs">Documents</label>';
const HINT = '<p id="docs-hint" data-artui-hint>PDF, up to 1 MB.</p>';
const ERROR_MESSAGE = '<p id="docs-error" data-artui-error-message></p>';
const LIST = '<ul data-artui-file-list></ul>';

interface PageOptions {
  host?: string;
  input?: string;
  inner?: string;
  /** What the field holds before the file upload. */
  texts?: string;
}

function upload({ host = 'locale="en"', input = 'multiple', inner, texts = `${LABEL}${HINT}${ERROR_MESSAGE}` }: PageOptions = {}): string {
  const content = inner ?? `<input id="docs" type="file" name="docs" ${input}>${LIST}`;
  return `<artui-field>${texts}<artui-file-upload ${host}>${content}</artui-file-upload></artui-field>`;
}

function form(inner: string): string {
  return `<form>${inner}<button type="submit">Send</button></form>`;
}

function getHost(): ArtuiFileUploadElement {
  return document.querySelector('artui-file-upload') as ArtuiFileUploadElement;
}

function getInput(): HTMLInputElement {
  return document.getElementById('docs') as HTMLInputElement;
}

function getErrorMessage(): HTMLElement {
  return document.querySelector('[data-artui-error-message]') as HTMLElement;
}

function getList(): HTMLUListElement {
  return getHost().querySelector('[data-artui-file-list]') as HTMLUListElement;
}

function getRows(): HTMLLIElement[] {
  return [...getList().querySelectorAll('li')];
}

function getRemoveButtons(): HTMLButtonElement[] {
  return [...getList().querySelectorAll('button')];
}

function getChosenNames(): string[] {
  return [...(getInput().files ?? [])].map((file) => file.name);
}

function getLiveRegion(): Element {
  return getHost().shadowRoot?.querySelector('[role="status"]') as Element;
}

async function choose(...files: File[]): Promise<void> {
  pick(getInput(), files);
  await flush();
}

async function drop(...files: File[]): Promise<Event> {
  const event = createDragEvent('drop', files);
  getInput().dispatchEvent(event);
  await flush();
  return event;
}

async function remove(index: number): Promise<void> {
  getRemoveButtons()[index]?.click();
  await flush();
}

/** Mounts with fake timers on: `mount` waits for a timer that would never run. */
async function mountWithFakeTimers(html: string): Promise<void> {
  vi.useFakeTimers();
  document.body.innerHTML = html;
  await vi.advanceTimersByTimeAsync(0);
}

async function chooseWithFakeTimers(...files: File[]): Promise<void> {
  pick(getInput(), files);
  await vi.advanceTimersByTimeAsync(600);
}

describe('<artui-file-upload>', () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;
  let warnSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    installFileListShim();
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    errorSpy.mockRestore();
    warnSpy.mockRestore();
    vi.useRealTimers();
    document.body.innerHTML = '';
  });

  describe('wiring', () => {
    it('describes the input with the hint', async () => {
      await mount(upload(), 'artui-file-upload');

      expect(getInput()).toHaveAttribute('aria-describedby', 'docs-hint');
    });

    it('keeps ids the page already put in aria-describedby', async () => {
      await mount(upload({ input: 'multiple aria-describedby="note"' }), 'artui-file-upload');

      expect(getInput()).toHaveAttribute('aria-describedby', 'note docs-hint');
    });

    it('marks the input valid before anything is chosen', async () => {
      await mount(upload(), 'artui-file-upload');

      expect(getInput()).toHaveAttribute('aria-invalid', 'false');
    });

    it('adds a file list after the input when the page has none', async () => {
      await mount(upload({ inner: '<input id="docs" type="file">' }), 'artui-file-upload');

      expect(getInput().nextElementSibling).toHaveAttribute('data-artui-file-list');
    });

    it('gives the file list the list role, which Safari drops from an unstyled list', async () => {
      await mount(upload(), 'artui-file-upload');

      expect(getList()).toHaveAttribute('role', 'list');
    });

    it('hides the empty file list', async () => {
      await mount(upload(), 'artui-file-upload');

      expect(getList()).toHaveAttribute('hidden');
    });
  });

  describe('the file list', () => {
    it('lists each chosen file', async () => {
      await mount(upload(), 'artui-file-upload');

      await choose(createFile('a.pdf'), createFile('b.pdf'));

      expect(getRows()).toHaveLength(2);
    });

    it('shows the list once a file is chosen', async () => {
      await mount(upload(), 'artui-file-upload');

      await choose(createFile('a.pdf'));

      expect(getList()).not.toHaveAttribute('hidden');
    });

    it('shows the file name', async () => {
      await mount(upload(), 'artui-file-upload');

      await choose(createFile('report.pdf'));

      expect(getList().querySelector('[data-artui-file-name]')).toHaveTextContent('report.pdf');
    });

    it('writes a file name as text, never as markup', async () => {
      await mount(upload(), 'artui-file-upload');

      await choose(createFile('<img src=x onerror=alert(1)>.pdf'));

      expect(getList().querySelector('img')).toBeNull();
    });

    it('shows the size in the page language', async () => {
      await mount(upload(), 'artui-file-upload');

      await choose(createFile('report.pdf', 1_500_000));

      expect(getList().querySelector('[data-artui-file-size]')).toHaveTextContent('1.5 MB');
    });

    it('writes the size in the locale attribute', async () => {
      await mount(upload({ host: 'locale="nl-BE"' }), 'artui-file-upload');

      await choose(createFile('report.pdf', 1_500_000));

      expect(getList().querySelector('[data-artui-file-size]')).toHaveTextContent('1,5 MB');
    });

    it('names each remove button after its file', async () => {
      await mount(upload(), 'artui-file-upload');

      await choose(createFile('report.pdf'));

      expect(getRemoveButtons()[0]).toHaveAccessibleName('Remove report.pdf');
    });

    it('shows the remove label without the file name as the button text', async () => {
      await mount(upload(), 'artui-file-upload');

      await choose(createFile('report.pdf'));

      expect(getRemoveButtons()[0]).toHaveTextContent('Remove');
    });

    it('takes a translated remove label', async () => {
      await mount(upload({ host: 'locale="nl-BE" remove-label="{name} verwijderen"' }), 'artui-file-upload');

      await choose(createFile('verslag.pdf'));

      expect(getRemoveButtons()[0]).toHaveAccessibleName('verslag.pdf verwijderen');
    });

    it('makes the remove buttons plain buttons, not submit buttons', async () => {
      await mount(upload(), 'artui-file-upload');

      await choose(createFile('report.pdf'));

      expect(getRemoveButtons()[0]).toHaveAttribute('type', 'button');
    });

    it('disables the remove buttons while the input is disabled', async () => {
      await mount(upload({ input: 'multiple disabled' }), 'artui-file-upload');

      await choose(createFile('report.pdf'));

      expect(getRemoveButtons()[0]).toBeDisabled();
    });
  });

  describe('removing a file', () => {
    it('takes the file off the input', async () => {
      await mount(upload(), 'artui-file-upload');
      await choose(createFile('a.pdf'), createFile('b.pdf'), createFile('c.pdf'));

      await remove(1);

      expect(getChosenNames()).toEqual(['a.pdf', 'c.pdf']);
    });

    it('takes the row out of the list', async () => {
      await mount(upload(), 'artui-file-upload');
      await choose(createFile('a.pdf'), createFile('b.pdf'));

      await remove(0);

      expect(getRows()).toHaveLength(1);
    });

    it('moves focus to the next remove button', async () => {
      await mount(upload(), 'artui-file-upload');
      await choose(createFile('a.pdf'), createFile('b.pdf'), createFile('c.pdf'));
      getRemoveButtons()[1]?.focus();

      await remove(1);

      expect(document.activeElement).toHaveAccessibleName('Remove c.pdf');
    });

    it('moves focus to the previous remove button when the last one goes', async () => {
      await mount(upload(), 'artui-file-upload');
      await choose(createFile('a.pdf'), createFile('b.pdf'));
      getRemoveButtons()[1]?.focus();

      await remove(1);

      expect(document.activeElement).toHaveAccessibleName('Remove a.pdf');
    });

    it('moves focus to the input when the list is empty', async () => {
      await mount(upload(), 'artui-file-upload');
      await choose(createFile('a.pdf'));
      getRemoveButtons()[0]?.focus();

      await remove(0);

      expect(document.activeElement).toBe(getInput());
    });

    it('fires change on the input, as a choice in the picker does', async () => {
      await mount(upload(), 'artui-file-upload');
      await choose(createFile('a.pdf'), createFile('b.pdf'));
      const onChange = vi.fn();
      getInput().addEventListener('change', onChange);

      await remove(0);

      expect(onChange).toHaveBeenCalledOnce();
    });

    it('announces the removed file', async () => {
      await mountWithFakeTimers(upload());
      await chooseWithFakeTimers(createFile('a.pdf'), createFile('b.pdf'));

      getRemoveButtons()[0]?.click();
      await vi.advanceTimersByTimeAsync(600);

      expect(getLiveRegion()).toHaveTextContent('a.pdf removed');
    });

    it('announces in the removed message the page gives', async () => {
      await mountWithFakeTimers(upload({ host: 'removed-message="{name} verwijderd"' }));
      await chooseWithFakeTimers(createFile('a.pdf'), createFile('b.pdf'));

      getRemoveButtons()[0]?.click();
      await vi.advanceTimersByTimeAsync(600);

      expect(getLiveRegion()).toHaveTextContent('a.pdf verwijderd');
    });
  });

  describe('announcing a choice', () => {
    it('announces the number of files chosen', async () => {
      await mountWithFakeTimers(upload());

      await chooseWithFakeTimers(createFile('a.pdf'), createFile('b.pdf'));

      expect(getLiveRegion()).toHaveTextContent('2 files chosen');
    });

    it('announces the name of a single file', async () => {
      await mountWithFakeTimers(upload());

      await chooseWithFakeTimers(createFile('report.pdf'));

      expect(getLiveRegion()).toHaveTextContent('report.pdf chosen');
    });

    it('announces in the chosen message the page gives', async () => {
      await mountWithFakeTimers(upload({ host: 'chosen-message="{count} bestanden gekozen"' }));

      await chooseWithFakeTimers(createFile('a.pdf'), createFile('b.pdf'));

      expect(getLiveRegion()).toHaveTextContent('2 bestanden gekozen');
    });

    it('announces the error with the choice, in one message', async () => {
      await mountWithFakeTimers(upload({ input: 'multiple accept=".pdf"' }));

      await chooseWithFakeTimers(createFile('a.pdf'), createFile('photo.png'));

      expect(getLiveRegion()).toHaveTextContent('a.pdf chosen. photo.png must be of type PDF.');
    });

    it('waits before announcing, so the input the picker returns focus to is read first', async () => {
      await mountWithFakeTimers(upload());

      pick(getInput(), [createFile('a.pdf')]);
      await vi.advanceTimersByTimeAsync(100);

      expect(getLiveRegion()).toHaveTextContent('');
    });
  });

  describe('the change event', () => {
    it('fires artui-change with the files a choice keeps', async () => {
      await mount(upload({ input: 'multiple accept=".pdf"' }), 'artui-file-upload');
      const onChange = vi.fn();
      getHost().addEventListener('artui-change', (event) =>
        onChange((event as CustomEvent<FileUploadChangeDetail>).detail.files.map((file) => file.name)),
      );

      await choose(createFile('a.pdf'), createFile('b.png'));

      expect(onChange).toHaveBeenCalledWith(['a.pdf']);
    });

    it('fires artui-change after a remove', async () => {
      await mount(upload(), 'artui-file-upload');
      await choose(createFile('a.pdf'), createFile('b.pdf'));
      const onChange = vi.fn();
      getHost().addEventListener('artui-change', (event) =>
        onChange((event as CustomEvent<FileUploadChangeDetail>).detail.files.map((file) => file.name)),
      );

      await remove(0);

      expect(onChange).toHaveBeenCalledWith(['b.pdf']);
    });

    it('exposes the kept files on the host', async () => {
      await mount(upload(), 'artui-file-upload');

      await choose(createFile('a.pdf'));

      expect(getHost().files.map((file) => file.name)).toEqual(['a.pdf']);
    });

    it('puts files set on the host on the input', async () => {
      await mount(upload(), 'artui-file-upload');

      getHost().files = [createFile('a.pdf'), createFile('b.pdf')];
      await flush();

      expect(getChosenNames()).toEqual(['a.pdf', 'b.pdf']);
    });

    it('fires no artui-change for files set on the host', async () => {
      await mount(upload(), 'artui-file-upload');
      const onChange = vi.fn();
      getHost().addEventListener('artui-change', onChange);

      getHost().files = [createFile('a.pdf')];
      await flush();

      expect(onChange).not.toHaveBeenCalled();
    });
  });

  describe('checking the files', () => {
    it('keeps a file of a type accept does not list off the input', async () => {
      await mount(upload({ input: 'multiple accept=".pdf"' }), 'artui-file-upload');

      await choose(createFile('a.pdf'), createFile('photo.png'));

      expect(getChosenNames()).toEqual(['a.pdf']);
    });

    it('lists a refused file with its reason', async () => {
      await mount(upload({ input: 'multiple accept=".pdf"' }), 'artui-file-upload');

      await choose(createFile('photo.png'));

      expect(getList().querySelector('[data-artui-file-error]')).toHaveTextContent('photo.png must be of type PDF.');
    });

    it('marks the row of a refused file', async () => {
      await mount(upload({ input: 'multiple accept=".pdf"' }), 'artui-file-upload');

      await choose(createFile('photo.png'));

      expect(getRows()[0]).toHaveAttribute('data-invalid');
    });

    it('shows the reason in the error message above the input at once', async () => {
      await mount(upload({ input: 'multiple accept=".pdf"' }), 'artui-file-upload');

      await choose(createFile('photo.png'));

      expect(getErrorMessage()).toHaveTextContent('photo.png must be of type PDF.');
    });

    it('marks the input invalid while a refused file is listed', async () => {
      await mount(upload({ input: 'multiple accept=".pdf"' }), 'artui-file-upload');

      await choose(createFile('photo.png'));

      expect(getInput()).toHaveAttribute('aria-invalid', 'true');
    });

    it('adds the error message to the description while it shows', async () => {
      await mount(upload({ input: 'multiple accept=".pdf"' }), 'artui-file-upload');

      await choose(createFile('photo.png'));

      expect(getInput()).toHaveAttribute('aria-describedby', 'docs-hint docs-error');
    });

    it('stops a submit while a refused file is listed', async () => {
      await mount(upload({ input: 'multiple accept=".pdf"' }), 'artui-file-upload');

      await choose(createFile('photo.png'));

      expect(getInput().validity.customError).toBe(true);
    });

    it('clears the error once the refused file is removed', async () => {
      await mount(upload({ input: 'multiple accept=".pdf"' }), 'artui-file-upload');
      await choose(createFile('a.pdf'), createFile('photo.png'));

      await remove(1);

      expect(getErrorMessage()).toHaveTextContent('');
    });

    it('keeps the kept files when a refused file is removed', async () => {
      await mount(upload({ input: 'multiple accept=".pdf"' }), 'artui-file-upload');
      await choose(createFile('a.pdf'), createFile('photo.png'));

      await remove(1);

      expect(getChosenNames()).toEqual(['a.pdf']);
    });

    it('accepts a file by its MIME type', async () => {
      await mount(upload({ input: 'multiple accept="application/pdf"' }), 'artui-file-upload');

      await choose(createFile('report', 10, 'application/pdf'));

      expect(getChosenNames()).toEqual(['report']);
    });

    it('accepts a file by a MIME wildcard', async () => {
      await mount(upload({ input: 'multiple accept="image/*"' }), 'artui-file-upload');

      await choose(createFile('photo.png', 10, 'image/png'));

      expect(getChosenNames()).toEqual(['photo.png']);
    });

    it('matches an extension whatever its case', async () => {
      await mount(upload({ input: 'multiple accept=".pdf"' }), 'artui-file-upload');

      await choose(createFile('REPORT.PDF'));

      expect(getChosenNames()).toEqual(['REPORT.PDF']);
    });

    it('lists the accepted types in the message', async () => {
      await mount(upload({ input: 'multiple accept=".pdf,.docx,image/*"' }), 'artui-file-upload');

      await choose(createFile('notes.txt'));

      expect(getErrorMessage()).toHaveTextContent('notes.txt must be of type PDF, DOCX, or image.');
    });

    it('writes a short MIME subtype as its name and a long one in full', async () => {
      await mount(upload({ input: 'accept="image/jpeg,image/svg+xml"' }), 'artui-file-upload');

      await choose(createFile('notes.txt'));

      expect(getErrorMessage()).toHaveTextContent('notes.txt must be of type JPEG or image/svg+xml.');
    });

    it('writes text/plain as "text"', async () => {
      await mount(upload({ input: 'accept="text/plain"' }), 'artui-file-upload');

      await choose(createFile('a.pdf'));

      expect(getErrorMessage()).toHaveTextContent('a.pdf must be of type text.');
    });

    it('refuses a file larger than max-size', async () => {
      await mount(upload({ host: 'locale="en" max-size="1000000"' }), 'artui-file-upload');

      await choose(createFile('big.pdf', 2_000_000));

      expect(getErrorMessage()).toHaveTextContent('big.pdf must be smaller than 1 MB.');
    });

    it('keeps a file of exactly max-size', async () => {
      await mount(upload({ host: 'locale="en" max-size="1000"' }), 'artui-file-upload');

      await choose(createFile('a.pdf', 1000));

      expect(getChosenNames()).toEqual(['a.pdf']);
    });

    it('refuses the files past max-files', async () => {
      await mount(upload({ host: 'locale="en" max-files="2"' }), 'artui-file-upload');

      await choose(createFile('a.pdf'), createFile('b.pdf'), createFile('c.pdf'));

      expect(getChosenNames()).toEqual(['a.pdf', 'b.pdf']);
    });

    it('says how many files can be chosen', async () => {
      await mount(upload({ host: 'locale="en" max-files="2"' }), 'artui-file-upload');

      await choose(createFile('a.pdf'), createFile('b.pdf'), createFile('c.pdf'));

      expect(getErrorMessage()).toHaveTextContent('Choose up to 2 files.');
    });

    it('takes the messages the page gives', async () => {
      await mount(
        upload({ host: 'locale="nl-BE" max-size="1000" too-large-message="{name} is groter dan {max}."' }),
        'artui-file-upload',
      );

      await choose(createFile('groot.pdf', 2000));

      expect(getErrorMessage()).toHaveTextContent('groot.pdf is groter dan 1 kB.');
    });

    it('lets an error from the app on the field win over its own messages', async () => {
      await mount(upload({ input: 'multiple accept=".pdf"' }), 'artui-file-upload');
      await choose(createFile('photo.png'));

      document.querySelector('artui-field')?.setAttribute('error', 'The upload failed.');
      await flush();

      expect(getErrorMessage()).toHaveTextContent('The upload failed.');
    });

    it('replaces the files and their errors with a new choice, as the picker does', async () => {
      await mount(upload({ input: 'multiple accept=".pdf"' }), 'artui-file-upload');
      await choose(createFile('photo.png'));

      await choose(createFile('b.pdf'));

      expect(getErrorMessage()).toHaveTextContent('');
    });
  });

  describe('a single-file input', () => {
    it('keeps the first of several dropped files', async () => {
      await mount(upload({ host: 'locale="en" drop-area', input: '' }), 'artui-file-upload');

      await drop(createFile('a.pdf'), createFile('b.pdf'));

      expect(getChosenNames()).toEqual(['a.pdf']);
    });

    it('says to choose one file', async () => {
      await mount(upload({ host: 'locale="en" drop-area', input: '' }), 'artui-file-upload');

      await drop(createFile('a.pdf'), createFile('b.pdf'));

      expect(getErrorMessage()).toHaveTextContent('Choose one file.');
    });
  });

  describe('required', () => {
    it('shows no error before the person has done anything', async () => {
      await mount(upload({ input: 'multiple required' }), 'artui-file-upload');

      expect(getErrorMessage()).toHaveTextContent('');
    });

    it('shows the missing message on a failed submit', async () => {
      await mount(form(upload({ input: 'multiple required' })), 'artui-file-upload');

      getInput().dispatchEvent(new Event('invalid', { cancelable: true }));
      await flush();

      expect(getErrorMessage()).toHaveTextContent('Select a file.');
    });

    it('focuses the input on a failed submit', async () => {
      await mount(form(upload({ input: 'multiple required' })), 'artui-file-upload');

      getInput().dispatchEvent(new Event('invalid', { cancelable: true }));
      await flush();

      expect(document.activeElement).toBe(getInput());
    });

    it('stops the browser showing its own bubble', async () => {
      await mount(form(upload({ input: 'multiple required' })), 'artui-file-upload');
      const event = new Event('invalid', { cancelable: true });

      getInput().dispatchEvent(event);

      expect(event.defaultPrevented).toBe(true);
    });

    it('shows the missing message once the last file is removed', async () => {
      await mount(upload({ input: 'multiple required' }), 'artui-file-upload');
      await choose(createFile('a.pdf'));

      await remove(0);

      expect(getErrorMessage()).toHaveTextContent('Select a file.');
    });

    it('takes a translated missing message', async () => {
      await mount(form(upload({ host: 'value-missing-message="Kies een bestand."', input: 'multiple required' })), 'artui-file-upload');

      getInput().dispatchEvent(new Event('invalid', { cancelable: true }));
      await flush();

      expect(getErrorMessage()).toHaveTextContent('Kies een bestand.');
    });
  });

  describe('form reset', () => {
    it('empties the list', async () => {
      await mount(form(upload()), 'artui-file-upload');
      await choose(createFile('a.pdf'));

      (document.querySelector('form') as HTMLFormElement).reset();
      await flush();
      await flush();

      expect(getRows()).toHaveLength(0);
    });
  });

  describe('the drop area', () => {
    it('puts dropped files on the input', async () => {
      await mount(upload({ host: 'locale="en" drop-area' }), 'artui-file-upload');

      await drop(createFile('a.pdf'), createFile('b.pdf'));

      expect(getChosenNames()).toEqual(['a.pdf', 'b.pdf']);
    });

    it('checks dropped files against accept', async () => {
      await mount(upload({ host: 'locale="en" drop-area', input: 'multiple accept=".pdf"' }), 'artui-file-upload');

      await drop(createFile('photo.png'));

      expect(getChosenNames()).toEqual([]);
    });

    it('stops the browser opening the dropped file', async () => {
      await mount(upload({ host: 'locale="en" drop-area' }), 'artui-file-upload');

      const event = await drop(createFile('a.pdf'));

      expect(event.defaultPrevented).toBe(true);
    });

    it('fires change on the input after a drop', async () => {
      await mount(upload({ host: 'locale="en" drop-area' }), 'artui-file-upload');
      const onChange = vi.fn();
      getInput().addEventListener('change', onChange);

      await drop(createFile('a.pdf'));

      expect(onChange).toHaveBeenCalledOnce();
    });

    it('accepts the drag over it', async () => {
      await mount(upload({ host: 'locale="en" drop-area' }), 'artui-file-upload');
      const event = createDragEvent('dragover', [createFile('a.pdf')]);

      getHost().dispatchEvent(event);

      expect(event.defaultPrevented).toBe(true);
    });

    it('marks the host while files are dragged over it', async () => {
      await mount(upload({ host: 'locale="en" drop-area' }), 'artui-file-upload');

      getInput().dispatchEvent(createDragEvent('dragenter', [createFile('a.pdf')]));

      expect(getHost()).toHaveAttribute('data-dragging');
    });

    it('keeps the mark while the drag moves between its children', async () => {
      await mount(upload({ host: 'locale="en" drop-area' }), 'artui-file-upload');
      getHost().dispatchEvent(createDragEvent('dragenter', [createFile('a.pdf')]));

      getInput().dispatchEvent(createDragEvent('dragenter', [createFile('a.pdf')]));
      getHost().dispatchEvent(createDragEvent('dragleave', [createFile('a.pdf')]));

      expect(getHost()).toHaveAttribute('data-dragging');
    });

    it('drops the mark when the drag leaves', async () => {
      await mount(upload({ host: 'locale="en" drop-area' }), 'artui-file-upload');
      getHost().dispatchEvent(createDragEvent('dragenter', [createFile('a.pdf')]));

      getHost().dispatchEvent(createDragEvent('dragleave', [createFile('a.pdf')]));

      expect(getHost()).not.toHaveAttribute('data-dragging');
    });

    it('drops the mark after a drop', async () => {
      await mount(upload({ host: 'locale="en" drop-area' }), 'artui-file-upload');
      getHost().dispatchEvent(createDragEvent('dragenter', [createFile('a.pdf')]));

      await drop(createFile('a.pdf'));

      expect(getHost()).not.toHaveAttribute('data-dragging');
    });

    it('ignores a drag of text, not files', async () => {
      await mount(upload({ host: 'locale="en" drop-area' }), 'artui-file-upload');

      getHost().dispatchEvent(createDragEvent('dragenter'));

      expect(getHost()).not.toHaveAttribute('data-dragging');
    });

    it('ignores drops while the input is disabled', async () => {
      await mount(upload({ host: 'locale="en" drop-area', input: 'multiple disabled' }), 'artui-file-upload');

      await drop(createFile('a.pdf'));

      expect(getChosenNames()).toEqual([]);
    });

    it('ignores drops without drop-area', async () => {
      await mount(upload(), 'artui-file-upload');

      await drop(createFile('a.pdf'));

      expect(getChosenNames()).toEqual([]);
    });

    it('stops a drop just outside it from opening the file once a drag has reached it', async () => {
      await mount(`${upload({ host: 'locale="en" drop-area' })}<p id="outside">Outside</p>`, 'artui-file-upload');
      getHost().dispatchEvent(createDragEvent('dragenter', [createFile('a.pdf')]));
      const event = createDragEvent('drop', [createFile('a.pdf')]);

      document.getElementById('outside')?.dispatchEvent(event);

      expect(event.defaultPrevented).toBe(true);
    });

    it('leaves drops elsewhere alone when no drag has reached it', async () => {
      await mount(`${upload({ host: 'locale="en" drop-area' })}<p id="outside">Outside</p>`, 'artui-file-upload');
      const event = createDragEvent('drop', [createFile('a.pdf')]);

      document.getElementById('outside')?.dispatchEvent(event);

      expect(event.defaultPrevented).toBe(false);
    });

    it('still stops a near miss after the drag has left it', async () => {
      await mount(`${upload({ host: 'locale="en" drop-area' })}<p id="outside">Outside</p>`, 'artui-file-upload');
      getHost().dispatchEvent(createDragEvent('dragenter', [createFile('a.pdf')]));
      getHost().dispatchEvent(createDragEvent('dragleave', [createFile('a.pdf')]));
      const event = createDragEvent('drop', [createFile('a.pdf')]);

      document.getElementById('outside')?.dispatchEvent(event);

      expect(event.defaultPrevented).toBe(true);
    });

    it('leaves a drop on another file input to that input', async () => {
      await mount(`${upload({ host: 'locale="en" drop-area' })}<input id="other" type="file">`, 'artui-file-upload');
      getHost().dispatchEvent(createDragEvent('dragenter', [createFile('a.pdf')]));
      const event = createDragEvent('drop', [createFile('a.pdf')]);

      document.getElementById('other')?.dispatchEvent(event);

      expect(event.defaultPrevented).toBe(false);
    });

    it('lets later drops elsewhere through once a drop has ended the drag', async () => {
      await mount(`${upload({ host: 'locale="en" drop-area' })}<p id="outside">Outside</p>`, 'artui-file-upload');
      getHost().dispatchEvent(createDragEvent('dragenter', [createFile('a.pdf')]));
      document.getElementById('outside')?.dispatchEvent(createDragEvent('drop', [createFile('a.pdf')]));
      const event = createDragEvent('drop', [createFile('b.pdf')]);

      document.getElementById('outside')?.dispatchEvent(event);

      expect(event.defaultPrevented).toBe(false);
    });
  });

  describe('development checks', () => {
    it('reports a missing input', async () => {
      const host = await mount(upload({ inner: '' }), 'artui-file-upload');

      expect(host).toHaveAttribute('data-artui-error', 'It needs an <input type="file"> inside it.');
    });

    it('reports an input that is not a file input', async () => {
      const host = await mount(upload({ inner: '<input id="docs" type="text">' }), 'artui-file-upload');

      expect(host.getAttribute('data-artui-error')).toMatch(/^The input has type="text"/);
    });

    it('reports two inputs', async () => {
      const host = await mount(
        upload({ inner: '<input id="docs" type="file"><input type="file" aria-label="More">' }),
        'artui-file-upload',
      );

      expect(host.getAttribute('data-artui-error')).toMatch(/^It holds one file input/);
    });

    it('reports an input without a name', async () => {
      const host = await mount(upload({ texts: '' }), 'artui-file-upload');

      expect(host.getAttribute('data-artui-error')).toMatch(/has no accessible name/);
    });

    it('reports a label next to aria-label', async () => {
      const host = await mount(
        upload({ inner: '<input id="docs" type="file" aria-label="Files">' }),
        'artui-file-upload',
      );

      expect(host.getAttribute('data-artui-error')).toMatch(/both a <label> and aria-label/);
    });

    it('reports max-files on an input without multiple', async () => {
      const host = await mount(upload({ host: 'max-files="3"', input: '' }), 'artui-file-upload');

      expect(host.getAttribute('data-artui-error')).toMatch(/^max-files="3" but the input has no multiple/);
    });

    it('reports an accept value that is neither a MIME type nor an extension', async () => {
      const host = await mount(upload({ input: 'accept="pdf"' }), 'artui-file-upload');

      expect(host.getAttribute('data-artui-error')).toMatch(/^accept has "pdf"/);
    });

    it('reports a max-size that is not a number above 0', async () => {
      const host = await mount(upload({ host: 'max-size="5MB"' }), 'artui-file-upload');

      expect(host.getAttribute('data-artui-error')).toMatch(/^max-size="5MB" is not/);
    });

    it('reports a max-files that is not a whole number above 0', async () => {
      const host = await mount(upload({ host: 'max-files="1.5"' }), 'artui-file-upload');

      expect(host.getAttribute('data-artui-error')).toMatch(/^max-files="1.5" is not/);
    });

    it('reports a label inside it, which belongs in the field', async () => {
      const host = await mount(upload({ texts: '', inner: `${LABEL}<input id="docs" type="file">` }), 'artui-file-upload');

      expect(host.getAttribute('data-artui-error')).toMatch(/Move them into the <artui-field> around it/);
    });

    it('reports an error message inside it, which belongs in the field', async () => {
      const host = await mount(upload({ inner: `<input id="docs" type="file">${ERROR_MESSAGE}` }), 'artui-file-upload');

      expect(host.getAttribute('data-artui-error')).toMatch(/Move them into the <artui-field> around it/);
    });

    it('reports a file upload outside <artui-field>', async () => {
      const host = await mount(`${LABEL}<artui-file-upload><input id="docs" type="file"></artui-file-upload>`, 'artui-file-upload');

      expect(host.getAttribute('data-artui-error')).toMatch(/^It needs an <artui-field> around it/);
    });

    it('accepts correct markup', async () => {
      const host = await mount(upload({ host: 'max-size="1000" max-files="2"', input: 'multiple accept=".pdf, image/*"' }), 'artui-file-upload');

      expect(host).not.toHaveAttribute('data-artui-error');
    });

    it('warns when limits are set but the field has no hint that says them', async () => {
      await mount(upload({ texts: LABEL, inner: '<input id="docs" type="file" accept=".pdf">' }), 'artui-file-upload');

      expect(warnSpy).toHaveBeenCalledWith(expect.stringMatching(/no hint/));
    });
  });
});

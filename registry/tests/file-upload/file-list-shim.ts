/**
 * jsdom has no `DataTransfer`, and its `input.files` setter takes only a
 * FileList jsdom made itself. These shims give the file-upload tests what
 * the three floor browsers do (checked in Chrome, WebKit and Firefox):
 * `new DataTransfer()` builds a FileList, assigning it to `input.files`
 * replaces the chosen files without an event, and a form reset empties them.
 */

const chosenFiles = new WeakMap<HTMLInputElement, FileList>();

/** A FileList holding `files`, as `new DataTransfer().files` returns one. */
export function createFileList(files: readonly File[]): FileList {
  const list = Object.create(FileList.prototype) as FileList;
  files.forEach((file, index) => Object.defineProperty(list, index, { value: file, enumerable: true }));
  Object.defineProperties(list, {
    length: { value: files.length },
    item: { value: (index: number) => files[index] ?? null },
    [Symbol.iterator]: { value: () => files[Symbol.iterator]() },
  });
  return list;
}

class DataTransferShim {
  readonly #files: File[] = [];
  dropEffect = 'none';
  readonly items = { add: (file: File) => this.#files.push(file) };

  get files(): FileList {
    return createFileList(this.#files);
  }

  get types(): string[] {
    return this.#files.length > 0 ? ['Files'] : [];
  }
}

let isInstalled = false;

export function installFileListShim(): void {
  if (isInstalled) return;
  isInstalled = true;
  (globalThis as { DataTransfer?: unknown }).DataTransfer = DataTransferShim;

  const original = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'files');
  Object.defineProperty(HTMLInputElement.prototype, 'files', {
    configurable: true,
    get(this: HTMLInputElement) {
      return chosenFiles.get(this) ?? original?.get?.call(this) ?? null;
    },
    set(this: HTMLInputElement, list: FileList) {
      chosenFiles.set(this, list);
    },
  });

  // jsdom resets its own list, not the one the shim keeps.
  document.addEventListener(
    'reset',
    (event) => {
      const form = event.target as HTMLFormElement;
      for (const input of form.querySelectorAll('input')) chosenFiles.delete(input);
    },
    { capture: true },
  );
}

/** A file of `size` bytes. */
export function createFile(name: string, size = 10, type = ''): File {
  return new File([new Uint8Array(size)], name, { type });
}

/** What a choice in the browser's file picker does: new files, then `input` and `change`. */
export function pick(input: HTMLInputElement, files: readonly File[]): void {
  input.files = createFileList(files);
  input.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
  input.dispatchEvent(new Event('change', { bubbles: true }));
}

/** A drag event carrying `files`, as the browser fires one for files dragged from the desktop. */
export function createDragEvent(type: string, files: readonly File[] = []): Event {
  const dataTransfer = new DataTransferShim();
  for (const file of files) dataTransfer.items.add(file);
  const event = new Event(type, { bubbles: true, cancelable: true, composed: true });
  Object.defineProperty(event, 'dataTransfer', { value: dataTransfer });
  return event;
}

import { getAccessibleName, getNameProblem } from '../../lib/accessible-name';
import { ArtuiElement, defineElement } from '../../lib/artui-element';
import { reportWarning } from '../../lib/dev-report';
import { createElement, dispatchInputAndChange, ensureId, getTokenList, isAttributeOn, setAttribute, setText } from '../../lib/dom';
import { createLiveRegion } from '../../lib/live-region';
import { attachSlottedShadow } from '../../lib/shadow';
import {
  WCAG_INFO_AND_RELATIONSHIPS,
  WCAG_LABELS_OR_INSTRUCTIONS,
  WCAG_MEANINGFUL_SEQUENCE,
  WCAG_NAME_ROLE_VALUE,
} from '../../lib/wcag';

import './file-upload.css';

import type { Problem } from '../../lib/dev-report';

/** Fired on the host when the chosen files change: by the picker, a drop or a remove. */
export const FILE_UPLOAD_CHANGE_EVENT = 'artui-change';

/** `detail` of `artui-change`: the files the input holds, so the ones the form sends. */
export interface FileUploadChangeDetail {
  files: File[];
}

/** Every text the element writes or announces, with the host attribute that holds it. */
export const FILE_UPLOAD_MESSAGE_ATTRIBUTES = {
  valueMissing: 'value-missing-message',
  typeMismatch: 'type-mismatch-message',
  tooLarge: 'too-large-message',
  tooMany: 'too-many-message',
  notMultiple: 'not-multiple-message',
  chosen: 'chosen-message',
  chosenOne: 'chosen-one-message',
  removed: 'removed-message',
  remove: 'remove-label',
} as const;

export type FileUploadMessage = keyof typeof FILE_UPLOAD_MESSAGE_ATTRIBUTES;

/**
 * The texts in English. {name} is the file's name, {size} its size, {max}
 * the limit (a size or a count), {types} the accepted types and {count} the
 * number of files chosen. `remove` names each remove button; its words
 * without {name} are the button's visible text.
 */
export const DEFAULT_FILE_UPLOAD_MESSAGES: Record<FileUploadMessage, string> = {
  valueMissing: 'Select a file.',
  typeMismatch: '{name} must be of type {types}.',
  tooLarge: '{name} must be smaller than {max}.',
  tooMany: 'Choose up to {max} files.',
  notMultiple: 'Choose one file.',
  chosen: '{count} files chosen',
  chosenOne: '{name} chosen',
  removed: '{name} removed',
  remove: 'Remove {name}',
};

const INPUT = ':scope > input';
const HINT = ':scope > [data-artui-hint]';
const ERROR_MESSAGE = ':scope > [data-artui-error-message]';
const FILE_LIST = ':scope > [data-artui-file-list]';
const REMOVE = 'button[data-artui-remove]';
const DRAGGING_ATTRIBUTE = 'data-dragging';
const EXTENSION = /^\.[^\s/,]+$/;
const MIME_TYPE = /^[^\s/,]+\/[^\s/,]+$/;
const SIZE_UNITS = ['byte', 'kilobyte', 'megabyte', 'gigabyte'] as const;
// Long enough for a screen reader to finish what focus moving to the input
// (after the picker closes) or to the next remove button makes it say.
const ANNOUNCE_DELAY_MS = 500;

interface Entry {
  file: File;
  /** Why the file is not sent, or null for a file the input holds. */
  reason: string | null;
}

interface ChoiceOptions {
  /** Fire `input` and `change` on the input, as the picker does. */
  shouldDispatch: boolean;
  /** Fire `artui-change` and announce the result. */
  shouldReport: boolean;
}

/**
 * `<artui-file-upload>` adds checks, a file list and an optional drop area
 * to one `<input type="file">`, which stays the control: it takes focus,
 * opens the picker and submits with its form.
 *
 *   <artui-file-upload max-size="5000000" drop-area>
 *     <label for="docs">Documents</label>
 *     <p id="docs-hint" data-artui-hint>PDF, up to 5 MB each.</p>
 *     <p data-artui-error-message></p>
 *     <input id="docs" type="file" name="docs" accept=".pdf" multiple aria-describedby="docs-hint">
 *     <ul data-artui-file-list></ul>
 *   </artui-file-upload>
 *
 * Without script it is a plain labelled file input. With it, every choice
 * (picker, drop, a remove) is checked against `accept`, `max-size` (bytes
 * per file), `max-files` and `multiple`, which browsers do not check for
 * dropped files or files set from script. A file that fails is taken off
 * the input, so no form sends it, and is listed with its reason; while one
 * is listed the input has a custom validity, so a submit stops and focuses
 * it. The list gives each file its size and a remove button named "Remove
 * <name>". Each change is announced once, politely.
 *
 * With `drop-area` the whole host takes dropped files and marks itself with
 * `data-dragging` while files are over it. Errors, `aria-invalid` and
 * `aria-describedby` work as in `<artui-field>`. The host fires
 * `artui-change` with `detail.files`, and its `files` property reads and
 * sets the files without an event.
 */
export class ArtuiFileUploadElement extends ArtuiElement {
  readonly #root = attachSlottedShadow(this);
  readonly #liveRegion = createLiveRegion(this.#root);
  #entries: Entry[] = [];
  /** What the list shows, so it is only rebuilt when that changes. */
  #renderedList = '';
  #isMissingShown = false;
  #isDispatching = false;
  #isQuiet = false;
  #dragDepth = 0;
  /** A file drag has reached the host, so a drop that misses it must not open the file. */
  #isDragArmed = false;
  /** Error text this element wrote, so text the page wrote is never overwritten. */
  #writtenError = '';
  /** The error on screen; null until the first sync, so an error the page loads with is not announced. */
  #shownError: string | null = null;
  #announceTimer: ReturnType<typeof setTimeout> | undefined;

  /** The files the input holds: the ones the form sends. */
  get files(): File[] {
    return [...(this.#getInput()?.files ?? [])];
  }

  /** Checks `next` and puts the files that pass on the input. Fires no event. */
  set files(next: readonly File[]) {
    this.#choose([...next], { shouldDispatch: false, shouldReport: false });
  }

  protected sync(): void {
    const input = this.#getInput();
    if (!input) return;

    this.#followInput(input);
    const hint = this.querySelector<HTMLElement>(HINT);
    const errorMessage = this.querySelector<HTMLElement>(ERROR_MESSAGE) ?? this.#addErrorMessage(input);
    const list = this.querySelector<HTMLUListElement>(FILE_LIST) ?? this.#addList(input);
    const hintId = hint ? ensureId(hint, 'artui-file-upload-hint') : null;
    const errorId = ensureId(errorMessage, 'artui-file-upload-error');

    this.#syncList(list, input);
    input.setCustomValidity(this.#getFirstReason() ?? '');
    const error = this.#syncErrorText(errorMessage, input);

    const ownIds = getTokenList(input, 'aria-describedby').filter((id) => id !== hintId && id !== errorId);
    const ids = [...ownIds, hintId, error === '' ? null : errorId].filter((id) => id !== null);
    setAttribute(input, 'aria-describedby', ids.length > 0 ? ids.join(' ') : null);
    setAttribute(input, 'aria-invalid', String(error !== ''));

    this.#announceError(input, error);
  }

  protected override validate(): Problem | null {
    const input = this.#getInput();
    reportWarning(this, input ? getWarning(this, input) : null);
    return getMisuse(this);
  }

  protected override listen(signal: AbortSignal): void {
    this.addEventListener('change', (event) => this.#handleChange(event), { signal });
    this.addEventListener('click', (event) => this.#handleClick(event), { signal });
    this.addEventListener('dragenter', (event) => this.#handleDragEnter(event as DragEvent), { signal });
    this.addEventListener('dragover', (event) => this.#handleDragOver(event as DragEvent), { signal });
    this.addEventListener('dragleave', () => this.#handleDragLeave(), { signal });
    this.addEventListener('drop', (event) => this.#handleDrop(event as DragEvent), { signal });
    // `invalid` does not bubble; a capture listener on the host still sees it.
    this.addEventListener('invalid', (event) => this.#handleInvalid(event), { capture: true, signal });
    // Bubbling, so a drop target elsewhere on the page handles its own drop first.
    document.addEventListener('dragover', (event) => this.#handleDocumentDrag(event as DragEvent), { signal });
    document.addEventListener('drop', (event) => this.#handleDocumentDrag(event as DragEvent), { signal });
    // Captured on the document: the input can belong to a form elsewhere
    // through its form attribute.
    document.addEventListener('reset', (event) => this.#handleReset(event), { capture: true, signal });
    signal.addEventListener('abort', () => clearTimeout(this.#announceTimer), { once: true });
  }

  #getInput(): HTMLInputElement | null {
    return this.querySelector(INPUT);
  }

  #getAttributeNumber(name: string): number | undefined {
    const raw = this.getAttribute(name);
    if (raw === null || raw.trim() === '') return undefined;
    const value = Number(raw);
    return Number.isFinite(value) && value > 0 ? value : undefined;
  }

  #getMessage(key: FileUploadMessage, tokens: Record<string, string> = {}): string {
    const template = this.getAttribute(FILE_UPLOAD_MESSAGE_ATTRIBUTES[key]) ?? DEFAULT_FILE_UPLOAD_MESSAGES[key];
    return template.replace(/\{(\w+)\}/g, (token, name: string) => tokens[name] ?? token);
  }

  #getFirstReason(): string | null {
    return this.#entries.find((entry) => entry.reason !== null)?.reason ?? null;
  }

  // The form's reset, or code that set `input.files`, changed the files
  // without telling this element: the list follows the input.
  #followInput(input: HTMLInputElement): void {
    const kept = this.#entries.filter((entry) => entry.reason === null).map((entry) => entry.file);
    if (isSameFiles(kept, [...(input.files ?? [])])) return;
    this.#entries = [...(input.files ?? [])].map((file) => ({ file, reason: null }));
  }

  // Every way files arrive goes through here: the picker, a drop and the
  // `files` property. Files that fail never stay on the input, so no submit,
  // `novalidate` or `new FormData(form)` sends them.
  #choose(files: File[], { shouldDispatch, shouldReport }: ChoiceOptions): void {
    const input = this.#getInput();
    if (!input) return;
    this.#entries = this.#check(files, input);
    const kept = this.#entries.filter((entry) => entry.reason === null).map((entry) => entry.file);
    if (!isSameFiles(kept, [...(input.files ?? [])])) input.files = toFileList(kept);
    if (shouldReport) this.#isMissingShown = true;
    this.#updateQuietly();
    if (shouldDispatch) this.#dispatchChange(input);
    if (!shouldReport) return;

    this.emit<FileUploadChangeDetail>(FILE_UPLOAD_CHANGE_EVENT, { files: kept });
    const chosen =
      kept.length === 0
        ? ''
        : kept.length === 1
          ? this.#getMessage('chosenOne', { name: kept[0]?.name ?? '' })
          : this.#getMessage('chosen', { count: String(kept.length) });
    this.#announce([chosen, this.#getErrorText(input)].filter(Boolean).join('. '));
  }

  #check(files: File[], input: HTMLInputElement): Entry[] {
    const limit = input.multiple ? (this.#getAttributeNumber('max-files') ?? Infinity) : 1;
    const accept = getAcceptTokens(input);
    const maxSize = this.#getAttributeNumber('max-size');
    const locale = getLocale(this);
    let keptCount = 0;
    return files.map((file) => {
      let reason: string | null = null;
      if (accept.length > 0 && !accept.some((token) => isAccepted(file, token))) {
        reason = this.#getMessage('typeMismatch', { name: file.name, types: formatTypes(accept, locale) });
      } else if (maxSize !== undefined && file.size > maxSize) {
        reason = this.#getMessage('tooLarge', {
          name: file.name,
          size: formatSize(file.size, locale),
          max: formatSize(maxSize, locale),
        });
      } else if (keptCount >= limit) {
        reason = input.multiple ? this.#getMessage('tooMany', { max: String(limit) }) : this.#getMessage('notMultiple');
      }
      if (reason === null) keptCount += 1;
      return { file, reason };
    });
  }

  #dispatchChange(input: HTMLInputElement): void {
    this.#isDispatching = true;
    try {
      dispatchInputAndChange(input);
    } finally {
      this.#isDispatching = false;
    }
  }

  // Above the input, as it is read: label, hint, error, then the input.
  #addErrorMessage(input: HTMLInputElement): HTMLElement {
    const errorMessage = createElement('p', { 'data-artui-error-message': '' });
    input.before(errorMessage);
    return errorMessage;
  }

  #addList(input: HTMLInputElement): HTMLUListElement {
    const list = createElement('ul', { 'data-artui-file-list': '' });
    input.after(list);
    return list;
  }

  #syncList(list: HTMLUListElement, input: HTMLInputElement): void {
    // Safari drops the list role from a list without bullets.
    setAttribute(list, 'role', 'list');
    setAttribute(list, 'hidden', this.#entries.length === 0);
    const isDisabled = input.matches(':disabled');
    const locale = getLocale(this);
    const removeTemplate = this.getAttribute(FILE_UPLOAD_MESSAGE_ATTRIBUTES.remove) ?? DEFAULT_FILE_UPLOAD_MESSAGES.remove;
    const signature = JSON.stringify([
      this.#entries.map(({ file, reason }) => [file.name, file.size, reason]),
      isDisabled,
      locale,
      removeTemplate,
    ]);
    if (signature === this.#renderedList && list.children.length === this.#entries.length) return;
    this.#renderedList = signature;

    // The template without its name is what the button shows, so the
    // visible words are always part of its name (WCAG 2.5.3).
    const visibleText = removeTemplate.replace('{name}', '').replace(/\s+/g, ' ').trim();
    list.replaceChildren(
      ...this.#entries.map(({ file, reason }) => {
        const row = createElement('li', reason === null ? {} : { 'data-invalid': '' });
        row.append(
          createElement('span', { 'data-artui-file-name': '' }, file.name),
          createElement('span', { 'data-artui-file-size': '' }, formatSize(file.size, locale)),
        );
        if (reason !== null) row.append(createElement('span', { 'data-artui-file-error': '' }, reason));
        const button = createElement(
          'button',
          { type: 'button', 'data-artui-remove': '', 'aria-label': this.#getMessage('remove', { name: file.name }) },
          visibleText,
        );
        button.disabled = isDisabled;
        row.append(button);
        return row;
      }),
    );
  }

  // The page's error wins: the `error` attribute first, then text the page
  // put in the error message. The element only replaces text it wrote.
  #syncErrorText(errorMessage: HTMLElement, input: HTMLInputElement): string {
    const attributeError = (this.getAttribute('error') ?? '').trim();
    const text = (errorMessage.textContent ?? '').trim();
    if (attributeError === '' && text !== '' && text !== this.#writtenError) return text;
    const error = attributeError || this.#getErrorText(input);
    if (error !== (errorMessage.textContent ?? '')) setText(errorMessage, error);
    this.#writtenError = error;
    return error;
  }

  #getErrorText(input: HTMLInputElement): string {
    const attributeError = (this.getAttribute('error') ?? '').trim();
    if (attributeError) return attributeError;
    const reason = this.#getFirstReason();
    if (reason !== null) return reason;
    return this.#isMissingShown && input.validity.valueMissing ? this.#getMessage('valueMissing') : '';
  }

  // An error the app sets later is announced once. Errors that come from a
  // choice are announced with it; one from a submit is read as focus moves.
  #announceError(input: HTMLInputElement, error: string): void {
    const previous = this.#shownError;
    this.#shownError = error;
    if (error === previous || previous === null || error === '' || this.#isQuiet) return;
    const name = getAccessibleName(input, 'label');
    this.#announce(name ? `${name}: ${error}` : error);
  }

  #announce(message: string): void {
    clearTimeout(this.#announceTimer);
    this.#announceTimer = undefined;
    if (message === '') return;
    this.#announceTimer = setTimeout(() => {
      this.#announceTimer = undefined;
      this.#liveRegion.announce(message);
    }, ANNOUNCE_DELAY_MS);
  }

  #updateQuietly(): void {
    this.#isQuiet = true;
    try {
      this.update();
    } finally {
      this.#isQuiet = false;
    }
  }

  #handleChange(event: Event): void {
    const input = this.#getInput();
    if (!input || event.target !== input || this.#isDispatching) return;
    this.#choose([...(input.files ?? [])], { shouldDispatch: false, shouldReport: true });
  }

  #handleClick(event: Event): void {
    const input = this.#getInput();
    const button = event.target instanceof Element ? event.target.closest<HTMLButtonElement>(REMOVE) : null;
    const list = this.querySelector(FILE_LIST);
    if (!input || !button || !list?.contains(button) || button.disabled) return;
    const index = [...list.querySelectorAll(REMOVE)].indexOf(button);
    const removed = this.#entries[index];
    if (!removed) return;

    this.#entries = this.#entries.filter((entry) => entry !== removed);
    this.#isMissingShown = true;
    if (removed.reason === null) {
      input.files = toFileList(this.#entries.filter((entry) => entry.reason === null).map((entry) => entry.file));
    }
    this.#updateQuietly();

    // The pressed button is gone; focus goes where the person can go on.
    const buttons = [...list.querySelectorAll<HTMLButtonElement>(REMOVE)];
    (buttons[index] ?? buttons[index - 1] ?? input).focus();

    if (removed.reason === null) {
      this.#dispatchChange(input);
      this.emit<FileUploadChangeDetail>(FILE_UPLOAD_CHANGE_EVENT, { files: this.files });
    }
    this.#announce(this.#getMessage('removed', { name: removed.file.name }));
  }

  #isDropTarget(event: DragEvent): boolean {
    const input = this.#getInput();
    return isAttributeOn(this, 'drop-area') && input !== null && !input.matches(':disabled') && hasFiles(event);
  }

  // Counted, because moving between the host's children fires a leave and an enter.
  #handleDragEnter(event: DragEvent): void {
    if (!this.#isDropTarget(event)) return;
    this.#dragDepth += 1;
    this.#isDragArmed = true;
    this.setAttribute(DRAGGING_ATTRIBUTE, '');
  }

  #handleDragOver(event: DragEvent): void {
    if (!this.#isDropTarget(event)) return;
    event.preventDefault();
    if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy';
  }

  #handleDragLeave(): void {
    if (this.#dragDepth === 0) return;
    this.#dragDepth -= 1;
    if (this.#dragDepth === 0) this.removeAttribute(DRAGGING_ATTRIBUTE);
  }

  // Always prevented, also on the input itself: the browser's own drop on a
  // file input skips accept and multiple, and differs between browsers.
  #handleDrop(event: DragEvent): void {
    if (!this.#isDropTarget(event)) return;
    event.preventDefault();
    this.#endDrag();
    this.#choose([...(event.dataTransfer?.files ?? [])], { shouldDispatch: true, shouldReport: true });
  }

  #endDrag(): void {
    this.#dragDepth = 0;
    this.#isDragArmed = false;
    this.removeAttribute(DRAGGING_ATTRIBUTE);
  }

  // A drop that just misses the host would make the browser open the file
  // and leave the page, with the form half filled in.
  #handleDocumentDrag(event: DragEvent): void {
    if (!this.#isDragArmed) return;
    if (event.type === 'drop') this.#endDrag();
    if (event.defaultPrevented || !hasFiles(event) || isOtherFileInput(event.target)) return;
    event.preventDefault();
    if (event.dataTransfer && event.type === 'dragover') event.dataTransfer.dropEffect = 'none';
  }

  // Each field of the form runs this on a failed submit; only the first
  // invalid control takes focus, which reads its error, so nothing is announced.
  #handleInvalid(event: Event): void {
    const input = this.#getInput();
    if (!input || event.target !== input) return;
    event.preventDefault();
    this.#isMissingShown = true;
    this.#updateQuietly();
    const first = input.form
      ? [...input.form.elements].find((element) => (element as HTMLInputElement).willValidate && !(element as HTMLInputElement).validity.valid)
      : input;
    if (first === input) input.focus();
  }

  // The form empties the input after this event, without firing change.
  #handleReset(event: Event): void {
    const input = this.#getInput();
    if (!input || event.target !== input.form) return;
    setTimeout(() => {
      if (!this.isConnected) return;
      const hadFiles = this.#entries.length > 0;
      this.#entries = [];
      this.#isMissingShown = false;
      this.#updateQuietly();
      if (hadFiles) this.emit<FileUploadChangeDetail>(FILE_UPLOAD_CHANGE_EVENT, { files: [] });
    });
  }
}

defineElement('artui-file-upload', ArtuiFileUploadElement);

declare global {
  interface HTMLElementTagNameMap {
    'artui-file-upload': ArtuiFileUploadElement;
  }
}

function hasFiles(event: DragEvent): boolean {
  return Array.from(event.dataTransfer?.types ?? []).includes('Files');
}

// Another file input on the page takes its own drops, also while a drag
// that was cancelled left this field armed.
function isOtherFileInput(target: EventTarget | null): boolean {
  return target instanceof HTMLInputElement && target.type === 'file';
}

function toFileList(files: readonly File[]): FileList {
  const transfer = new DataTransfer();
  for (const file of files) transfer.items.add(file);
  return transfer.files;
}

function isSameFiles(a: readonly File[], b: readonly File[]): boolean {
  return a.length === b.length && a.every((file, index) => file === b[index]);
}

/** The valid tokens of the input's accept; the misuse check reports the rest. */
function getAcceptTokens(input: HTMLInputElement): string[] {
  return input.accept
    .split(',')
    .map((token) => token.trim().toLowerCase())
    .filter((token) => EXTENSION.test(token) || MIME_TYPE.test(token));
}

function isAccepted(file: File, token: string): boolean {
  if (token.startsWith('.')) return file.name.toLowerCase().endsWith(token);
  const type = file.type.toLowerCase();
  if (token.endsWith('/*')) return type.startsWith(token.slice(0, -1));
  return type === token;
}

// ".pdf" and "application/pdf" read as "PDF", "image/*" and "text/plain" as
// "image" and "text"; a long
// subtype such as "svg+xml" stays a whole MIME type.
function formatTypes(tokens: readonly string[], locale: string): string {
  const names = tokens.map((token) => {
    if (token.startsWith('.')) return token.slice(1).toUpperCase();
    const [kind = '', subtype = ''] = token.split('/');
    if (subtype === '*' || subtype === 'plain') return kind;
    return /^[a-z0-9]{1,5}$/.test(subtype) ? subtype.toUpperCase() : token;
  });
  return new Intl.ListFormat(locale, { type: 'disjunction' }).format([...new Set(names)]);
}

// Powers of 1000, as the unit names say: 1 kB is 1000 bytes.
function formatSize(bytes: number, locale: string): string {
  let value = bytes;
  let index = 0;
  while (value >= 1000 && index < SIZE_UNITS.length - 1) {
    value /= 1000;
    index += 1;
  }
  return new Intl.NumberFormat(locale, {
    style: 'unit',
    unit: SIZE_UNITS[index],
    unitDisplay: index === 0 ? 'long' : 'short',
    maximumFractionDigits: index === 0 ? 0 : 1,
  }).format(value);
}

/** The host's locale, else the page language around it, else the browser's. */
function getLocale(host: HTMLElement): string {
  const requested = host.getAttribute('locale') ?? host.closest('[lang]')?.getAttribute('lang');
  if (requested && isValidLocale(requested)) return requested;
  return isValidLocale(navigator.language) ? navigator.language : 'en';
}

function isValidLocale(locale: string): boolean {
  try {
    return Intl.getCanonicalLocales(locale).length > 0;
  } catch {
    return false;
  }
}

function isAfter(element: Node, other: Node): boolean {
  return (other.compareDocumentPosition(element) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
}

// Warnings, not reported problems: the field works, but is harder to use.
function getWarning(host: HTMLElement, input: HTMLInputElement): Problem | null {
  const errorMessage = host.querySelector(ERROR_MESSAGE);
  if (errorMessage && isAfter(errorMessage, input)) {
    return {
      wcag: WCAG_MEANINGFUL_SEQUENCE,
      message:
        'The error message comes after the input, so a screen reader reaches it only after leaving the field. Put it between the label (and hint) and the input.',
    };
  }
  const hasLimits = input.accept.trim() !== '' || host.hasAttribute('max-size') || host.hasAttribute('max-files');
  if (!hasLimits || host.querySelector(HINT)) return null;
  return {
    wcag: WCAG_LABELS_OR_INSTRUCTIONS,
    message:
      'It has accept, max-size or max-files but no hint, so people learn the limits only from an error. Add a [data-artui-hint] that says them.',
  };
}

function getMisuse(host: HTMLElement): Problem | null {
  if (host.parentElement?.closest('artui-field')) {
    return {
      wcag: WCAG_INFO_AND_RELATIONSHIPS,
      message:
        'It sits inside <artui-field>, but it has its own label, hint and error. Take it out of the field and put the label, hint and error message inside <artui-file-upload>.',
    };
  }
  const inputs = host.querySelectorAll<HTMLInputElement>(INPUT);
  const input = inputs[0];
  if (!input) return { wcag: WCAG_NAME_ROLE_VALUE, message: 'It needs an <input type="file"> inside it.' };
  if (inputs.length > 1) {
    return {
      wcag: WCAG_NAME_ROLE_VALUE,
      message: 'It holds one file input. Give each its own <artui-file-upload>, or add multiple to one input.',
    };
  }
  if (input.type !== 'file') {
    return {
      wcag: WCAG_NAME_ROLE_VALUE,
      message: `The input has type="${input.getAttribute('type') ?? 'text'}". Use type="file": the element checks and lists the files it holds.`,
    };
  }
  return (
    getNameProblem(input, { subject: 'The file input', source: 'label', shouldRejectConflicts: true }) ??
    getLimitMisuse(host, input)
  );
}

function getLimitMisuse(host: HTMLElement, input: HTMLInputElement): Problem | null {
  const badToken = input.accept
    .split(',')
    .map((token) => token.trim())
    .find((token) => token !== '' && !EXTENSION.test(token) && !MIME_TYPE.test(token));
  if (badToken !== undefined) {
    return {
      message: `accept has "${badToken}", which is neither a MIME type nor an extension. Write an extension with its dot, ".pdf", or a type, "image/*".`,
    };
  }
  const maxSize = host.getAttribute('max-size');
  if (maxSize !== null && !(Number(maxSize) > 0)) {
    return { message: `max-size="${maxSize}" is not a number of bytes above 0. Write the bytes: 5000000 for 5 MB.` };
  }
  const maxFiles = host.getAttribute('max-files');
  if (maxFiles !== null && !(Number.isInteger(Number(maxFiles)) && Number(maxFiles) > 0)) {
    return { message: `max-files="${maxFiles}" is not a whole number above 0.` };
  }
  if (maxFiles !== null && Number(maxFiles) > 1 && !input.multiple) {
    return {
      wcag: WCAG_LABELS_OR_INSTRUCTIONS,
      message: `max-files="${maxFiles}" but the input has no multiple, so only one file can be chosen. Add multiple to the input, or remove max-files.`,
    };
  }
  const locale = host.getAttribute('locale');
  if (locale !== null && !isValidLocale(locale)) {
    return {
      message: `locale="${locale}" is not a valid BCP-47 language tag. Use a tag such as "nl-BE", or remove it to follow the page language.`,
    };
  }
  return null;
}

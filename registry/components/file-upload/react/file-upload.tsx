import { createElement, useId, useRef } from 'react';

import { useElementEvent } from '../../../lib/use-element-event';

import { FILE_UPLOAD_CHANGE_EVENT, FILE_UPLOAD_MESSAGE_ATTRIBUTES } from '../file-upload-element';

import type { InputHTMLAttributes, ReactElement, ReactNode, Ref } from 'react';
import type { AccessibleText } from '../../../lib/a11y-types';
import type { FileUploadChangeDetail, FileUploadMessage } from '../file-upload-element';
import type { FileUploadAccept, FileUploadCountProps } from '../file-upload-types';

// Exactly one name source is required; combinations are compile errors.
type FileUploadNameProps =
  | { label: AccessibleText; 'aria-label'?: never; 'aria-labelledby'?: never }
  | { label?: never; 'aria-label': AccessibleText; 'aria-labelledby'?: never }
  | { label?: never; 'aria-label'?: never; 'aria-labelledby': string };

type FileUploadOwnProps<Accept extends string> = {
  /** File types the picker offers and the field keeps: extensions with their dot (".pdf") or MIME types ("image/*"). */
  accept?: FileUploadAccept<Accept>;
  /** The largest file, in bytes. Larger files are listed as refused. */
  maxSize?: number;
  /** Lets the whole field take files dropped on it, as well as the picker. */
  dropArea?: boolean;
  /** Help text above the input, read as its description. Say the types and limits here. */
  hint?: ReactNode;
  /** An error from the app, such as a failed upload. Wins over the field's own messages. */
  error?: string;
  /** BCP-47 tag the sizes and the list of types are written in. Defaults to the page language. */
  locale?: string;
  /** The field's texts, translated. {name}, {size}, {max}, {types} and {count} are filled in. */
  messages?: Partial<Record<FileUploadMessage, string>>;
  /** Runs with the files the input holds after each choice, drop or remove. */
  onFilesChange?: (files: File[]) => void;
  /** Class on `<artui-file-upload>`. */
  className?: string;
  /** The `<input>`. */
  ref?: Ref<HTMLInputElement>;
};

// The layer and the element own these: the input is a file input, and only
// the person can set its files.
type OwnedInputAttributes =
  | 'type'
  | 'value'
  | 'defaultValue'
  | 'multiple'
  | 'onChange'
  | 'children'
  | 'dangerouslySetInnerHTML'
  | 'aria-label'
  | 'aria-labelledby'
  | 'className';

// JSX skips the excess-property check for hyphenated names, so the owned
// aria attribute is refused by name.
type FileUploadInputAttributes = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  keyof FileUploadOwnProps<string> | OwnedInputAttributes
> & {
  /** Pass error instead. */
  'aria-invalid'?: never;
};

export type FileUploadProps<Accept extends string = string> = FileUploadOwnProps<Accept> &
  FileUploadNameProps &
  FileUploadCountProps &
  FileUploadInputAttributes;

/**
 * React layer for `<artui-file-upload>`. It renders the label, hint, error
 * message, file input and file list inside the element, so the server HTML
 * is a labelled file input that submits without script, and turns the
 * element's rules into compile errors: exactly one of label, aria-label or
 * aria-labelledby, an `accept` token that is not an extension or MIME type,
 * and `maxFiles` without `multiple`. Other props, `ref` included, go to the
 * `<input>`. A file input is uncontrolled: read the files in onFilesChange.
 *
 *   <FileUpload label="Documents" name="docs" accept=".pdf" multiple maxFiles={3} onFilesChange={setFiles} />
 */
export function FileUpload<const Accept extends string>(props: FileUploadProps<Accept>): ReactElement {
  const {
    accept,
    maxSize,
    dropArea = false,
    hint,
    error,
    locale,
    messages,
    onFilesChange,
    className,
    ref,
    multiple,
    maxFiles,
    label,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledBy,
    'aria-describedby': ariaDescribedBy,
    id,
    ...inputProps
  } = props as FileUploadOwnProps<string> &
    FileUploadInputAttributes & {
      multiple?: boolean;
      maxFiles?: number;
      label?: string;
      'aria-label'?: string;
      'aria-labelledby'?: string;
    };

  const uid = useId();
  const inputId = id ?? `${uid}input`;
  const hintId = `${uid}hint`;
  const errorId = `${uid}error`;
  const hostRef = useRef<HTMLElement>(null);
  const errorText = error?.trim() ? error : undefined;

  useElementEvent<CustomEvent<FileUploadChangeDetail>>(hostRef, FILE_UPLOAD_CHANGE_EVENT, (event) =>
    onFilesChange?.(event.detail.files),
  );

  const hostAttributes: Record<string, unknown> = {
    ref: hostRef,
    className,
    'drop-area': dropArea ? '' : undefined,
    'max-size': maxSize,
    'max-files': maxFiles,
    locale,
    error: errorText,
  };
  for (const [key, attribute] of Object.entries(FILE_UPLOAD_MESSAGE_ATTRIBUTES)) {
    hostAttributes[attribute] = messages?.[key as FileUploadMessage];
  }

  // suppressHydrationWarning: the element writes aria-describedby,
  // aria-invalid and the list, which can happen before hydration.
  return createElement(
    'artui-file-upload',
    hostAttributes,
    label ? <label htmlFor={inputId}>{label}</label> : null,
    hint ? (
      <p id={hintId} data-artui-hint="">
        {hint}
      </p>
    ) : null,
    // Before the input, so it is read on the way to the field, not after it.
    <p id={errorId} data-artui-error-message="">
      {errorText}
    </p>,
    <input
      suppressHydrationWarning
      {...inputProps}
      ref={ref}
      id={inputId}
      type="file"
      accept={accept}
      multiple={multiple}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
      aria-describedby={[ariaDescribedBy, hint ? hintId : null, errorText ? errorId : null].filter(Boolean).join(' ') || undefined}
      aria-invalid={errorText ? 'true' : 'false'}
    />,
    // The element fills it; React renders no children, so it never removes theirs.
    <ul suppressHydrationWarning data-artui-file-list="" hidden />,
  );
}

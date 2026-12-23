import { createElement, useRef } from 'react';

import { useElementEvent } from '../../../lib/use-element-event';

import { FILE_UPLOAD_CHANGE_EVENT, FILE_UPLOAD_MESSAGE_ATTRIBUTES } from '../file-upload-element';

import type { InputHTMLAttributes, ReactElement, Ref } from 'react';
import type { FileUploadChangeDetail, FileUploadMessage } from '../file-upload-element';
import type { FileUploadAccept, FileUploadCountProps } from '../file-upload-types';

// It sits in a Field, whose function child passes the label's id: the
// Field holds the label, hint and error, so they are compile errors here.
type FileUploadNameProps = {
  /** The Field label's id. Spread the Field's `control` on the FileUpload. */
  'aria-labelledby': string;
  'aria-label'?: never;
  /** Pass it to the Field. */
  label?: never;
  /** Pass it to the Field, with the types and limits. */
  hint?: never;
  /** Pass it to the Field. */
  error?: never;
};

type FileUploadOwnProps<Accept extends string> = {
  /** File types the picker offers and the field keeps: extensions with their dot (".pdf") or MIME types ("image/*"). */
  accept?: FileUploadAccept<Accept>;
  /** The largest file, in bytes. Larger files are listed as refused. */
  maxSize?: number;
  /** Lets the whole field take files dropped on it, as well as the picker. */
  dropArea?: boolean;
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

type FileUploadInputAttributes = Omit<InputHTMLAttributes<HTMLInputElement>, keyof FileUploadOwnProps<string> | OwnedInputAttributes>;

export type FileUploadProps<Accept extends string = string> = FileUploadOwnProps<Accept> &
  FileUploadNameProps &
  FileUploadCountProps &
  FileUploadInputAttributes;

/**
 * React layer for `<artui-file-upload>`. It renders the file input and the
 * file list inside the element, so the server HTML is a file input that
 * submits without script. It goes in a Field, which renders the label, hint
 * and error message, through the Field's function child. It turns the
 * element's rules into compile errors: a missing aria-labelledby (so a
 * FileUpload outside a Field), a label, hint or error of its own, an
 * `accept` token that is not an extension or MIME type, and `maxFiles`
 * without `multiple`. Other props, `ref` included, go to the `<input>`. A
 * file input is uncontrolled: read the files in onFilesChange.
 *
 *   <Field label="Documents" hint="PDF, up to 3 files.">
 *     {(control) => <FileUpload {...control} name="docs" accept=".pdf" multiple maxFiles={3} onFilesChange={setFiles} />}
 *   </Field>
 */
export function FileUpload<const Accept extends string>(props: FileUploadProps<Accept>): ReactElement {
  const {
    accept,
    maxSize,
    dropArea = false,
    locale,
    messages,
    onFilesChange,
    className,
    ref,
    multiple,
    maxFiles,
    'aria-labelledby': ariaLabelledBy,
    ...inputProps
  } = props as FileUploadOwnProps<string> &
    FileUploadInputAttributes & {
      multiple?: boolean;
      maxFiles?: number;
      'aria-labelledby': string;
    };

  const hostRef = useRef<HTMLElement>(null);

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
  };
  for (const [key, attribute] of Object.entries(FILE_UPLOAD_MESSAGE_ATTRIBUTES)) {
    hostAttributes[attribute] = messages?.[key as FileUploadMessage];
  }

  // suppressHydrationWarning: the field writes aria-describedby and
  // aria-invalid, and the element the list, which can happen before hydration.
  return createElement(
    'artui-file-upload',
    hostAttributes,
    <input
      suppressHydrationWarning
      {...inputProps}
      ref={ref}
      type="file"
      accept={accept}
      multiple={multiple}
      aria-labelledby={ariaLabelledBy}
    />,
    // The element fills it; React renders no children, so it never removes theirs.
    <ul suppressHydrationWarning data-artui-file-list="" hidden />,
  );
}

/**
 * Type-only test file. Run with `tsc --noEmit`: the @ts-expect-error lines
 * MUST produce errors. If TypeScript ever stops flagging them, the safety net
 * is broken and this file fails to compile.
 */

import { createRef } from 'react';

import { Field } from '../../../components/field/react/field';
import { FileUpload } from '../../../components/file-upload/react/file-upload';

import type { ReactNode } from 'react';

const noop = (): void => {};
declare const types: string;
declare const limit: number;

export function ValidUses(): ReactNode {
  return (
    <>
      {/* inside a Field, named through its control */}
      <Field label="Documents" hint="PDF, up to 5 MB." error="The upload failed.">
        {(control) => <FileUpload {...control} name="docs" accept=".pdf" />}
      </Field>
      <FileUpload aria-labelledby="documents-heading" />

      {/* accept as literals and as a string */}
      <FileUpload aria-labelledby="docs" accept=".pdf" />
      <FileUpload aria-labelledby="docs" accept=".pdf, .docx,image/*" />
      <FileUpload aria-labelledby="docs" accept="application/pdf" />
      <FileUpload aria-labelledby="docs" accept={types} />

      {/* one file, or several with a limit */}
      <FileUpload aria-labelledby="docs" multiple />
      <FileUpload aria-labelledby="docs" multiple maxFiles={3} />
      <FileUpload aria-labelledby="docs" multiple maxFiles={limit} />
      <FileUpload aria-labelledby="docs" multiple={false} />

      {/* the rest */}
      <FileUpload
        ref={createRef<HTMLInputElement>()}
        id="docs"
        aria-labelledby="docs-label"
        aria-describedby="docs-hint"
        aria-invalid="false"
        name="docs"
        required
        disabled
        dropArea
        maxSize={5_000_000}
        locale="nl-BE"
        messages={{ tooLarge: '{name} is groter dan {max}.', remove: '{name} verwijderen' }}
        onFilesChange={noop}
        className="wide"
        form="checkout"
        capture="environment"
      />
    </>
  );
}

export function InvalidUses(): ReactNode {
  return (
    <>
      {/* @ts-expect-error a file upload needs the Field's label id */}
      <FileUpload />

      {/* @ts-expect-error the label belongs on the Field */}
      <FileUpload label="Documents" />

      {/* @ts-expect-error the label belongs on the Field, also next to its control */}
      <Field label="Documents">{(control) => <FileUpload {...control} label="Documents" />}</Field>

      {/* @ts-expect-error the hint belongs on the Field */}
      <FileUpload aria-labelledby="docs" hint="PDF, up to 5 MB." />

      {/* @ts-expect-error the error belongs on the Field */}
      <FileUpload aria-labelledby="docs" error="The upload failed." />

      {/* @ts-expect-error a name of its own instead of the Field's label */}
      <FileUpload aria-label="Documents" />

      {/* @ts-expect-error an extension without its dot */}
      <FileUpload aria-labelledby="docs" accept="pdf" />

      {/* @ts-expect-error a bad token after a good one */}
      <FileUpload aria-labelledby="docs" accept=".pdf,docx" />

      {/* @ts-expect-error a MIME type without a subtype */}
      <FileUpload aria-labelledby="docs" accept="image/" />

      {/* @ts-expect-error maxFiles without multiple */}
      <FileUpload aria-labelledby="docs" maxFiles={3} />

      {/* @ts-expect-error maxFiles on a single-file input */}
      <FileUpload aria-labelledby="docs" multiple={false} maxFiles={2} />

      {/* @ts-expect-error the input is a file input */}
      <FileUpload aria-labelledby="docs" type="text" />

      {/* @ts-expect-error a file input's value is not the app's to set */}
      <FileUpload aria-labelledby="docs" value="report.pdf" />

      {/* @ts-expect-error onChange is replaced by onFilesChange */}
      <FileUpload aria-labelledby="docs" onChange={noop} />

      {/* @ts-expect-error messages has no such key */}
      <FileUpload aria-labelledby="docs" messages={{ tooBig: 'Too big' }} />
    </>
  );
}

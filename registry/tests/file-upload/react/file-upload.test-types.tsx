/**
 * Type-only test file. Run with `tsc --noEmit`: the @ts-expect-error lines
 * MUST produce errors. If TypeScript ever stops flagging them, the safety net
 * is broken and this file fails to compile.
 */

import { createRef } from 'react';

import { FileUpload } from '../../../components/file-upload/react/file-upload';

import type { ReactNode } from 'react';

const noop = (): void => {};
declare const types: string;
declare const limit: number;

export function ValidUses(): ReactNode {
  return (
    <>
      {/* label, aria-label, aria-labelledby */}
      <FileUpload label="Documents" />
      <FileUpload aria-label="Documents" />
      <FileUpload aria-labelledby="documents-heading" />

      {/* accept as literals and as a string */}
      <FileUpload label="Documents" accept=".pdf" />
      <FileUpload label="Documents" accept=".pdf, .docx,image/*" />
      <FileUpload label="Documents" accept="application/pdf" />
      <FileUpload label="Documents" accept={types} />

      {/* one file, or several with a limit */}
      <FileUpload label="Documents" multiple />
      <FileUpload label="Documents" multiple maxFiles={3} />
      <FileUpload label="Documents" multiple maxFiles={limit} />
      <FileUpload label="Documents" multiple={false} />

      {/* the rest */}
      <FileUpload
        ref={createRef<HTMLInputElement>()}
        id="docs"
        label="Documents"
        name="docs"
        required
        disabled
        dropArea
        maxSize={5_000_000}
        hint="PDF, up to 5 MB."
        error="The upload failed."
        locale="nl-BE"
        messages={{ tooLarge: '{name} is groter dan {max}.', remove: '{name} verwijderen' }}
        onFilesChange={noop}
        className="wide"
        aria-describedby="note"
        form="checkout"
        capture="environment"
      />
    </>
  );
}

export function InvalidUses(): ReactNode {
  return (
    <>
      {/* @ts-expect-error a file upload needs a name */}
      <FileUpload />

      {/* @ts-expect-error label and aria-label together */}
      <FileUpload label="Documents" aria-label="Documents" />

      {/* @ts-expect-error an extension without its dot */}
      <FileUpload label="Documents" accept="pdf" />

      {/* @ts-expect-error a bad token after a good one */}
      <FileUpload label="Documents" accept=".pdf,docx" />

      {/* @ts-expect-error a MIME type without a subtype */}
      <FileUpload label="Documents" accept="image/" />

      {/* @ts-expect-error maxFiles without multiple */}
      <FileUpload label="Documents" maxFiles={3} />

      {/* @ts-expect-error maxFiles on a single-file input */}
      <FileUpload label="Documents" multiple={false} maxFiles={2} />

      {/* @ts-expect-error the input is a file input */}
      <FileUpload label="Documents" type="text" />

      {/* @ts-expect-error a file input's value is not the app's to set */}
      <FileUpload label="Documents" value="report.pdf" />

      {/* @ts-expect-error onChange is replaced by onFilesChange */}
      <FileUpload label="Documents" onChange={noop} />

      {/* @ts-expect-error the element sets aria-invalid; pass error instead */}
      <FileUpload label="Documents" aria-invalid />

      {/* @ts-expect-error messages has no such key */}
      <FileUpload label="Documents" messages={{ tooBig: 'Too big' }} />
    </>
  );
}

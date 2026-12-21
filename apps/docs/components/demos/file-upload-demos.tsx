'use client';

import { Field, FileUpload } from '@artui/registry';
import { type CSSProperties, type FormEvent, useState } from 'react';

export function FileUploadUsageDemo() {
  return (
    <Field label="Documents" hint="PDF, up to 5 MB each.">
      {(control) => (
        <FileUpload {...control} name="docs" accept=".pdf" maxSize={5_000_000} multiple />
      )}
    </Field>
  );
}

export function FileUploadDropAreaDemo() {
  return (
    <Field label="Photos" hint="JPEG or PNG, up to 3 photos of 2 MB each.">
      {(control) => (
        <FileUpload
          {...control}
          name="photos"
          accept="image/jpeg,image/png"
          maxSize={2_000_000}
          multiple
          maxFiles={3}
          dropArea
        />
      )}
    </Field>
  );
}

export function FileUploadFormDemo() {
  const [submitted, setSubmitted] = useState('');

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const names = new FormData(event.currentTarget)
      .getAll('cv')
      .map((entry) => (entry instanceof File ? entry.name : String(entry)));
    setSubmitted(`cv=${names.join(', ')}`);
  }

  return (
    <form className="grid gap-3" onSubmit={handleSubmit}>
      <Field label="Your CV" hint="PDF or Word, up to 1 MB.">
        {(control) => (
          <FileUpload {...control} name="cv" accept=".pdf,.docx" maxSize={1_000_000} required />
        )}
      </Field>
      <button
        type="submit"
        className="justify-self-start rounded-md border border-fd-border px-3 py-1.5 text-sm"
      >
        Apply
      </button>
      <p role="status" className="m-0 font-mono text-sm">
        {submitted}
      </p>
    </form>
  );
}

// The drop texts and the mark before a refused file are CSS strings; the
// tokens are inherited, so a wrapper can set them for one part of the page.
const DUTCH_TEXTS = {
  '--artui-file-upload-drop-text': '"of sleep bestanden hierheen"',
  '--artui-file-upload-dragging-text': '"Laat los om toe te voegen"',
  '--artui-file-upload-error-label': '"Fout:"',
} as CSSProperties;

export function FileUploadTranslatedDemo() {
  return (
    <div style={DUTCH_TEXTS}>
      <Field label="Bijlagen" hint="PDF, tot 1 MB per bestand." errorLabel="Fout:">
        {(control) => (
          <FileUpload
            {...control}
            locale="nl-BE"
            accept=".pdf"
            maxSize={1_000_000}
            multiple
            dropArea
            messages={{
              valueMissing: 'Kies een bestand.',
              typeMismatch: '{name} moet een {types}-bestand zijn.',
              tooLarge: '{name} moet kleiner zijn dan {max}.',
              tooMany: 'Kies hoogstens {max} bestanden.',
              notMultiple: 'Kies één bestand.',
              chosen: '{count} bestanden gekozen',
              chosenOne: '{name} gekozen',
              removed: '{name} verwijderd',
              remove: '{name} verwijderen',
            }}
          />
        )}
      </Field>
    </div>
  );
}

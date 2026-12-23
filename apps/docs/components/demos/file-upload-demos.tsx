'use client';

import { Field, FileUpload } from '@artui/registry';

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
  return (
    <form
      method="post"
      encType="multipart/form-data"
      className="grid gap-3 justify-items-start"
      onSubmit={(event) => event.preventDefault()}
    >
      <Field label="Your CV" hint="PDF or Word, up to 1 MB.">
        {(control) => (
          <FileUpload {...control} name="cv" accept=".pdf,.docx" maxSize={1_000_000} required />
        )}
      </Field>
      <button type="submit">Apply</button>
    </form>
  );
}

export function FileUploadTranslatedDemo() {
  return (
    <div lang="nl">
      <style>{`
        :lang(nl) {
          --artui-file-upload-drop-text: "of sleep bestanden hierheen";
          --artui-file-upload-dragging-text: "Laat los om toe te voegen";
          --artui-file-upload-error-label: "Fout:";
        }
      `}</style>
      <Field label="Bijlagen" hint="PDF, tot 1 MB per bestand." errorLabel="Fout:">
        {(control) => (
          <FileUpload
            {...control}
            name="attachments"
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

<!--
  Type-only test file, checked by `pnpm typecheck:vue` (vue-tsc). Every line
  marked @vue-expect-error MUST be an error: if vue-tsc stops flagging one,
  the directive is unused and the check fails. Each one differs from a valid
  use above it in one thing only, so the error comes from the rule.
-->
<script setup lang="ts">
import { ref } from 'vue';

import Field from '../../../components/field/vue/field.vue';
import FileUpload from '../../../components/file-upload/vue/file-upload.vue';

const files = ref<File[]>([]);
const types = ref('.pdf');
const limit = ref(3);
</script>

<template>
  <!-- inside a Field, named through the slot's control -->
  <Field v-slot="{ control }" label="Documents" hint="PDF, up to 5 MB." error="The upload failed.">
    <FileUpload v-bind="control" v-model="files" name="docs" accept=".pdf" />
  </Field>
  <FileUpload v-model="files" aria-labelledby="documents-heading" />

  <!-- accept as literals and as a string -->
  <FileUpload aria-labelledby="docs" accept=".pdf" />
  <FileUpload aria-labelledby="docs" accept=".pdf, .docx,image/*" />
  <FileUpload aria-labelledby="docs" :accept="types" />

  <!-- one file, or several with a limit -->
  <FileUpload v-model="files" aria-labelledby="docs" multiple />
  <FileUpload v-model="files" aria-labelledby="docs" multiple :max-files="3" />
  <FileUpload v-model="files" aria-labelledby="docs" multiple :max-files="limit" />

  <!-- the rest -->
  <FileUpload
    id="docs"
    v-model="files"
    aria-labelledby="docs-label"
    aria-describedby="docs-hint"
    aria-invalid="false"
    name="docs"
    required
    disabled
    drop-area
    :max-size="5000000"
    locale="nl-BE"
    :messages="{ tooLarge: '{name} is groter dan {max}.', remove: '{name} verwijderen' }"
    class="wide"
    capture="environment"
  />

  <!-- @vue-expect-error no name: it needs the Field's label id -->
  <FileUpload v-model="files" />

  <!-- @vue-expect-error the label belongs on the Field -->
  <FileUpload v-model="files" aria-labelledby="docs" label="Documents" />

  <!-- @vue-expect-error the hint belongs on the Field -->
  <FileUpload v-model="files" aria-labelledby="docs" hint="PDF, up to 5 MB." />

  <!-- @vue-expect-error the error belongs on the Field -->
  <FileUpload v-model="files" aria-labelledby="docs" error="The upload failed." />

  <!-- @vue-expect-error a name of its own instead of the Field's label -->
  <FileUpload v-model="files" aria-label="Documents" />

  <!-- @vue-expect-error an extension without its dot -->
  <FileUpload aria-labelledby="docs" accept="pdf" />

  <!-- @vue-expect-error a bad token after a good one -->
  <FileUpload aria-labelledby="docs" accept=".pdf,docx" />

  <!-- @vue-expect-error max-files without multiple -->
  <FileUpload v-model="files" aria-labelledby="docs" :max-files="3" />

  <!-- @vue-expect-error the input is a file input -->
  <FileUpload v-model="files" aria-labelledby="docs" type="text" />

  <!-- @vue-expect-error the files are bound with v-model -->
  <FileUpload aria-labelledby="docs" value="report.pdf" />

  <!-- @vue-expect-error messages has no such key -->
  <FileUpload v-model="files" aria-labelledby="docs" :messages="{ tooBig: 'Too big' }" />
</template>

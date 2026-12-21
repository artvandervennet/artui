<!--
  Type-only test file, checked by `pnpm typecheck:vue` (vue-tsc). Every line
  marked @vue-expect-error MUST be an error: if vue-tsc stops flagging one,
  the directive is unused and the check fails. Each one differs from a valid
  use above it in one thing only, so the error comes from the rule.
-->
<script setup lang="ts">
import { ref } from 'vue';

import FileUpload from '../../../components/file-upload/vue/file-upload.vue';

const files = ref<File[]>([]);
const types = ref('.pdf');
const limit = ref(3);
</script>

<template>
  <!-- label, aria-label, aria-labelledby -->
  <FileUpload v-model="files" label="Documents" />
  <FileUpload v-model="files" aria-label="Documents" />
  <FileUpload v-model="files" aria-labelledby="documents-heading" />

  <!-- accept as literals and as a string -->
  <FileUpload label="Documents" accept=".pdf" />
  <FileUpload label="Documents" accept=".pdf, .docx,image/*" />
  <FileUpload label="Documents" :accept="types" />

  <!-- one file, or several with a limit -->
  <FileUpload v-model="files" label="Documents" multiple />
  <FileUpload v-model="files" label="Documents" multiple :max-files="3" />
  <FileUpload v-model="files" label="Documents" multiple :max-files="limit" />

  <!-- the rest -->
  <FileUpload
    id="docs"
    v-model="files"
    label="Documents"
    name="docs"
    required
    disabled
    drop-area
    :max-size="5000000"
    hint="PDF, up to 5 MB."
    error="The upload failed."
    locale="nl-BE"
    :messages="{ tooLarge: '{name} is groter dan {max}.', remove: '{name} verwijderen' }"
    class="wide"
    aria-describedby="note"
    capture="environment"
  />

  <!-- @vue-expect-error no name: needs label, aria-label or aria-labelledby -->
  <FileUpload v-model="files" />

  <!-- @vue-expect-error label and aria-label are mutually exclusive -->
  <FileUpload v-model="files" label="Documents" aria-label="Documents" />

  <!-- @vue-expect-error an extension without its dot -->
  <FileUpload label="Documents" accept="pdf" />

  <!-- @vue-expect-error a bad token after a good one -->
  <FileUpload label="Documents" accept=".pdf,docx" />

  <!-- @vue-expect-error max-files without multiple -->
  <FileUpload v-model="files" label="Documents" :max-files="3" />

  <!-- @vue-expect-error the input is a file input -->
  <FileUpload v-model="files" label="Documents" type="text" />

  <!-- @vue-expect-error the files are bound with v-model -->
  <FileUpload label="Documents" value="report.pdf" />

  <!-- @vue-expect-error the element sets aria-invalid; pass error instead -->
  <FileUpload v-model="files" label="Documents" aria-invalid="true" />

  <!-- @vue-expect-error messages has no such key -->
  <FileUpload v-model="files" label="Documents" :messages="{ tooBig: 'Too big' }" />
</template>

<script setup lang="ts">
import { ref } from 'vue';

import Field from '@/components/ui/vue/field.vue';
import FileUpload from '@/components/ui/vue/file-upload.vue';

// The texts below are Dutch, so the page is too: the :lang(nl) rule then applies.
document.documentElement.lang = 'nl-BE';

const attachments = ref<File[]>([]);
</script>

<template>
  <Field v-slot="{ control }" label="Bijlagen" hint="PDF, tot 1 MB per bestand." error-label="Fout:">
    <FileUpload
      v-bind="control"
      v-model="attachments"
      locale="nl-BE"
      accept=".pdf"
      :max-size="1000000"
      multiple
      drop-area
      :messages="{
        valueMissing: 'Kies een bestand.',
        typeMismatch: '{name} moet een {types}-bestand zijn.',
        tooLarge: '{name} moet kleiner zijn dan {max}.',
        tooMany: 'Kies hoogstens {max} bestanden.',
        notMultiple: 'Kies één bestand.',
        chosen: '{count} bestanden gekozen',
        chosenOne: '{name} gekozen',
        removed: '{name} verwijderd',
        remove: '{name} verwijderen',
      }"
    />
  </Field>
</template>

<style>
:root:lang(nl) {
  --artui-file-upload-drop-text: "of sleep bestanden hierheen";
  --artui-file-upload-dragging-text: "Laat los om toe te voegen";
  --artui-file-upload-error-label: "Fout:";
}
</style>

<script setup lang="ts">
import { ref } from 'vue';

import Field from '@/components/ui/vue/field.vue';
import FileUpload from '@/components/ui/vue/file-upload.vue';

const cv = ref<File[]>([]);
</script>

<template>
  <form method="post" enctype="multipart/form-data">
    <Field v-slot="{ control }" label="Your CV" hint="PDF or Word, up to 1 MB.">
      <FileUpload v-bind="control" v-model="cv" name="cv" accept=".pdf,.docx" :max-size="1000000" required />
    </Field>
    <button type="submit">Apply</button>
  </form>
</template>

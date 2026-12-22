<script setup lang="ts">
import { ref } from 'vue';

import Field from '@/components/ui/vue/field.vue';
import FileUpload from '@/components/ui/vue/file-upload.vue';

const photos = ref<File[]>([]);
</script>

<template>
  <Field v-slot="{ control }" label="Photos" hint="JPEG or PNG, up to 3 photos of 2 MB each.">
    <FileUpload
      v-bind="control"
      v-model="photos"
      name="photos"
      accept="image/jpeg,image/png"
      :max-size="2000000"
      multiple
      :max-files="3"
      drop-area
    />
  </Field>
</template>

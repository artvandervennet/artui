<script setup lang="ts">
import { ref } from 'vue';

import Button from '@/components/ui/vue/button.vue';

// Stands in for a request to your server.
function save(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 1500));
}

const isSaving = ref(false);
const message = ref('');

async function handleSave() {
  isSaving.value = true;
  message.value = '';
  await save();
  isSaving.value = false;
  message.value = 'Saved';
}
</script>

<template>
  <Button label="Save changes" :pending="isSaving" pending-label="Saving changes" @click="handleSave" />
  <p role="status">{{ message }}</p>
</template>

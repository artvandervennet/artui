<script setup lang="ts">
import { ref } from 'vue';

import Toaster from '@/components/ui/vue/toaster.vue';
import { toast } from '@/components/ui/toast-element';

const isNextStepShown = ref(false);

function saveDraft() {
  return new Promise((resolve) => setTimeout(resolve, 2000));
}

function showNextStep() {
  isNextStepShown.value = true;
}

async function handleClick() {
  isNextStepShown.value = false;
  const handle = toast.warning('Saving draft…', { duration: null });
  await saveDraft();
  handle.dismiss();
  await handle.done;
  showNextStep();
}
</script>

<template>
  <button type="button" @click="handleClick">Save draft</button>
  <output>{{ isNextStepShown ? 'Next step.' : '' }}</output>
  <Toaster />
</template>

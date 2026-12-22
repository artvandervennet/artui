<script setup lang="ts">
import { h, ref } from 'vue';

import Button from '@/components/ui/vue/button.vue';

const HEART_PATH = 'M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z';

const HeartIcon = () =>
  h('svg', { 'aria-hidden': 'true', viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.75', 'stroke-linejoin': 'round' }, [
    h('path', { d: HEART_PATH }),
  ]);

const HeartSolidIcon = () =>
  h('svg', { 'aria-hidden': 'true', viewBox: '0 0 24 24', fill: 'currentColor', stroke: 'currentColor', 'stroke-width': '1.75', 'stroke-linejoin': 'round' }, [
    h('path', { d: HEART_PATH }),
  ]);

let saveCount = 0;

// Stands in for a request to your server. Every second save fails, to show the rollback.
function save(pressed: boolean): Promise<void> {
  saveCount += 1;
  const isFailing = saveCount % 2 === 0;
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (isFailing) reject(new Error(`Could not save pressed: ${pressed}`));
      else resolve();
    }, 1000);
  });
}

const liked = ref(false);
const likes = ref(12);
const saving = ref(false);

async function like(pressed: boolean) {
  liked.value = pressed;
  likes.value += pressed ? 1 : -1;
  saving.value = true;
  try {
    await save(pressed);
  } catch {
    liked.value = !pressed;
    likes.value += pressed ? -1 : 1;
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <Button
    :pressed="liked"
    aria-label="Like"
    :pending="saving"
    rollback-message="Like not saved"
    :count="likes"
    count-label="likes"
    @update:pressed="like"
  >
    <template #icon><HeartIcon /></template>
    <template #pressed-icon><HeartSolidIcon /></template>
  </Button>
</template>

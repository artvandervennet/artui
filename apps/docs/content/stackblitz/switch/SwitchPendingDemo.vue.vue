<script setup lang="ts">
import { ref } from 'vue';

import Switch from '@/components/ui/vue/switch.vue';

const isOn = ref(false);
const isSaving = ref(false);
const message = ref('');

// A stand-in for a request to your server: every third save fails.
let saveCount = 0;
function saveSetting(name: string, value: boolean): Promise<void> {
  saveCount += 1;
  const shouldFail = saveCount % 3 === 0;
  return new Promise((resolve, reject) => {
    setTimeout(() => (shouldFail ? reject(new Error('Network error')) : resolve()), 1200);
  });
}

async function save(next: boolean) {
  isOn.value = next;
  isSaving.value = true;
  message.value = '';
  try {
    await saveSetting('alerts', next);
  } catch {
    isOn.value = !next;
    message.value = `Could not save. Notifications are still ${next ? 'off' : 'on'}.`;
  } finally {
    isSaving.value = false;
  }
}
</script>

<template>
  <Switch :model-value="isOn" label="Notifications" :pending="isSaving" @update:model-value="save" />
  <p>Every third change fails, to show the roll-back.</p>
  <p role="status">{{ message }}</p>
</template>

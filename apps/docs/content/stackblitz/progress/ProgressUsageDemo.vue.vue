<script setup lang="ts">
import { ref } from 'vue';

import Progress from '@/components/ui/vue/progress.vue';

const done = ref(0);
let timer: ReturnType<typeof setInterval> | undefined;

// A stand-in for an upload: one file every 600 ms.
function upload() {
  clearInterval(timer);
  done.value = 0;
  timer = setInterval(() => {
    done.value += 1;
    if (done.value === 8) clearInterval(timer);
  }, 600);
}
</script>

<template>
  <button type="button" @click="upload">Upload 8 files</button>
  <Progress label="Uploading files" :value="done" :max="8" :value-text="`${done} of 8 files`" />
</template>

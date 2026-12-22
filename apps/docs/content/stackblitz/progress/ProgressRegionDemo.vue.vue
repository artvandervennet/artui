<script setup lang="ts">
import { onUnmounted, ref } from 'vue';

import Progress from '@/components/ui/vue/progress.vue';

const RESULTS = ['Oak table', 'Walnut chair', 'Linen lamp', 'Wool rug'];
const loaded = ref<number | null>(null);
const total = RESULTS.length;

// A stand-in for a search: half a second before the size is known, then one result every 500 ms.
const timer = setInterval(() => {
  loaded.value = (loaded.value ?? -1) + 1;
  if (loaded.value === total) clearInterval(timer);
}, 500);
onUnmounted(() => clearInterval(timer));
</script>

<template>
  <Progress label="Loading results" :value="loaded" :max="total" region="results" />
  <section id="results" aria-label="Results">
    <ul>
      <li v-for="result in RESULTS.slice(0, loaded ?? 0)" :key="result">{{ result }}</li>
    </ul>
  </section>
</template>

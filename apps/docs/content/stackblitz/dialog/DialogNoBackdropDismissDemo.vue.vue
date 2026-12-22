<script setup lang="ts">
import { ref } from 'vue';

import Dialog from '@/components/ui/vue/dialog.vue';

const open = ref(false);
</script>

<template>
  <button type="button" @click="open = true">Continue</button>
  <Dialog :open="open" title="Required confirmation" :close-on-backdrop-click="false" @close="open = false">
    <p>Please confirm before continuing.</p>
    <button type="button" @click="open = false">OK</button>
  </Dialog>
</template>

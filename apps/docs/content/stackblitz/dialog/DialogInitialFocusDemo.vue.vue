<script setup lang="ts">
import { ref } from 'vue';

import Dialog from '@/components/ui/vue/dialog.vue';

const open = ref(false);

function handleDiscard() {
  open.value = false;
}
</script>

<template>
  <button type="button" @click="open = true">Close editor</button>
  <Dialog :open="open" title="Unsaved changes" @close="open = false">
    <button type="button" @click="handleDiscard">Discard changes</button>
    <button type="button" autofocus @click="open = false">Keep editing</button>
  </Dialog>
</template>

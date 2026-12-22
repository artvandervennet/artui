<script setup lang="ts">
import { ref } from 'vue';

import Dialog from '@/components/ui/vue/dialog.vue';
import DialogTrigger from '@/components/ui/vue/dialog-trigger.vue';

const open = ref(false);

function handleDelete() {
  open.value = false;
}
</script>

<template>
  <DialogTrigger controls="delete-account" :open="open" @click="open = true">Delete account</DialogTrigger>
  <Dialog
    id="delete-account"
    :open="open"
    title="Delete account"
    description="Your data will be permanently removed after 30 days."
    @close="open = false"
  >
    <button type="button" @click="open = false">Cancel</button>
    <button type="button" @click="handleDelete">Delete account</button>
  </Dialog>
</template>

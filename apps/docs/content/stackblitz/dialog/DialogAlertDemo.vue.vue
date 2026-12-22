<script setup lang="ts">
import { ref } from 'vue';

import Dialog from '@/components/ui/vue/dialog.vue';
import DialogTrigger from '@/components/ui/vue/dialog-trigger.vue';

const open = ref(false);
const isDeleted = ref(false);

function handleOpen() {
  isDeleted.value = false;
  open.value = true;
}

function handleDelete() {
  isDeleted.value = true;
  open.value = false;
}
</script>

<template>
  <DialogTrigger controls="delete-project" :open="open" @click="handleOpen">Delete project</DialogTrigger>
  <Dialog
    alert
    id="delete-project"
    :open="open"
    title="Delete project?"
    description="The project and its 24 files are deleted for good."
    cancel-label="Keep project"
    @close="open = false"
  >
    <button type="button" @click="handleDelete">Delete project</button>
  </Dialog>
  <output>{{ isDeleted ? 'Project deleted.' : '' }}</output>
</template>

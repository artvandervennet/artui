<script setup lang="ts">
import { ref } from 'vue';

import Dialog from '@/components/ui/vue/dialog.vue';

const open = ref(false);
</script>

<template>
  <h2 id="dialog-heading">Account settings</h2>
  <button type="button" @click="open = true">Edit settings</button>

  <Dialog :open="open" aria-labelledby="dialog-heading" @close="open = false">
    <p>Manage your account details.</p>
    <a href="/account">Open account page</a>
  </Dialog>
</template>

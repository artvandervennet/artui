<script setup lang="ts">
import Toaster from '@/components/ui/vue/toaster.vue';
import { toast } from '@/components/ui/toast-element';

function showToast() {
  toast.show({
    title: 'Profile updated.',
    description: 'Your display name is now visible to collaborators.',
    type: 'success',
    duration: 8000,
  });
}
</script>

<template>
  <button type="button" @click="showToast">Show toast</button>
  <Toaster />
</template>

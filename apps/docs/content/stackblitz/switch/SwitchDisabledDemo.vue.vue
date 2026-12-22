<script setup lang="ts">
import { ref } from 'vue';

import Switch from '@/components/ui/vue/switch.vue';

const location = ref(true);
</script>

<template>
  <Switch v-model="location" label="Location (set by your organisation)" disabled />
</template>

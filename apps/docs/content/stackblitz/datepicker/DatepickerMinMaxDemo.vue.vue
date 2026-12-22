<script setup lang="ts">
import { ref } from 'vue';

import Datepicker from '@/components/ui/vue/datepicker.vue';

const date = ref<Date | null>(null);
</script>

<template>
  <Datepicker
    v-model="date"
    label="Event date"
    :min="new Date(2026, 0, 1)"
    :max="new Date(2026, 11, 31)"
  />
</template>

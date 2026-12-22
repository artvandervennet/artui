<script setup lang="ts">
import { ref } from 'vue';

import Datepicker from '@/components/ui/vue/datepicker.vue';

const date = ref<Date | null>(null);
</script>

<template>
  <Datepicker
    v-model="date"
    label="Delivery date"
    :is-date-disabled="(day) => day.getDay() === 0 || day.getDay() === 6"
  />
</template>

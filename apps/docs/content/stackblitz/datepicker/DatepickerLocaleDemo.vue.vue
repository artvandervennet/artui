<script setup lang="ts">
import { ref } from 'vue';

import Datepicker from '@/components/ui/vue/datepicker.vue';

const date = ref<Date | null>(null);
</script>

<template>
  <Datepicker v-model="date" label="Datum" locale="nl-BE" />
</template>

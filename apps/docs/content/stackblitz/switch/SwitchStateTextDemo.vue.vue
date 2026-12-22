<script setup lang="ts">
import { ref } from 'vue';

import Switch from '@/components/ui/vue/switch.vue';

const wifi = ref(true);
const meldingen = ref(false);
</script>

<template>
  <Switch v-model="wifi" label="Wi-Fi" state-text />
  <Switch v-model="meldingen" label="Meldingen" :state-text="{ on: 'Aan', off: 'Uit' }" />
</template>

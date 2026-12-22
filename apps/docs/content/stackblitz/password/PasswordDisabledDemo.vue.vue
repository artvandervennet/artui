<script setup lang="ts">
import { ref } from 'vue';

import Password from '@/components/ui/vue/password.vue';

const password = ref('');
</script>

<template>
  <Password v-model="password" label="Password" autocomplete="current-password" disabled />
</template>

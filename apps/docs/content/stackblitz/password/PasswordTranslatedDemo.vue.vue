<script setup lang="ts">
import { ref } from 'vue';

import Password from '@/components/ui/vue/password.vue';

const password = ref('');
</script>

<template>
  <Password
    v-model="password"
    label="Wachtwoord"
    autocomplete="current-password"
    toggle-label="Wachtwoord tonen"
    shown-message="Wachtwoord zichtbaar"
    hidden-message="Wachtwoord verborgen"
  />
</template>

<script setup lang="ts">
import { ref } from 'vue';

import Password from '@/components/ui/vue/password.vue';

const password = ref('');
</script>

<template>
  <Password
    v-model="password"
    label="New password"
    autocomplete="new-password"
    name="new-password"
    :minlength="12"
    aria-describedby="new-password-hint"
  />
  <p id="new-password-hint">At least 12 characters.</p>
</template>

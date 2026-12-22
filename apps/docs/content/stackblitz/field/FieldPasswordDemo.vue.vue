<script setup lang="ts">
import { ref } from 'vue';

import Field from '@/components/ui/vue/field.vue';
import Password from '@/components/ui/vue/password.vue';

const password = ref('');
</script>

<template>
  <Field v-slot="{ control }" label="New password" hint="At least 12 characters." validate :messages="{ tooShort: 'Use at least 12 characters.' }">
    <Password v-bind="control" v-model="password" autocomplete="new-password" :minlength="12" required />
  </Field>
</template>

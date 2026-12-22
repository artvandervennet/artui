<script setup lang="ts">
import { ref } from 'vue';

import Field from '@/components/ui/vue/field.vue';

const bio = ref('');
</script>

<template>
  <Field label="Bio" hint="Shown on your profile." counter marker="optional">
    <textarea v-model="bio" name="bio" rows="3" maxlength="160" />
  </Field>
</template>

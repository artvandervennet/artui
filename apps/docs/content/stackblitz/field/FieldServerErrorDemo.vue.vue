<script setup lang="ts">
import { nextTick, ref, watch } from 'vue';

import Field from '@/components/ui/vue/field.vue';

const email = ref('');
const errors = ref<Record<string, string>>({});

watch(email, () => {
  errors.value = {};
});

// Stands in for a request to a server that always says the address is taken.
async function save(event: Event) {
  const form = event.currentTarget as HTMLFormElement;
  errors.value = { email: 'This address already has an account.' };
  await nextTick();
  form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
}
</script>

<template>
  <form novalidate @submit.prevent="save">
    <Field label="Email" :error="errors.email">
      <input v-model="email" type="email" name="email" autocomplete="email">
    </Field>
    <button type="submit">Create account</button>
  </form>
</template>

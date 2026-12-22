<script setup lang="ts">
import { ref } from 'vue';

import ErrorSummary, { type ErrorSummaryError } from '@/components/ui/vue/error-summary.vue';
import Field from '@/components/ui/vue/field.vue';

const TAKEN: ErrorSummaryError = {
  href: '#email',
  message: 'This email address already has an account',
};

const errors = ref<ErrorSummaryError[]>([]);

// Stands in for a request to a server that always says the address is taken.
function save() {
  errors.value = [];
  setTimeout(() => {
    errors.value = [TAKEN];
  }, 400);
}
</script>

<template>
  <form novalidate @submit.prevent="save">
    <ErrorSummary heading="There is a problem" :errors="errors" />
    <Field id="email" label="Email address" :error="errors[0]?.message">
      <input type="email" name="email" autocomplete="email" value="ada@example.com">
    </Field>
    <button type="submit">Create account</button>
  </form>
</template>

<script setup lang="ts">
import { ref } from 'vue';

import Field from '@/components/ui/vue/field.vue';
import NumberField from '@/components/ui/vue/number-field.vue';

const amount = ref<number | null>(null);
const submitted = ref('');

function handleSubmit(event: Event) {
  const data = new FormData(event.currentTarget as HTMLFormElement);
  submitted.value = `amount=${String(data.get('amount'))}`;
}
</script>

<template>
  <form @submit.prevent="handleSubmit">
    <Field v-slot="{ control }" label="Amount" hint="From 10 to 5,000, in steps of 10.">
      <NumberField
        v-bind="control"
        v-model="amount"
        name="amount"
        :min="10"
        :max="5000"
        :step="10"
        unit="€"
        required
      />
    </Field>
    <button type="submit">Transfer</button>
    <p role="status">{{ submitted }}</p>
  </form>
</template>

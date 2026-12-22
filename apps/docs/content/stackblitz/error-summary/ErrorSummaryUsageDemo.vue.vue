<script setup lang="ts">
import { ref } from 'vue';

import ErrorSummary from '@/components/ui/vue/error-summary.vue';
import Field from '@/components/ui/vue/field.vue';
import OptionGroup from '@/components/ui/vue/option-group.vue';
import OptionGroupOption from '@/components/ui/vue/option-group-option.vue';

const isSent = ref(false);

function save() {
  isSent.value = true;
}
</script>

<template>
  <form @submit.prevent="save">
    <ErrorSummary heading="There is a problem" />
    <Field label="Full name" validate :messages="{ valueMissing: 'Enter your full name' }">
      <input name="name" autocomplete="name" required>
    </Field>
    <OptionGroup legend="Contact preference" required>
      <OptionGroupOption value="email">Email</OptionGroupOption>
      <OptionGroupOption value="phone">Phone</OptionGroupOption>
    </OptionGroup>
    <button type="submit">Continue</button>
    <p role="status">{{ isSent ? 'Sent.' : '' }}</p>
  </form>
</template>

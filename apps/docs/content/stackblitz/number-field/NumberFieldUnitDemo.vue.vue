<script setup lang="ts">
import { ref } from 'vue';

import Field from '@/components/ui/vue/field.vue';
import NumberField from '@/components/ui/vue/number-field.vue';

const price = ref<number | null>(1234.5);
</script>

<template>
  <Field v-slot="{ control }" label="Price">
    <NumberField v-bind="control" v-model="price" name="price" :min="0" :step="0.01" unit="€" />
  </Field>
</template>

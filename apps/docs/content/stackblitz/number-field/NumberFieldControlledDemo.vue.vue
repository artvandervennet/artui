<script setup lang="ts">
import { ref } from 'vue';

import Field from '@/components/ui/vue/field.vue';
import NumberField from '@/components/ui/vue/number-field.vue';

const weight = ref<number | null>(2.5);
</script>

<template>
  <Field v-slot="{ control }" label="Weight">
    <NumberField v-bind="control" v-model="weight" unit="kg" :min="0" :max="30" :step="0.5" step-buttons />
  </Field>
  <p>The app holds: {{ String(weight) }}</p>
</template>

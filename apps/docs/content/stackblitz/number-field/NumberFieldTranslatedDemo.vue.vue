<script setup lang="ts">
import { ref } from 'vue';

import Field from '@/components/ui/vue/field.vue';
import NumberField from '@/components/ui/vue/number-field.vue';

const persons = ref<number | null>(2);
</script>

<template>
  <Field v-slot="{ control }" label="Aantal personen" error-label="Fout:">
    <NumberField
      v-bind="control"
      v-model="persons"
      locale="nl-BE"
      :min="1"
      :max="12"
      :step-buttons="{ decrease: 'Minder', increase: 'Meer' }"
      :messages="{
        valueMissing: 'Vul een aantal in.',
        badInput: 'Vul een getal in, zoals {example}.',
        rangeUnderflow: 'Vul {min} of meer in.',
        rangeOverflow: 'Vul {max} of minder in.',
        stepMismatch: 'Vul {lower} of {upper} in.',
      }"
    />
  </Field>
</template>

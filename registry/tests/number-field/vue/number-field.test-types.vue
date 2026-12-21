<!--
  Type-only test file, checked by `pnpm typecheck:vue` (vue-tsc). Every line
  marked @vue-expect-error MUST be an error: if vue-tsc stops flagging one,
  the directive is unused and the check fails. Each one differs from a valid
  use above it in one thing only, so the error comes from the rule.
-->
<script setup lang="ts">
import { ref } from 'vue';

import NumberField from '../../../components/number-field/vue/number-field.vue';

const quantity = ref<number | null>(1);
const limit = ref(10);
</script>

<template>
  <!-- label, aria-label, aria-labelledby -->
  <NumberField v-model="quantity" label="Quantity" />
  <NumberField v-model="quantity" aria-label="Quantity" />
  <NumberField v-model="quantity" aria-labelledby="quantity-heading" />

  <!-- no v-model, a default value -->
  <NumberField label="Quantity" />
  <NumberField label="Quantity" :default-value="1" />

  <!-- min, max and step as literals and as numbers -->
  <NumberField v-model="quantity" label="Quantity" :min="1" :max="10" :step="1" />
  <NumberField label="Price" :min="0" :max="99.99" :step="0.01" :large-step="1" />
  <NumberField label="Temperature" :min="-40" :max="-10" :default-value="-20" />
  <NumberField v-model="quantity" label="Quantity" :min="limit" :max="limit" :step="limit" />

  <!-- the rest -->
  <NumberField
    id="qty"
    v-model="quantity"
    label="Quantity"
    name="quantity"
    required
    disabled
    readonly
    unit="kg"
    hint="Up to 10 per order."
    error="Only 3 left."
    locale="nl-BE"
    :step-buttons="{ decrease: 'Minder', increase: 'Meer' }"
    :messages="{ rangeOverflow: 'Hoogstens {max}.' }"
    class="narrow"
    aria-describedby="note"
  />
  <NumberField v-model="quantity" label="Quantity" step-buttons />

  <!-- @vue-expect-error no name: needs label, aria-label or aria-labelledby -->
  <NumberField v-model="quantity" />

  <!-- @vue-expect-error label and aria-label are mutually exclusive -->
  <NumberField v-model="quantity" label="Quantity" aria-label="Quantity" />

  <!-- @vue-expect-error min above max -->
  <NumberField label="Quantity" :min="10" :max="1" />

  <!-- @vue-expect-error a step of 0 -->
  <NumberField label="Quantity" :step="0" />

  <!-- @vue-expect-error a negative step -->
  <NumberField label="Quantity" :step="-0.5" />

  <!-- @vue-expect-error a starting value above max -->
  <NumberField label="Quantity" :max="10" :default-value="12" />

  <!-- @vue-expect-error the element makes the text input a spinbutton -->
  <NumberField v-model="quantity" label="Quantity" type="number" />

  <!-- @vue-expect-error the element owns aria-valuenow -->
  <NumberField v-model="quantity" label="Quantity" aria-valuenow="1" />

  <!-- @vue-expect-error the number is bound with v-model -->
  <NumberField label="Quantity" value="1" />

  <!-- @vue-expect-error the step buttons need both words -->
  <NumberField v-model="quantity" label="Aantal" :step-buttons="{ decrease: 'Minder' }" />
</template>

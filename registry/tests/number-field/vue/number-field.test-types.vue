<!--
  Type-only test file, checked by `pnpm typecheck:vue` (vue-tsc). Every line
  marked @vue-expect-error MUST be an error: if vue-tsc stops flagging one,
  the directive is unused and the check fails. Each one differs from a valid
  use above it in one thing only, so the error comes from the rule.
-->
<script setup lang="ts">
import { ref } from 'vue';

import Field from '../../../components/field/vue/field.vue';
import NumberField from '../../../components/number-field/vue/number-field.vue';

const quantity = ref<number | null>(1);
const limit = ref(10);
</script>

<template>
  <!-- inside a Field, named through the slot's control -->
  <Field v-slot="{ control }" label="Quantity" hint="Up to 10 per order." error="Only 3 left.">
    <NumberField v-bind="control" v-model="quantity" name="quantity" />
  </Field>
  <NumberField v-model="quantity" aria-labelledby="quantity-heading" />

  <!-- no v-model, a default value -->
  <NumberField aria-labelledby="qty" />
  <NumberField aria-labelledby="qty" :default-value="1" />

  <!-- min, max and step as literals and as numbers -->
  <NumberField v-model="quantity" aria-labelledby="qty" :min="1" :max="10" :step="1" />
  <NumberField aria-labelledby="price" :min="0" :max="99.99" :step="0.01" :large-step="1" />
  <NumberField aria-labelledby="temperature" :min="-40" :max="-10" :default-value="-20" />
  <NumberField v-model="quantity" aria-labelledby="qty" :min="limit" :max="limit" :step="limit" />

  <!-- the rest -->
  <NumberField
    id="qty"
    v-model="quantity"
    aria-labelledby="qty-label"
    aria-describedby="qty-hint"
    aria-invalid="false"
    name="quantity"
    required
    disabled
    readonly
    unit="kg"
    locale="nl-BE"
    :step-buttons="{ decrease: 'Minder', increase: 'Meer' }"
    :messages="{ rangeOverflow: 'Hoogstens {max}.', valueMissing: 'Vul een aantal in.' }"
    class="narrow"
  />
  <NumberField v-model="quantity" aria-labelledby="qty" step-buttons />

  <!-- @vue-expect-error no name: it needs the Field's label id -->
  <NumberField v-model="quantity" />

  <!-- @vue-expect-error the label belongs on the Field -->
  <NumberField v-model="quantity" aria-labelledby="qty" label="Quantity" />

  <!-- @vue-expect-error the hint belongs on the Field -->
  <NumberField v-model="quantity" aria-labelledby="qty" hint="Up to 10 per order." />

  <!-- @vue-expect-error the error belongs on the Field -->
  <NumberField v-model="quantity" aria-labelledby="qty" error="Only 3 left." />

  <!-- @vue-expect-error a name of its own instead of the Field's label -->
  <NumberField v-model="quantity" aria-label="Quantity" />

  <!-- @vue-expect-error min above max -->
  <NumberField aria-labelledby="qty" :min="10" :max="1" />

  <!-- @vue-expect-error a step of 0 -->
  <NumberField aria-labelledby="qty" :step="0" />

  <!-- @vue-expect-error a negative step -->
  <NumberField aria-labelledby="qty" :step="-0.5" />

  <!-- @vue-expect-error a starting value above max -->
  <NumberField aria-labelledby="qty" :max="10" :default-value="12" />

  <!-- @vue-expect-error the element makes the text input a spinbutton -->
  <NumberField v-model="quantity" aria-labelledby="qty" type="number" />

  <!-- @vue-expect-error the element owns aria-valuenow -->
  <NumberField v-model="quantity" aria-labelledby="qty" aria-valuenow="1" />

  <!-- @vue-expect-error the number is bound with v-model -->
  <NumberField aria-labelledby="qty" value="1" />

  <!-- @vue-expect-error the step buttons need both words -->
  <NumberField v-model="quantity" aria-labelledby="qty" :step-buttons="{ decrease: 'Minder' }" />
</template>

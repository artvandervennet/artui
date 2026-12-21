<!--
  Type-only test file, checked by `pnpm typecheck:vue` (vue-tsc). Every line
  marked @vue-expect-error MUST be an error: if vue-tsc stops flagging one,
  the directive is unused and the check fails. Each one differs from a valid
  use above it in one thing only, so the error comes from the rule.
-->
<script setup lang="ts">
import { ref } from 'vue';

import RadioGroup from '../../../components/radio-group/vue/radio-group.vue';
import RadioGroupOption from '../../../components/radio-group/vue/radio-group-option.vue';

const delivery = ref('standard');
</script>

<template>
  <!-- a legend and v-model -->
  <RadioGroup v-model="delivery" legend="Delivery">
    <RadioGroupOption value="standard">Standard</RadioGroupOption>
    <RadioGroupOption value="express">Express</RadioGroupOption>
  </RadioGroup>

  <!-- an external heading, cards with descriptions and every string, no v-model -->
  <RadioGroup
    aria-labelledby="delivery-title"
    aria-describedby="delivery-intro"
    name="delivery"
    default-value="standard"
    hint="We ship from Ghent."
    required
    required-message="Choose how we deliver."
    error="Express is sold out."
    variant="cards"
    orientation="horizontal"
    disabled
    class="delivery"
  >
    <RadioGroupOption value="standard" description="3 to 5 working days" aria-describedby="note" class="x">
      Standard
    </RadioGroupOption>
    <RadioGroupOption value="express" disabled>Express</RadioGroupOption>
  </RadioGroup>

  <!-- @vue-expect-error the group needs a legend or aria-labelledby -->
  <RadioGroup v-model="delivery">
    <RadioGroupOption value="standard">Standard</RadioGroupOption>
  </RadioGroup>

  <!-- @vue-expect-error an empty legend names nothing -->
  <RadioGroup v-model="delivery" legend="">
    <RadioGroupOption value="standard">Standard</RadioGroupOption>
  </RadioGroup>

  <!-- @vue-expect-error a legend and aria-labelledby name the group twice -->
  <RadioGroup v-model="delivery" legend="Delivery" aria-labelledby="delivery-title">
    <RadioGroupOption value="standard">Standard</RadioGroupOption>
  </RadioGroup>

  <!-- @vue-expect-error an empty required message says nothing -->
  <RadioGroup v-model="delivery" legend="Delivery" required required-message="">
    <RadioGroupOption value="standard">Standard</RadioGroupOption>
  </RadioGroup>

  <!-- @vue-expect-error an unknown variant -->
  <RadioGroup v-model="delivery" legend="Delivery" variant="chips">
    <RadioGroupOption value="standard">Standard</RadioGroupOption>
  </RadioGroup>

  <!-- @vue-expect-error a value attribute would check radios behind v-model's back -->
  <RadioGroup legend="Delivery" value="standard">
    <RadioGroupOption value="standard">Standard</RadioGroupOption>
  </RadioGroup>

  <RadioGroup v-model="delivery" legend="Delivery">
    <!-- @vue-expect-error an option needs a value -->
    <RadioGroupOption>Standard</RadioGroupOption>
  </RadioGroup>
</template>

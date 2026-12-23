<!--
  Type-only test file, checked by `pnpm typecheck:vue` (vue-tsc). Every line
  marked @vue-expect-error MUST be an error: if vue-tsc stops flagging one,
  the directive is unused and the check fails. Each one differs from a valid
  use above it in one thing only, so the error comes from the rule.
-->
<script setup lang="ts">
import { ref } from 'vue';

import OptionGroup from '../../../components/option-group/vue/option-group.vue';
import OptionGroupOption from '../../../components/option-group/vue/option-group-option.vue';

const delivery = ref('standard');
const toppings = ref<string[]>([]);
const readonlyToppings = ref<readonly string[]>(['ham']);
const onDelivery = (value: string): void => void value;
const onToppings = (value: string[]): void => void value;
</script>

<template>
  <!-- one choice: a legend and v-model -->
  <OptionGroup v-model="delivery" legend="Delivery">
    <OptionGroupOption value="standard">Standard</OptionGroupOption>
    <OptionGroupOption value="express">Express</OptionGroupOption>
  </OptionGroup>

  <!-- one choice: an external heading, cards with descriptions and every string, no v-model -->
  <OptionGroup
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
    <OptionGroupOption value="standard" description="3 to 5 working days" aria-describedby="note" class="x">
      Standard
    </OptionGroupOption>
    <OptionGroupOption value="express" disabled>Express</OptionGroupOption>
  </OptionGroup>

  <!-- one choice: :multiple="false" spelled out, and a listener -->
  <OptionGroup legend="Delivery" :multiple="false" @update:model-value="onDelivery">
    <OptionGroupOption value="standard">Standard</OptionGroupOption>
  </OptionGroup>

  <!-- several choices: a legend, v-model and options -->
  <OptionGroup v-model="toppings" legend="Toppings" multiple>
    <OptionGroupOption value="ham">Ham</OptionGroupOption>
  </OptionGroup>

  <!-- several choices: a readonly list, and a listener -->
  <OptionGroup v-model="readonlyToppings" legend="Toppings" multiple />
  <OptionGroup legend="Toppings" multiple @update:model-value="onToppings" />

  <!-- several choices: every prop, and every string the user meets -->
  <OptionGroup
    v-model="toppings"
    legend="Toppings"
    multiple
    name="toppings"
    hint="Choose any."
    error="We are out of ham."
    required
    :min="1"
    min-message="Kies er minstens {min}."
    max-message="Kies er hoogstens {max}."
    select-all
    select-all-label="Alles kiezen"
    variant="cards"
    orientation="horizontal"
    disabled
    class="toppings"
  >
    <OptionGroupOption value="ham" description="From the farm" disabled class="option">Ham</OptionGroupOption>
  </OptionGroup>

  <!-- several choices: max with a hint, uncontrolled, named by a heading -->
  <OptionGroup aria-labelledby="toppings-heading" multiple :max="2" hint="Choose up to 2." :default-value="['ham']">
    <OptionGroupOption value="ham">Ham</OptionGroupOption>
  </OptionGroup>

  <!-- @vue-expect-error the group needs a legend or aria-labelledby -->
  <OptionGroup v-model="delivery">
    <OptionGroupOption value="standard">Standard</OptionGroupOption>
  </OptionGroup>

  <!-- @vue-expect-error an empty legend names nothing -->
  <OptionGroup v-model="delivery" legend="">
    <OptionGroupOption value="standard">Standard</OptionGroupOption>
  </OptionGroup>

  <!-- @vue-expect-error a legend and aria-labelledby name the group twice -->
  <OptionGroup v-model="delivery" legend="Delivery" aria-labelledby="delivery-title">
    <OptionGroupOption value="standard">Standard</OptionGroupOption>
  </OptionGroup>

  <!-- @vue-expect-error an empty required message says nothing -->
  <OptionGroup v-model="delivery" legend="Delivery" required required-message="">
    <OptionGroupOption value="standard">Standard</OptionGroupOption>
  </OptionGroup>

  <!-- @vue-expect-error an unknown variant -->
  <OptionGroup v-model="delivery" legend="Delivery" variant="chips">
    <OptionGroupOption value="standard">Standard</OptionGroupOption>
  </OptionGroup>

  <!-- @vue-expect-error a value attribute would check inputs behind v-model's back -->
  <OptionGroup legend="Delivery" value="standard">
    <OptionGroupOption value="standard">Standard</OptionGroupOption>
  </OptionGroup>

  <!-- @vue-expect-error one choice holds a string, not a list -->
  <OptionGroup v-model="toppings" legend="Delivery" />

  <!-- @vue-expect-error several choices hold a list, not a string -->
  <OptionGroup v-model="delivery" legend="Toppings" multiple />

  <!-- @vue-expect-error a listener for one choice receives a string -->
  <OptionGroup legend="Delivery" @update:model-value="onToppings" />

  <!-- @vue-expect-error min counts boxes, so it needs multiple -->
  <OptionGroup v-model="delivery" legend="Delivery" :min="1" />

  <!-- @vue-expect-error max counts boxes, so it needs multiple -->
  <OptionGroup v-model="delivery" legend="Delivery" :max="1" hint="Choose one." />

  <!-- @vue-expect-error min-message needs multiple -->
  <OptionGroup v-model="delivery" legend="Delivery" min-message="Kies er minstens {min}." />

  <!-- @vue-expect-error select-all needs multiple: radios allow one choice -->
  <OptionGroup v-model="delivery" legend="Delivery" select-all />

  <!-- @vue-expect-error required-message is for one choice; with multiple, min-message says it -->
  <OptionGroup v-model="toppings" legend="Toppings" multiple required required-message="Choose a topping." />

  <!-- @vue-expect-error max needs a hint that says it up front -->
  <OptionGroup v-model="toppings" legend="Toppings" multiple :max="2" />

  <!-- @vue-expect-error select-all would tick more boxes than max allows -->
  <OptionGroup v-model="toppings" legend="Toppings" multiple :max="2" hint="Choose up to 2." select-all />

  <OptionGroup v-model="delivery" legend="Delivery">
    <!-- @vue-expect-error an option needs a value -->
    <OptionGroupOption>Standard</OptionGroupOption>
  </OptionGroup>
</template>

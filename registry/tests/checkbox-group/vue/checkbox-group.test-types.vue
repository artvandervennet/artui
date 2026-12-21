<!--
  Type-only test file, checked by `pnpm typecheck:vue` (vue-tsc). Every line
  marked @vue-expect-error MUST be an error: if vue-tsc stops flagging one,
  the directive is unused and the check fails. Each one differs from a valid
  use above it in one thing only, so the error comes from the rule.
-->
<script setup lang="ts">
import { ref } from 'vue';

import CheckboxGroup from '../../../components/checkbox-group/vue/checkbox-group.vue';
import CheckboxGroupOption from '../../../components/checkbox-group/vue/checkbox-group-option.vue';

const toppings = ref<string[]>([]);
</script>

<template>
  <!-- a legend, v-model and options -->
  <CheckboxGroup v-model="toppings" legend="Toppings">
    <CheckboxGroupOption value="ham">Ham</CheckboxGroupOption>
  </CheckboxGroup>

  <!-- named by a heading outside the group -->
  <CheckboxGroup v-model="toppings" aria-labelledby="toppings-heading" aria-describedby="toppings-note">
    <CheckboxGroupOption value="ham" aria-describedby="ham-note">Ham</CheckboxGroupOption>
  </CheckboxGroup>

  <!-- every prop, and every string the user meets -->
  <CheckboxGroup
    v-model="toppings"
    legend="Toppings"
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
    <CheckboxGroupOption value="ham" description="From the farm" disabled class="option">Ham</CheckboxGroupOption>
  </CheckboxGroup>

  <!-- max with a hint, uncontrolled -->
  <CheckboxGroup legend="Toppings" :max="2" hint="Choose up to 2." :default-value="['ham']">
    <CheckboxGroupOption value="ham">Ham</CheckboxGroupOption>
  </CheckboxGroup>

  <!-- @vue-expect-error the group needs a name: a legend or aria-labelledby -->
  <CheckboxGroup v-model="toppings"><CheckboxGroupOption value="ham">Ham</CheckboxGroupOption></CheckboxGroup>

  <!-- @vue-expect-error an empty legend names nothing -->
  <CheckboxGroup v-model="toppings" legend=""><CheckboxGroupOption value="ham">Ham</CheckboxGroupOption></CheckboxGroup>

  <!-- @vue-expect-error a legend and aria-labelledby name the group twice -->
  <CheckboxGroup v-model="toppings" legend="Toppings" aria-labelledby="toppings-heading" />

  <!-- @vue-expect-error max needs a hint that says it up front -->
  <CheckboxGroup v-model="toppings" legend="Toppings" :max="2" />

  <!-- @vue-expect-error select-all would tick more boxes than max allows -->
  <CheckboxGroup v-model="toppings" legend="Toppings" :max="2" hint="Choose up to 2." select-all />

  <!-- @vue-expect-error the value is bound with v-model -->
  <CheckboxGroup legend="Toppings" value="ham" />

  <!-- @vue-expect-error an unknown variant -->
  <CheckboxGroup v-model="toppings" legend="Toppings" variant="pills" />

  <CheckboxGroup v-model="toppings" legend="Toppings">
    <!-- @vue-expect-error an option needs a value -->
    <CheckboxGroupOption>Ham</CheckboxGroupOption>
  </CheckboxGroup>
</template>

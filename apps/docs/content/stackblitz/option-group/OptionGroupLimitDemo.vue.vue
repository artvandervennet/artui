<script setup lang="ts">
import { ref } from 'vue';

import OptionGroup from '@/components/ui/vue/option-group.vue';
import OptionGroupOption from '@/components/ui/vue/option-group-option.vue';

const toppings = ref<string[]>(['cheese']);
</script>

<template>
  <OptionGroup v-model="toppings" legend="Toppings" multiple name="toppings" hint="Choose up to 2." :max="2">
    <OptionGroupOption value="cheese">Cheese</OptionGroupOption>
    <OptionGroupOption value="ham">Ham</OptionGroupOption>
    <OptionGroupOption value="olives">Olives</OptionGroupOption>
    <OptionGroupOption value="pineapple">Pineapple</OptionGroupOption>
  </OptionGroup>
  <p>Chosen: {{ toppings.join(', ') || 'none' }}</p>
</template>

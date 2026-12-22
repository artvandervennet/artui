<script setup lang="ts">
import { ref } from 'vue';

import OptionGroup from '@/components/ui/vue/option-group.vue';
import OptionGroupOption from '@/components/ui/vue/option-group-option.vue';

const beleg = ref<string[]>([]);
</script>

<template>
  <OptionGroup
    v-model="beleg"
    legend="Beleg"
    multiple
    name="beleg"
    hint="Kies er minstens twee."
    :min="2"
    min-message="Kies er minstens {min}."
    select-all
    select-all-label="Alles kiezen"
  >
    <OptionGroupOption value="kaas">Kaas</OptionGroupOption>
    <OptionGroupOption value="ham">Ham</OptionGroupOption>
    <OptionGroupOption value="olijven">Olijven</OptionGroupOption>
  </OptionGroup>
</template>

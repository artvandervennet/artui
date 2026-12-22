<script setup lang="ts">
import { ref } from 'vue';

import Combobox from '@/components/ui/vue/combobox.vue';
import ComboboxOption from '@/components/ui/vue/combobox-option.vue';

const CITIES = [
  { value: 'ant', label: 'Antwerp' },
  { value: 'bru', label: 'Bruges' },
  { value: 'bxl', label: 'Brussels' },
  { value: 'ghe', label: 'Ghent' },
  { value: 'leu', label: 'Leuven' },
  { value: 'lie', label: 'Liège' },
  { value: 'nam', label: 'Namur' },
];

const stad = ref('');
</script>

<template>
  <div lang="nl">
    <Combobox
      v-model="stad"
      label="Stad"
      name="stad"
      filter
      clearable
      clear-label="Wissen"
      results-message="{count} resultaten beschikbaar."
      one-result-message="1 resultaat beschikbaar."
      no-results-message="Geen resultaten."
      loading-message="Laden…"
      invalid-message="Kies een van de suggesties."
    >
      <ComboboxOption v-for="city in CITIES" :key="city.value" :value="city.value">
        {{ city.label }}
      </ComboboxOption>
    </Combobox>
  </div>
</template>

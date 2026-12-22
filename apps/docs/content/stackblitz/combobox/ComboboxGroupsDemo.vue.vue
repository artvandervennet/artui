<script setup lang="ts">
import { ref } from 'vue';

import Combobox from '@/components/ui/vue/combobox.vue';
import ComboboxGroup from '@/components/ui/vue/combobox-group.vue';
import ComboboxOption from '@/components/ui/vue/combobox-option.vue';

const city = ref('');
</script>

<template>
  <Combobox v-model="city" label="City" name="city" filter>
    <ComboboxGroup label="Flanders">
      <ComboboxOption value="ant">Antwerp</ComboboxOption>
      <ComboboxOption value="bru">Bruges</ComboboxOption>
      <ComboboxOption value="ghe">Ghent</ComboboxOption>
      <ComboboxOption value="leu">Leuven</ComboboxOption>
    </ComboboxGroup>
    <ComboboxGroup label="Wallonia">
      <ComboboxOption value="lie">Liège</ComboboxOption>
      <ComboboxOption value="nam">Namur</ComboboxOption>
    </ComboboxGroup>
  </Combobox>
</template>

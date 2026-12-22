<script setup lang="ts">
import { ref } from 'vue';

import Combobox from '@/components/ui/vue/combobox.vue';
import ComboboxOption from '@/components/ui/vue/combobox-option.vue';

const contacts = [
  { id: 'u1', email: 'jane@example.com' },
  { id: 'u2', email: 'james@example.com' },
  { id: 'u3', email: 'jurgen@example.com' },
];

const email = ref('');
</script>

<template>
  <Combobox v-model="email" label="Invite" name="invite" type="email" free-text filter>
    <ComboboxOption v-for="contact in contacts" :key="contact.id" :value="contact.email">
      {{ contact.email }}
    </ComboboxOption>
  </Combobox>
</template>

<script setup lang="ts">
import { ref } from 'vue';

import Field from '@/components/ui/vue/field.vue';

const phone = ref('');
</script>

<template>
  <Field
    label="Telefoon"
    marker="optional"
    optional-text="(optioneel)"
    error-label="Fout:"
    validate
    :messages="{ patternMismatch: 'Schrijf alleen cijfers, spaties en een + vooraan.' }"
  >
    <input v-model="phone" type="tel" name="phone" autocomplete="tel" pattern="\+?[0-9 ]+">
  </Field>
</template>

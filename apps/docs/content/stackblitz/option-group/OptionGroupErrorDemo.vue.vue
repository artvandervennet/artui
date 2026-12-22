<script setup lang="ts">
import { ref } from 'vue';

import OptionGroup from '@/components/ui/vue/option-group.vue';
import OptionGroupOption from '@/components/ui/vue/option-group-option.vue';

const delivery = ref('express');
</script>

<template>
  <OptionGroup v-model="delivery" legend="Delivery" error="Express is sold out today. Choose another option.">
    <OptionGroupOption value="standard">Standard</OptionGroupOption>
    <OptionGroupOption value="express">Express</OptionGroupOption>
  </OptionGroup>
</template>

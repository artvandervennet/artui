<script setup lang="ts">
import { ref } from 'vue';

import OptionGroup from '@/components/ui/vue/option-group.vue';
import OptionGroupOption from '@/components/ui/vue/option-group-option.vue';

const delivery = ref('');
</script>

<template>
  <form>
    <OptionGroup v-model="delivery" legend="Delivery" required required-message="Choose how we deliver your order.">
      <OptionGroupOption value="standard">Standard</OptionGroupOption>
      <OptionGroupOption value="express">Express</OptionGroupOption>
    </OptionGroup>
    <button>Send</button>
  </form>
</template>

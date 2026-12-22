<script setup lang="ts">
import { ref } from 'vue';

import OptionGroup from '@/components/ui/vue/option-group.vue';
import OptionGroupOption from '@/components/ui/vue/option-group-option.vue';

const mode = ref('copy');
</script>

<template>
  <OptionGroup v-model="mode" legend="Share how" variant="cards">
    <OptionGroupOption value="copy" description="They get their own copy and can change it.">Copy the list</OptionGroupOption>
    <OptionGroupOption value="linked" description="They see every change you make.">Share the list itself</OptionGroupOption>
  </OptionGroup>
</template>

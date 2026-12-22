<script setup lang="ts">
import { ref } from 'vue';

import OptionGroup from '@/components/ui/vue/option-group.vue';
import OptionGroupOption from '@/components/ui/vue/option-group-option.vue';

const days = ref<string[]>([]);
</script>

<template>
  <OptionGroup v-model="days" legend="Days" multiple name="days" orientation="horizontal">
    <OptionGroupOption value="mon">Monday</OptionGroupOption>
    <OptionGroupOption value="tue">Tuesday</OptionGroupOption>
    <OptionGroupOption value="wed">Wednesday</OptionGroupOption>
  </OptionGroup>
</template>

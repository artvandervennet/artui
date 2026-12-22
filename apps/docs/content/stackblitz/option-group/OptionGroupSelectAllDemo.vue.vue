<script setup lang="ts">
import { ref } from 'vue';

import OptionGroup from '@/components/ui/vue/option-group.vue';
import OptionGroupOption from '@/components/ui/vue/option-group-option.vue';

const wishes = ref<string[]>(['socks']);
</script>

<template>
  <OptionGroup v-model="wishes" legend="Wishes to take over" multiple name="wishes" select-all>
    <OptionGroupOption value="socks">Wool socks</OptionGroupOption>
    <OptionGroupOption value="teapot">Teapot</OptionGroupOption>
    <OptionGroupOption value="book">Cookbook</OptionGroupOption>
    <OptionGroupOption value="game" disabled description="Already on your list">Board game</OptionGroupOption>
  </OptionGroup>
</template>

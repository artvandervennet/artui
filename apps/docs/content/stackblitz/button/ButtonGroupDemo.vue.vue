<script setup lang="ts">
import { ref } from 'vue';

import ButtonGroup from '@/components/ui/vue/button-group.vue';
import ButtonGroupItem from '@/components/ui/vue/button-group-item.vue';

const align = ref<string | null>('left');
</script>

<template>
  <ButtonGroup v-model="align" type="single" aria-label="Text alignment">
    <ButtonGroupItem value="left" label="Left" />
    <ButtonGroupItem value="center" label="Center" />
    <ButtonGroupItem value="right" label="Right" />
  </ButtonGroup>
</template>

<script setup lang="ts">
import { h, ref } from 'vue';

import Button from '@/components/ui/vue/button.vue';
import Tooltip from '@/components/ui/vue/tooltip.vue';

const isBold = ref(false);

function BoldIcon() {
  return h(
    'svg',
    {
      width: 20,
      height: 20,
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': 1.75,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
    },
    [h('path', { d: 'M7 5h6a3.5 3.5 0 0 1 0 7H7zM7 12h7a3.5 3.5 0 0 1 0 7H7z' })],
  );
}
</script>

<template>
  <Tooltip id="bold-tip" kind="label" text="Bold">
    <Button v-model:pressed="isBold" aria-labelledby="bold-tip">
      <template #icon><BoldIcon /></template>
    </Button>
  </Tooltip>
</template>

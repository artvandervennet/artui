<script setup lang="ts">
import { h } from 'vue';

import Tooltip from '@/components/ui/vue/tooltip.vue';

function CopyIcon() {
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
    [
      h('rect', { x: 8, y: 8, width: 12, height: 12, rx: 2 }),
      h('path', { d: 'M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2' }),
    ],
  );
}

function copyLink() {
  navigator.clipboard.writeText(location.href);
}
</script>

<template>
  <Tooltip kind="label" text="Copy link">
    <button type="button" @click="copyLink">
      <CopyIcon aria-hidden="true" />
    </button>
  </Tooltip>
</template>

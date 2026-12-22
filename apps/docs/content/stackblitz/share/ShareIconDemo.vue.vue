<script setup lang="ts">
import { h } from 'vue';

import Share from '@/components/ui/vue/share.vue';

const ShareIcon = () =>
  h(
    'svg',
    {
      'aria-hidden': 'true',
      viewBox: '0 0 24 24',
      width: '1em',
      height: '1em',
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': '2',
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
    },
    [
      h('circle', { cx: '18', cy: '5', r: '3' }),
      h('circle', { cx: '6', cy: '12', r: '3' }),
      h('circle', { cx: '18', cy: '19', r: '3' }),
      h('path', { d: 'm8.6 13.5 6.8 4M15.4 6.5l-6.8 4' }),
    ],
  );
</script>

<template>
  <Share aria-label="Share this page">
    <template #icon><ShareIcon /></template>
  </Share>
</template>

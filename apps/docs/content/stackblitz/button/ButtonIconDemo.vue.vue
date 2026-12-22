<script setup lang="ts">
import { h, ref } from 'vue';

import Button from '@/components/ui/vue/button.vue';

const ICON_ATTRIBUTES = {
  'aria-hidden': 'true',
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  'stroke-width': '1.75',
  'stroke-linecap': 'round',
  'stroke-linejoin': 'round',
};

const TrashIcon = () => h('svg', ICON_ATTRIBUTES, [h('path', { d: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3' })]);
const DownloadIcon = () => h('svg', ICON_ATTRIBUTES, [h('path', { d: 'M12 4v11M7 10l5 5 5-5M5 20h14' })]);

const message = ref('');

function deleteList() {
  message.value = 'List deleted';
}

function download() {
  message.value = 'Download started';
}
</script>

<template>
  <Button aria-label="Delete list" @click="deleteList">
    <template #icon><TrashIcon /></template>
  </Button>
  <Button label="Download" @click="download">
    <template #icon><DownloadIcon /></template>
  </Button>
  <p role="status">{{ message }}</p>
</template>

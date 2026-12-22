<script setup lang="ts">
import { ref } from 'vue';

import Tree from '@/components/ui/vue/tree.vue';
import TreeItem from '@/components/ui/vue/tree-item.vue';

const files = ref<string[]>([]);
</script>

<template>
  <Tree v-model="files" aria-label="Files to share" selection-mode="multiple">
    <TreeItem value="src" label="src" default-expanded>
      <TreeItem value="src/index.ts">index.ts</TreeItem>
    </TreeItem>
    <TreeItem value="README.md">README.md</TreeItem>
  </Tree>
  <p>{{ files.length === 0 ? 'No files selected.' : `${files.length} selected: ${files.join(', ')}` }}</p>
</template>

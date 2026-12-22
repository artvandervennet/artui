<script setup lang="ts">
import { ref } from 'vue';

import Tree from '@/components/ui/vue/tree.vue';
import TreeItem from '@/components/ui/vue/tree-item.vue';

const expanded = ref(['src']);
</script>

<template>
  <button type="button" @click="expanded = ['src', 'src/components']">Expand all</button>
  <Tree v-model:expanded="expanded" aria-label="Project files">
    <TreeItem value="src" label="src">
      <TreeItem value="src/components" label="components">
        <TreeItem value="src/components/button.tsx">button.tsx</TreeItem>
      </TreeItem>
    </TreeItem>
  </Tree>
</template>

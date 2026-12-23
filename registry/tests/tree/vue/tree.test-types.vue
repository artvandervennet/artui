<!--
  Type-only test file, checked by `pnpm typecheck:vue` (vue-tsc). Every line
  marked @vue-expect-error MUST be an error: if vue-tsc stops flagging one,
  the directive is unused and the check fails. Each one differs from a valid
  use above it in one thing only, so the error comes from the rule.
-->
<script setup lang="ts">
import { ref } from 'vue';

import Tree from '../../../components/tree/vue/tree.vue';
import TreeItem from '../../../components/tree/vue/tree-item.vue';

const file = ref('readme');
const files = ref<string[]>([]);
const open = ref<string[]>(['src']);
</script>

<template>
  <!-- No selection, with every item option. -->
  <Tree aria-label="Files" v-model:expanded="open" class="files">
    <TreeItem value="src" label="src" default-expanded>
      <TreeItem value="index">index.ts</TreeItem>
    </TreeItem>
    <TreeItem value="new" @click="() => undefined">New file</TreeItem>
    <TreeItem value="start" href="/start" aria-current="page">Getting started</TreeItem>
  </Tree>

  <!-- Single selection, bound. -->
  <Tree v-model="file" aria-labelledby="files-heading" selection-mode="single" />

  <!-- Multiple selection, bound and uncontrolled. -->
  <Tree v-model="files" aria-label="Files" selection-mode="multiple" />
  <Tree aria-label="Files" selection-mode="multiple" :default-value="['readme']" :default-expanded="['src']" />

  <!-- @vue-expect-error the tree needs a name -->
  <Tree />

  <!-- @vue-expect-error the tree takes one name, not both -->
  <Tree aria-label="Files" aria-labelledby="files-heading" />

  <!-- @vue-expect-error a name that says nothing -->
  <Tree aria-label="" />

  <!-- @vue-expect-error without a selection mode there is no v-model -->
  <Tree v-model="file" aria-label="Files" />

  <!-- @vue-expect-error single mode binds one value, not a list -->
  <Tree v-model="files" aria-label="Files" selection-mode="single" />

  <!-- @vue-expect-error multiple mode binds a list -->
  <Tree v-model="file" aria-label="Files" selection-mode="multiple" />

  <!-- @vue-expect-error selection-mode is "none", "single" or "multiple" -->
  <Tree aria-label="Files" selection-mode="many" />

  <!-- @vue-expect-error bind the selection with v-model, not a value attribute -->
  <Tree aria-label="Files" selection-mode="single" value="readme" />

  <!-- @vue-expect-error every item needs a value -->
  <TreeItem>README.md</TreeItem>

  <!-- @vue-expect-error a label that says nothing -->
  <TreeItem value="a" label="icon" />

  <!-- @vue-expect-error the element owns aria-expanded -->
  <TreeItem value="a" aria-expanded="true">A</TreeItem>
</template>

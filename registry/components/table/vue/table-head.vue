<script setup lang="ts">
/** The `<thead>` of a Table: one TableRow of TableColumnHeaders. Attributes go to the `<thead>`. */
import type { HTMLAttributes } from 'vue';

// Attributes reach the <thead> as Vue's fallthrough; vue-tsc still checks them.
defineProps</* @vue-ignore */ HTMLAttributes>();
</script>

<template>
  <thead><slot /></thead>
</template>

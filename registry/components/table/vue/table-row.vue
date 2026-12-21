<script setup lang="ts">
/** A `<tr>` of a Table. Attributes go to the `<tr>`. */
import type { HTMLAttributes } from 'vue';

// Attributes reach the <tr> as Vue's fallthrough; vue-tsc still checks them.
defineProps</* @vue-ignore */ HTMLAttributes>();
</script>

<template>
  <tr><slot /></tr>
</template>

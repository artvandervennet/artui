<script setup lang="ts">
/** A `<tbody>` of a Table, holding its TableRows. Attributes go to the `<tbody>`. */
import type { HTMLAttributes } from 'vue';

// Attributes reach the <tbody> as Vue's fallthrough; vue-tsc still checks them.
defineProps</* @vue-ignore */ HTMLAttributes>();
</script>

<template>
  <tbody><slot /></tbody>
</template>

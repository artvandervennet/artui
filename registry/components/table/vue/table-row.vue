<script setup lang="ts">
/** A `<tr>` of a Table. Attributes go to the `<tr>`. */
import { provide, useId } from 'vue';

import { ROW_CONTEXT } from './table.vue';

import type { HTMLAttributes } from 'vue';

// Attributes reach the <tr> as Vue's fallthrough; vue-tsc still checks them.
defineProps</* @vue-ignore */ HTMLAttributes>();

provide(ROW_CONTEXT, `${useId()}-row`);
</script>

<template>
  <tr><slot /></tr>
</template>

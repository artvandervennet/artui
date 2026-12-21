<script setup lang="ts">
/**
 * An option of a Combobox. Its text is its accessible name; for a rich
 * option (a picture, a second line) pass `label`, the text written to the
 * input when the option is accepted. `class` and other attributes go to the
 * option.
 */
import { computed, useId } from 'vue';

import type { AccessibleText } from '../../../lib/a11y-types';

const props = defineProps<{ value: string; label?: AccessibleText; disabled?: boolean }>();
defineSlots<{ default?: () => unknown }>();

const id = useId();
// NOTE: bound as an object because vue-tsc's strictTemplates rejects data-*
// attributes, and a consumer's vue-tsc checks this file with their options.
// The element writes aria-selected and hidden; Vue would warn while it hydrates.
const attributes = computed(() => ({
  'data-value': props.value,
  'data-label': props.label,
  'data-allow-mismatch': 'attribute',
}));
</script>

<template>
  <div :id="id" v-bind="attributes" role="option" aria-selected="false" :aria-disabled="props.disabled ? 'true' : undefined">
    <slot />
  </div>
</template>

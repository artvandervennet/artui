<script lang="ts">
/**
 * The button inside an AccordionHeader. It runs the `--toggle` command on
 * its item's panel, so it works before hydration, and carries
 * `aria-expanded` and, for a disabled item, `aria-disabled`.
 *
 * The slot is the button's name; for a button without text, pass
 * `aria-label` or `aria-labelledby` instead, never both. `class` goes on
 * the button.
 */
import type { AccessibleText } from '../../../lib/a11y-types';

type AccordionTriggerOwnProps = {
  // Attributes the trigger and the element own. A disabled item stays in
  // the Tab order: pass `disabled` to AccordionItem, not to the button.
  type?: never;
  command?: never;
  commandfor?: never;
  disabled?: never;
  'aria-expanded'?: never;
  'aria-disabled'?: never;
};

type TriggerNameProps =
  | { 'aria-label'?: never; 'aria-labelledby'?: never }
  | { 'aria-label': AccessibleText; 'aria-labelledby'?: never }
  | { 'aria-label'?: never; 'aria-labelledby': string };

export type AccordionTriggerProps = AccordionTriggerOwnProps & TriggerNameProps;
</script>

<script setup lang="ts">
import { useRequiredInject } from '../../../lib/vue/use-required-inject';
import { ACCORDION_ITEM_CONTEXT } from './accordion-item.vue';

// The name props stay out of the runtime props, so they reach the <button>
// as attributes. The owned ones are runtime props, so a value passed anyway
// is dropped instead of overriding the trigger's.
defineProps<AccordionTriggerOwnProps & /* @vue-ignore */ TriggerNameProps>();

const { panelId, isOpen, isDisabled } = useRequiredInject(
  ACCORDION_ITEM_CONTEXT,
  '[artui] <AccordionTrigger> must be rendered inside <AccordionItem>.',
);
// NOTE: bound as an object because vue-tsc's strictTemplates rejects
// attributes Vue's DOM types lack, and a consumer's vue-tsc checks this file.
const toggleCommand = { commandfor: panelId, command: '--toggle' };
</script>

<template>
  <button
    type="button"
    v-bind="toggleCommand"
    :aria-expanded="isOpen"
    :aria-disabled="isDisabled ? 'true' : undefined"
  >
    <slot />
  </button>
</template>

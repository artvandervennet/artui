<script lang="ts">
/**
 * One item of an Accordion, holding an AccordionHeader and an
 * AccordionPanel. It renders no element of its own: its heading and panel
 * are direct children of `<artui-accordion>`, so the heading keeps its
 * place in the page outline. `class` goes on both, the heading and the panel.
 */
import type { ClassValue, InjectionKey, Ref } from 'vue';

export type AccordionItemProps = {
  /** Stable identifier, written to data-value on the panel. Required; the element reports duplicates. */
  value: string;
  /** Marks the item unavailable: its button gets aria-disabled and does not toggle. */
  disabled?: boolean;
};

export interface AccordionItemContext {
  value: Readonly<Ref<string>>;
  panelId: string;
  isDisabled: Readonly<Ref<boolean>>;
  isOpen: Readonly<Ref<boolean>>;
  className: Readonly<Ref<ClassValue>>;
}

export const ACCORDION_ITEM_CONTEXT: InjectionKey<AccordionItemContext> = Symbol('artui-accordion-item');
</script>

<script setup lang="ts">
import { computed, provide, toRef, useAttrs, useId } from 'vue';

import { useRequiredInject } from '../../../lib/vue/use-required-inject';
import { ACCORDION_CONTEXT } from './accordion.vue';

// The item renders a fragment, which cannot take attributes: its class is
// handed to the heading and the panel instead.
defineOptions({ inheritAttrs: false });

const props = defineProps<AccordionItemProps>();
const attrs = useAttrs();
const { openValues } = useRequiredInject(
  ACCORDION_CONTEXT,
  '[artui] <AccordionItem> must be rendered inside <Accordion>.',
);
const uid = useId();

provide(ACCORDION_ITEM_CONTEXT, {
  value: toRef(() => props.value),
  panelId: `${uid}-panel`,
  isDisabled: toRef(() => props.disabled),
  isOpen: computed(() => openValues.value.includes(props.value)),
  className: toRef(() => attrs.class as ClassValue),
});
</script>

<template>
  <slot />
</template>

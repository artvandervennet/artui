<script setup lang="ts">
/**
 * The heading of an accordion item, at the level Accordion's headingLevel
 * sets. It holds the AccordionTrigger. `class` goes on the heading, after
 * the item's class.
 */
import { computed } from 'vue';

import { useRequiredInject } from '../../../lib/vue/use-required-inject';
import { ACCORDION_CONTEXT } from './accordion.vue';
import { ACCORDION_ITEM_CONTEXT } from './accordion-item.vue';

const { headingLevel } = useRequiredInject(
  ACCORDION_CONTEXT,
  '[artui] <AccordionHeader> must be rendered inside <Accordion>.',
);
const { className } = useRequiredInject(
  ACCORDION_ITEM_CONTEXT,
  '[artui] <AccordionHeader> must be rendered inside <AccordionItem>.',
);
// NOTE: an object without a class key when the item has none. `:class` on
// a dynamic component always renders `class`, empty or not, which also made
// the server HTML differ between the client and the SSR build.
const itemClass = computed(() => (className.value ? { class: className.value } : {}));
</script>

<template>
  <component :is="`h${headingLevel}`" v-bind="itemClass"><slot /></component>
</template>

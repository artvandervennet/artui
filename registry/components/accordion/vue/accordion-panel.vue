<script setup lang="ts">
/**
 * The panel of an accordion item, right after its heading. A closed panel
 * renders with `hidden="until-found"`, so find-in-page reaches its text even
 * before the element runs and opens the item. `class` goes on the panel,
 * after the item's class.
 */
import { computed, shallowRef, watch } from 'vue';

import { useRequiredInject } from '../../../lib/vue/use-required-inject';
import { ACCORDION_ITEM_CONTEXT } from './accordion-item.vue';

const { value, panelId, isOpen, isDisabled, className } = useRequiredInject(
  ACCORDION_ITEM_CONTEXT,
  '[artui] <AccordionPanel> must be rendered inside <AccordionItem>.',
);
// NOTE: bound as an object because vue-tsc's strictTemplates rejects
// data-* attributes, and a consumer's vue-tsc checks this file.
const valueMark = computed(() => ({ 'data-value': value.value }));

// `hidden` carries the value the element gives a closed panel, because Vue
// compares it on hydration: a disabled item gets plain `hidden`, so
// find-in-page cannot open it. Only the open state re-renders it, not
// `disabled`: once the element runs it owns `hidden`, and a re-render would
// close an item the user opened.
const hidden = shallowRef(getHidden());
watch(isOpen, () => {
  hidden.value = getHidden();
});

function getHidden(): boolean | 'until-found' {
  if (isOpen.value) return false;
  return isDisabled.value ? true : 'until-found';
}
</script>

<template>
  <div :id="panelId" v-bind="valueMark" tabindex="-1" :hidden="hidden" :class="className"><slot /></div>
</template>

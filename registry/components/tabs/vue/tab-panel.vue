<script lang="ts">
/**
 * The panel a Tab of the same value shows. A hidden panel renders with
 * `hidden="until-found"`, so find-in-page reaches its text even before the
 * element runs, which then selects its tab. `class` goes on the panel; keep
 * padding, borders and margins on an element inside it, because a panel hidden
 * "until found" keeps its own box.
 */
export type TabPanelProps = {
  /** The value of the Tab that shows this panel. */
  value: string;
  // Attributes the element owns.
  role?: never;
  hidden?: never;
};
</script>

<script setup lang="ts">
import { computed, shallowRef, watch } from 'vue';

import { useRequiredInject } from '../../../lib/vue/use-required-inject';
import { TABS_CONTEXT, getTabId } from './tabs.vue';

const props = defineProps<TabPanelProps>();
const { idPrefix, selected, disabledValues } = useRequiredInject(
  TABS_CONTEXT,
  '[artui] <TabPanel> must be rendered inside <Tabs>.',
);
// NOTE: bound as an object because vue-tsc's strictTemplates rejects data-*
// attributes, and a consumer's vue-tsc checks this file.
const valueMark = computed(() => ({ 'data-value': props.value }));
const isSelected = computed(() => selected.value === props.value);

// `hidden` carries the value the element gives a hidden panel, because Vue
// compares it on hydration: a disabled tab's panel gets plain `hidden`, so
// find-in-page cannot reveal it. Only the selection re-renders it: once the
// element runs it owns `hidden`, and a re-render would undo a tab the user picked.
const hiddenValue = shallowRef(getHidden());
watch(isSelected, () => {
  hiddenValue.value = getHidden();
});

function getHidden(): boolean | 'until-found' {
  if (isSelected.value) return false;
  return disabledValues.has(props.value) ? true : 'until-found';
}
</script>

<template>
  <div
    role="tabpanel"
    :aria-labelledby="getTabId(idPrefix, props.value)"
    v-bind="valueMark"
    :hidden="hiddenValue"
  >
    <slot />
  </div>
</template>

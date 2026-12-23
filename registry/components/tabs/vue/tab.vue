<script lang="ts">
/**
 * One tab of a TabList: a `<button role="tab">` paired with the TabPanel of
 * the same value. The slot is its name and may hold more than text, such as a
 * count; an icon-only tab takes `aria-label` or `aria-labelledby` instead.
 * `class` goes on the button.
 */
import type { AccessibleText } from '../../../lib/a11y-types';

type TabOwnProps = {
  /** Pairs the tab with the TabPanel of the same value. */
  value: string;
  /** Keeps the tab focusable, with aria-disabled, but never selects it. */
  disabled?: boolean;
  // Attributes the tab and the element own.
  type?: never;
  role?: never;
  id?: never;
  tabindex?: never;
  'aria-selected'?: never;
  'aria-disabled'?: never;
};

type TabNameProps =
  | { 'aria-label'?: never; 'aria-labelledby'?: never }
  | { 'aria-label': AccessibleText; 'aria-labelledby'?: never }
  | { 'aria-label'?: never; 'aria-labelledby': string };

export type TabProps = TabOwnProps & TabNameProps;
</script>

<script setup lang="ts">
import { computed, onBeforeUnmount } from 'vue';

import { useRequiredInject } from '../../../lib/vue/use-required-inject';
import { TABS_CONTEXT, getTabId } from './tabs.vue';

// The name props stay out of the runtime props, so they reach the <button>
// as attributes. The owned ones are runtime props, so a value passed anyway
// is dropped instead of overriding the tab's.
const props = defineProps<TabOwnProps & /* @vue-ignore */ TabNameProps>();

const { idPrefix, selected, disabledValues } = useRequiredInject(
  TABS_CONTEXT,
  '[artui] <Tab> must be rendered inside <Tabs>.',
);
const isSelected = computed(() => selected.value === props.value);

// Read by the TabPanel of this value, which renders after the tab list.
if (props.disabled) disabledValues.add(props.value);
onBeforeUnmount(() => disabledValues.delete(props.value));
</script>

<template>
  <button
    :id="getTabId(idPrefix, props.value)"
    type="button"
    role="tab"
    :value="props.value"
    :aria-selected="isSelected"
    :aria-disabled="props.disabled ? 'true' : undefined"
    :tabindex="isSelected ? 0 : -1"
  >
    <slot />
  </button>
</template>

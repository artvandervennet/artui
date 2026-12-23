<script lang="ts">
/**
 * Vue layer for `<artui-tabs>`. It renders the tab list, the tabs and every
 * panel with their roles, ids, `aria-selected`, roving tabindex and the other
 * panels `hidden="until-found"`, so the server HTML already shows the selected
 * tab and nothing moves when the element upgrades. vue-tsc requires
 * `v-model` or `defaultValue`, and a name on the TabList. `class` and other
 * attributes go to `<artui-tabs>`.
 *
 *   <Tabs v-model="tab">
 *     <TabList aria-label="Account">
 *       <Tab value="profile">Profile</Tab>
 *       <Tab value="security">Security</Tab>
 *     </TabList>
 *     <TabPanel value="profile">…</TabPanel>
 *     <TabPanel value="security">…</TabPanel>
 *   </Tabs>
 */
import type { InjectionKey, Ref } from 'vue';

import type { TabsActivation, TabsOrientation } from '../tabs-element';

// One of the two is required: the server HTML must already show the
// selected tab, or the page shifts when the element picks one.
type TabsValueProps =
  | { modelValue: string; defaultValue?: never }
  | { modelValue?: never; defaultValue: string };

export type TabsProps = TabsValueProps & {
  /** Which arrow keys move between tabs. Default "horizontal". */
  orientation?: TabsOrientation;
  /** "automatic" selects the tab an arrow key focuses; "manual" waits for Enter or Space. Default "automatic". */
  activation?: TabsActivation;
  /** Use `v-model`: a `value` attribute on the host would select tabs behind the layer's back. */
  value?: never;
};

export interface TabsContext {
  idPrefix: string;
  selected: Readonly<Ref<string>>;
  orientation: Readonly<Ref<TabsOrientation>>;
  /** Values of the disabled tabs, filled as each Tab sets up, before the panels after the tab list. */
  disabledValues: Set<string>;
}

export const TABS_CONTEXT: InjectionKey<TabsContext> = Symbol('artui-tabs');

/** Values may hold characters an id list cannot, such as spaces. */
export function getTabId(idPrefix: string, value: string): string {
  return `${idPrefix}-tab-${encodeURIComponent(value)}`;
}
</script>

<script setup lang="ts">
import { computed, provide, toRef, useId } from 'vue';

import '../tabs-element';

import type { TabsChangeDetail } from '../tabs-element';

const props = defineProps<TabsProps>();
const emit = defineEmits<{ 'update:modelValue': [value: string] }>();

provide(TABS_CONTEXT, {
  idPrefix: useId(),
  selected: computed(() => props.modelValue ?? props.defaultValue ?? ''),
  orientation: toRef(() => props.orientation ?? 'horizontal'),
  disabledValues: new Set<string>(),
});

function handleChange(event: Event): void {
  // Nested tabs fire through this host too.
  if (event.target !== event.currentTarget) return;
  emit('update:modelValue', (event as CustomEvent<TabsChangeDetail>).detail.value);
}
</script>

<template>
  <component
    :is="'artui-tabs'"
    :value="props.modelValue"
    :orientation="props.orientation"
    :activation="props.activation"
    @artui-change="handleChange"
  >
    <slot />
  </component>
</template>

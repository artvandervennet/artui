<script lang="ts">
/**
 * Vue layer for `<artui-toolbar>`: a named row of controls that is one Tab
 * stop, with the arrow keys moving between them. It renders the host with
 * its role and orientation, so the server HTML is complete; a name is a
 * vue-tsc requirement. The slot is free: the element finds the controls in
 * the DOM, and writes their tabindex only once the toolbar has mounted, so
 * Vue finds its server HTML unchanged. `class` and other attributes go to
 * the host.
 *
 *   <Toolbar aria-label="Text formatting">
 *     <ToolbarGroup aria-label="Style">
 *       <Toggle label="Bold" />
 *       <Toggle label="Italic" />
 *     </ToolbarGroup>
 *     <ToolbarSeparator />
 *     <Button @click="copy">Copy</Button>
 *   </Toolbar>
 */
import type { InjectionKey, Ref } from 'vue';

import type { AccessibleText } from '../../../lib/a11y-types';
import type { ToolbarOrientation } from '../toolbar-element';

/** Exactly one name: aria-label, or aria-labelledby pointing at a visible heading. */
export type ToolbarNameProps<L extends string> =
  | { 'aria-label': AccessibleText<L>; 'aria-labelledby'?: never }
  | { 'aria-label'?: never; 'aria-labelledby': string };

export type ToolbarProps<L extends string> = ToolbarNameProps<L> & {
  /** Which arrow keys move between the controls. Default "horizontal". */
  orientation?: ToolbarOrientation;
  // The element owns these; aria-orientation follows orientation.
  role?: never;
  'aria-orientation'?: never;
};

/** The toolbar's orientation, which a ToolbarSeparator runs across. */
export const TOOLBAR_ORIENTATION: InjectionKey<Readonly<Ref<ToolbarOrientation>>> = Symbol('artui-toolbar');
</script>

<script setup lang="ts" generic="const L extends string">
import { computed, onMounted, provide, ref } from 'vue';

import { HYDRATING_ATTRIBUTE } from '../toolbar-element';

const props = defineProps<ToolbarProps<L>>();

const orientation = computed(() => props.orientation ?? 'horizontal');
provide(TOOLBAR_ORIENTATION, orientation);

// Until mounted the element leaves the slotted controls alone, so Vue finds
// the server HTML as it rendered it.
const isHydrating = ref(true);
onMounted(() => {
  isHydrating.value = false;
});

// NOTE: Vue stores a declared prop under its camelCase name, while the type
// keeps the attribute name.
const hostAttributes = computed(() => {
  const { ariaLabel, ariaLabelledby } = props as { ariaLabel?: string; ariaLabelledby?: string };
  return {
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledby,
    [HYDRATING_ATTRIBUTE]: isHydrating.value ? '' : undefined,
  };
});
</script>

<template>
  <component
    :is="'artui-toolbar'"
    role="toolbar"
    :orientation="props.orientation"
    :aria-orientation="orientation"
    v-bind="hostAttributes"
  >
    <slot />
  </component>
</template>

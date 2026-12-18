<script lang="ts">
/**
 * The button that folds a Nav's links away on narrow screens, right before
 * NavLinks. It runs the `--toggle` command on the links; the element shows
 * it only while CSS displays it and keeps `aria-expanded` in step.
 *
 * The slot is its name, "Menu" when left empty; for a button without text,
 * pass `aria-label` or `aria-labelledby` instead, never both. `class` goes on
 * the button.
 */
import type { AccessibleText } from '../../../lib/a11y-types';

type NavToggleOwnProps = {
  // Attributes the toggle and the element own.
  type?: never;
  command?: never;
  commandfor?: never;
  'aria-controls'?: never;
  'aria-expanded'?: never;
};

type ToggleNameProps =
  | { 'aria-label'?: never; 'aria-labelledby'?: never }
  | { 'aria-label': AccessibleText; 'aria-labelledby'?: never }
  | { 'aria-label'?: never; 'aria-labelledby': string };

export type NavToggleProps = NavToggleOwnProps & ToggleNameProps;
</script>

<script setup lang="ts">
import { computed, useAttrs } from 'vue';

import { useRequiredInject } from '../../../lib/vue/use-required-inject';
import { NAV_CONTEXT } from './nav.vue';

// The name props stay out of the runtime props, so they reach the <button>
// as attributes. The owned ones are runtime props, so a value passed anyway
// is dropped instead of overriding the toggle's.
defineProps<NavToggleOwnProps & /* @vue-ignore */ ToggleNameProps>();

const attrs = useAttrs();
const { linksId } = useRequiredInject(NAV_CONTEXT, '[artui] <NavToggle> must be rendered inside <Nav>.');
// An aria name replaces the text for screen readers, so the default "Menu"
// is left out rather than read by nobody.
const hasAriaName = computed(() => attrs['aria-label'] !== undefined || attrs['aria-labelledby'] !== undefined);
// NOTE: bound as an object because vue-tsc's strictTemplates rejects
// attributes Vue's DOM types lack, and a consumer's vue-tsc checks this file.
const toggleCommand = { commandfor: linksId, command: '--toggle' };
</script>

<template>
  <button type="button" v-bind="toggleCommand" :aria-controls="linksId" aria-expanded="false">
    <slot v-if="!hasAriaName">Menu</slot>
  </button>
</template>

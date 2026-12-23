<script lang="ts">
/**
 * Vue layer for `<artui-nav>`. With NavToggle, NavLinks and NavItem it
 * renders the `<nav>`, the toggle and the list, so the server HTML holds
 * working links before hydration. vue-tsc turns the element's rules into
 * errors: the nav needs `aria-label` or `aria-labelledby`, never both, and
 * the name may not be empty or "Navigation". `class` and other attributes go
 * to `<artui-nav>`.
 *
 *   <Nav aria-label="Main" spy @current-change="onSection">
 *     <NavToggle />
 *     <NavLinks>
 *       <NavItem><a href="#about">About</a></NavItem>
 *       <NavItem fold><button type="button" @click="logOut">Log out</button></NavItem>
 *     </NavLinks>
 *   </Nav>
 */
import type { InjectionKey } from 'vue';

import type { AccessibleText } from '../../../lib/a11y-types';
import type { NAV_ROLE_NAMES } from '../nav-element';

/** A name that says something: not empty, not a placeholder, not the landmark's role. */
export type NavLabel<L extends string> = L extends (typeof NAV_ROLE_NAMES)[number] ? never : AccessibleText<L>;

type NavNameProps<L extends string> =
  | { 'aria-label': NavLabel<L>; 'aria-labelledby'?: never }
  | { 'aria-label'?: never; 'aria-labelledby': string };

export type NavProps<L extends string = string> = NavNameProps<L> & {
  /** Marks the link to the section in view with aria-current="location". */
  spy?: boolean;
};

/** What Nav gives its parts: the id that ties the toggle to the links. */
export interface NavContext {
  linksId: string;
}

export const NAV_CONTEXT: InjectionKey<NavContext> = Symbol('artui-nav');
</script>

<script setup lang="ts" generic="const L extends string">
import { computed, provide, useId } from 'vue';

import '../nav-element';

import type { NavCurrentChangeDetail, NavOpenChangeDetail } from '../nav-element';

const props = defineProps<NavProps<L>>();
const emit = defineEmits<{
  /** The folded menu opened or closed. */
  'open-change': [open: boolean];
  /** spy found a new current link. */
  'current-change': [link: HTMLAnchorElement | null];
}>();

// NOTE: Vue stores a declared prop under its camelCase name, while the type
// keeps the attribute name, so `props['aria-label']` is always undefined.
const names = computed(() => props as { ariaLabel?: string; ariaLabelledby?: string });

provide(NAV_CONTEXT, { linksId: `${useId()}-links` });

// A nested element's events bubble through this host too.
function handleOpenChange(event: Event): void {
  if (event.target !== event.currentTarget) return;
  emit('open-change', (event as CustomEvent<NavOpenChangeDetail>).detail.open);
}

function handleCurrentChange(event: Event): void {
  if (event.target !== event.currentTarget) return;
  emit('current-change', (event as CustomEvent<NavCurrentChangeDetail>).detail.link);
}
</script>

<template>
  <component
    :is="'artui-nav'"
    :spy="props.spy ? '' : undefined"
    @artui-open-change="handleOpenChange"
    @artui-current-change="handleCurrentChange"
  >
    <nav :aria-label="names.ariaLabel" :aria-labelledby="names.ariaLabelledby"><slot /></nav>
  </component>
</template>

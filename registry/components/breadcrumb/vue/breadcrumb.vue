<script lang="ts">
/**
 * Vue layer for `<artui-breadcrumb>`. With BreadcrumbItem it renders the
 * `<nav>`, the `<ol>` and the links, so the server HTML holds the whole
 * trail. vue-tsc turns the element's rules into errors: the nav needs
 * `aria-label` or `aria-labelledby`, never both, and the name may not be
 * empty or "Navigation". `class` and other attributes go to
 * `<artui-breadcrumb>`.
 *
 *   <Breadcrumb aria-label="Breadcrumb">
 *     <BreadcrumbItem href="/" label="Home" />
 *     <BreadcrumbItem href="/guides/paint" label="Paint" current />
 *   </Breadcrumb>
 */
import type { InjectionKey } from 'vue';

import type { AccessibleText } from '../../../lib/a11y-types';
import type { BREADCRUMB_ROLE_NAMES } from '../breadcrumb-element';

/** A name that says something: not empty, not a placeholder, not the landmark's role. */
export type BreadcrumbLabel<L extends string> = L extends (typeof BREADCRUMB_ROLE_NAMES)[number]
  ? never
  : AccessibleText<L>;

type BreadcrumbNameProps<L extends string> =
  | { 'aria-label': BreadcrumbLabel<L>; 'aria-labelledby'?: never }
  | { 'aria-label'?: never; 'aria-labelledby': string };

export type BreadcrumbProps<L extends string = string> = BreadcrumbNameProps<L> & {
  /** On a narrow screen, shows only the link to the parent page. */
  collapse?: boolean;
};

/** Provided by Breadcrumb, so a BreadcrumbItem outside one fails loudly. */
export const BREADCRUMB_CONTEXT: InjectionKey<true> = Symbol('artui-breadcrumb');
</script>

<script setup lang="ts" generic="const L extends string">
import { computed, provide } from 'vue';

import '../breadcrumb-element';

const props = defineProps<BreadcrumbProps<L>>();

// NOTE: Vue stores a declared prop under its camelCase name, while the type
// keeps the attribute name, so `props['aria-label']` is always undefined.
const names = computed(() => props as { ariaLabel?: string; ariaLabelledby?: string });

provide(BREADCRUMB_CONTEXT, true);
</script>

<template>
  <component :is="'artui-breadcrumb'" :collapse="props.collapse ? '' : undefined">
    <nav :aria-label="names.ariaLabel" :aria-labelledby="names.ariaLabelledby">
      <ol><slot /></ol>
    </nav>
  </component>
</template>

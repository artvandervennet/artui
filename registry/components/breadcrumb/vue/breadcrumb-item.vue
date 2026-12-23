<script lang="ts">
/**
 * One step of a Breadcrumb: a link to `href` with `label` as its text.
 * `current` marks the page the reader is on, the last item; when no item has
 * it, the element marks the last one. `class` goes on the `<li>`.
 */
import type { AccessibleText } from '../../../lib/a11y-types';

export type BreadcrumbItemProps<T extends string = string> = {
  /** The address of the step's page. */
  href: string;
  /** The page's name: the link text. */
  label: AccessibleText<T>;
  /** The page the reader is on: the last item. */
  current?: boolean;
  /** Set current instead. */
  'aria-current'?: never;
};
</script>

<script setup lang="ts" generic="const T extends string">
import { useRequiredInject } from '../../../lib/vue/use-required-inject';
import { BREADCRUMB_CONTEXT } from './breadcrumb.vue';

const props = defineProps<BreadcrumbItemProps<T>>();
useRequiredInject(BREADCRUMB_CONTEXT, '[artui] <BreadcrumbItem> must be rendered inside <Breadcrumb>.');
</script>

<template>
  <li><a :href="props.href" :aria-current="props.current ? 'page' : undefined">{{ props.label }}</a></li>
</template>

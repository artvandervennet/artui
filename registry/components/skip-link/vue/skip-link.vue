<script lang="ts">
/**
 * Vue layer for `<artui-skip-link>`. It renders the element and its link, so
 * the server HTML holds a working in-page link, and turns the element's rules
 * into vue-tsc errors: `href` is a fragment of this page and `label` says
 * where it leads. Render it first in the page, before the header. `class`
 * goes on the `<a>`.
 *
 *   <SkipLink href="#main" label="Skip to main content" />
 */
import type { AccessibleText } from '../../../lib/a11y-types';
import type { SKIP_LINK_VAGUE_TEXTS } from '../skip-link-element';

/** A fragment of this page: `#` and an id. */
export type SkipLinkHref<H extends string> = H extends '#' ? never : H & `#${string}`;

/** A text that says where the link leads: not empty, not "Skip". */
export type SkipLinkText<T extends string> = T extends (typeof SKIP_LINK_VAGUE_TEXTS)[number] ? never : AccessibleText<T>;

export type SkipLinkProps<H extends string = `#${string}`, T extends string = string> = {
  /** `#` and the id of the element where the main content starts. */
  href: SkipLinkHref<H>;
  /** Where the link leads, such as "Skip to main content". */
  label: SkipLinkText<T>;
};
</script>

<script setup lang="ts" generic="const H extends string, const T extends string">
import '../skip-link-element';

defineOptions({ inheritAttrs: false });

const props = defineProps<SkipLinkProps<H, T>>();
</script>

<template>
  <component :is="'artui-skip-link'">
    <a v-bind="$attrs" :href="props.href">{{ props.label }}</a>
  </component>
</template>

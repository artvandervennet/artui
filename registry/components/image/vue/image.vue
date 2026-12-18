<script lang="ts">
/**
 * Vue layer for `<artui-image>`. It renders the `<img>` inside the element,
 * so the image is in the server HTML, and turns the element's rules into
 * vue-tsc errors: alt is required, placeholders are rejected, and `alt` and
 * `decorative` exclude each other. Other attributes go to the `<img>`.
 */
import type { ImgHTMLAttributes } from 'vue';

import type { SafeAlt } from '../image-element';

type ImageRules<T extends string> =
  | { decorative: true; alt?: never; loading?: 'lazy' | 'eager'; role?: never }
  | { decorative?: false; alt: SafeAlt<T>; loading?: 'lazy' | 'eager'; role?: never };

type ImgAttributes = Omit<ImgHTMLAttributes, 'alt' | 'loading' | 'role'>;

export type ImageProps<T extends string> = ImageRules<T> & ImgAttributes;
</script>

<script setup lang="ts" generic="const T extends string">
import '../image-element';

// NOTE: the host is `<component :is="'artui-image'">`: a string `:is` renders
// the tag without component resolution, so the consumer needs no
// isCustomElement option, and strictTemplates accepts it where a static
// `is` fails. No comments in the template: Vue keeps them in development
// builds only, so the server HTML would differ between builds.

defineOptions({ inheritAttrs: false });

// The <img> attributes are typed for vue-tsc but stay out of the runtime
// props, so they reach the <img> through $attrs. The img is rendered
// complete, so the element has nothing left to change after hydration.
const props = defineProps<ImageRules<T> & /* @vue-ignore */ ImgAttributes>();
</script>

<template>
  <component :is="'artui-image'" :decorative="props.decorative ? '' : undefined">
    <img v-if="props.decorative" v-bind="$attrs" alt="" role="presentation" :loading="props.loading ?? 'lazy'" />
    <img v-else v-bind="$attrs" :alt="props.alt" :loading="props.loading ?? 'lazy'" />
  </component>
</template>

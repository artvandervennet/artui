<script lang="ts">
/**
 * The `<a data-card-link>` the whole Card follows. The slot is the link's
 * name; for a link without text, pass `aria-label` or `aria-labelledby`
 * instead, never both. vue-tsc rejects a missing `href`, a vague or
 * placeholder `aria-label` ("Read more", "image") and `tabindex` or `role`;
 * the element checks the slot text at runtime. Other attributes go to the `<a>`.
 */
import type { AnchorHTMLAttributes } from 'vue';

import type { CardLinkText } from '../card-element';

type CardLinkOwnProps = {
  href: string;
  /** The link must stay in the Tab order: it is how keyboard users reach the card. */
  tabindex?: never;
  role?: never;
};

type CardLinkNameProps<T extends string> =
  | { 'aria-label'?: never; 'aria-labelledby'?: never }
  | { 'aria-label': CardLinkText<T>; 'aria-labelledby'?: never }
  | { 'aria-label'?: never; 'aria-labelledby': string };

type LinkAttributes = Omit<AnchorHTMLAttributes, keyof CardLinkOwnProps | 'aria-label' | 'aria-labelledby'>;

export type CardLinkProps<T extends string> = CardLinkOwnProps & CardLinkNameProps<T> & LinkAttributes;
</script>

<script setup lang="ts" generic="const T extends string">
import { useRequiredInject } from '../../../lib/vue/use-required-inject';
import { CARD_CONTEXT } from './card.vue';

// The name props and link attributes stay out of the runtime props, so they
// reach the <a> as attributes. The owned ones are runtime props, so a role
// or tabindex passed anyway is dropped.
const props = defineProps<CardLinkOwnProps & /* @vue-ignore */ (CardLinkNameProps<T> & LinkAttributes)>();

useRequiredInject(CARD_CONTEXT, '[artui] <CardLink> must be rendered inside <Card>.');
// NOTE: bound as an object because vue-tsc's strictTemplates rejects
// attributes Vue's DOM types lack, and a consumer's vue-tsc checks this file.
const CARD_LINK_MARK = { 'data-card-link': '' };
</script>

<template>
  <a :href="props.href" v-bind="CARD_LINK_MARK"><slot /></a>
</template>

<script lang="ts">
/**
 * Vue layer for `<artui-pagination>`. It works out which pages to show and
 * renders the `<nav>`, the list and its links or buttons, so the server HTML
 * holds working links before hydration. vue-tsc turns the element's rules
 * into errors: the nav needs `aria-label` or `aria-labelledby`, never both,
 * not empty and not "Navigation", and exactly one of `get-href` (links) or
 * a `@page-change` listener (buttons). Each "…" is a button that opens a
 * field for the page to go to. `class` and other attributes go to
 * `<artui-pagination>`.
 *
 *   <Pagination aria-label="Pagination" :page="4" :page-count="12" :get-href="(page) => `?page=${page}`" />
 *   <Pagination aria-label="Pagination" :page="page" :page-count="12" results="results" @page-change="page = $event" />
 */
import type { AccessibleText } from '../../../lib/a11y-types';
import type { PAGINATION_ROLE_NAMES } from '../pagination-element';

/** A name that says something: not empty, not a placeholder, not the landmark's role. */
export type PaginationLabel<L extends string> = L extends (typeof PAGINATION_ROLE_NAMES)[number]
  ? never
  : AccessibleText<L>;

/** A pattern with `{page}` in it, such as "Page {page}". A string from a translation function passes; a literal without `{page}` does not. */
export type PagePattern<P extends string> = string extends P ? string : P extends `${string}{page}${string}` ? P : never;

type PaginationNameProps<L extends string> =
  | { 'aria-label': PaginationLabel<L>; 'aria-labelledby'?: never }
  | { 'aria-label'?: never; 'aria-labelledby': string };

type PaginationModeProps =
  | {
      /** The URL of a page. Renders links, which work without script. A page typed after pressing "…" goes to its URL. */
      getHref: (page: number) => string;
      onPageChange?: never;
      results?: never;
    }
  | {
      getHref?: never;
      /** A prop, not an emit, so vue-tsc requires the `@page-change` listener for buttons. */
      onPageChange: (page: number) => void;
      /** Id of the element focused once the results change, such as their heading. */
      results?: string;
    };

type PaginationBaseProps<P extends string, V extends string, N extends string, J extends string> = {
  /** The page shown, from 1. */
  page: number;
  /** How many pages there are. */
  pageCount: number;
  /** Pages shown on each side of the current one. Default 1. */
  siblingCount?: number;
  /** Pages shown at the start and at the end. Default 1. */
  boundaryCount?: number;
  /** Name of the Previous icon. Default "Previous page". */
  previousLabel?: AccessibleText<V>;
  /** Name of the Next icon. Default "Next page". */
  nextLabel?: AccessibleText<N>;
  /** Name of each page, with `{page}` for its number. Default "Page {page}". */
  pageLabel?: PagePattern<P>;
  /** Name of each "…" button and of the field it opens. Default "Go to page". */
  jumpLabel?: AccessibleText<J>;
};

export type PaginationProps<
  L extends string = string,
  P extends string = string,
  V extends string = string,
  N extends string = string,
  J extends string = string,
> = PaginationNameProps<L> & PaginationModeProps & PaginationBaseProps<P, V, N, J>;
</script>

<script setup lang="ts" generic="const L extends string, const P extends string = string, const V extends string = string, const N extends string = string, const J extends string = string">
import { computed, useTemplateRef, watchPostEffect } from 'vue';

import { reportProblem } from '../../../lib/dev-report';
import {
  DEFAULT_JUMP_LABEL,
  DEFAULT_PAGE_LABEL,
  fillPagePattern,
  getItemDrops,
  getPageItems,
  toDropAttributes,
} from '../pagination-pages';

import '../pagination-element';

import type { PaginationPageChangeDetail } from '../pagination-element';
import type { ItemDrop } from '../pagination-pages';

interface Step {
  page: number;
  name: string;
  isOutside: boolean;
}

interface PageEntry {
  key: string;
  page: number | null;
  /** data-page, data-drop and data-gap, bound as an object: vue-tsc's strictTemplates rejects data-* attributes. */
  marks: Record<string, string>;
  control: Record<string, string | undefined>;
  /** A gap, or a page that shows "…" for the hidden pages beside it in a compact row. */
  hasJump: boolean;
}

const props = defineProps<PaginationProps<L, P, V, N, J>>();

// NOTE: Vue stores a declared prop under its camelCase name, while the type
// keeps the attribute name, so `props['aria-label']` is always undefined.
const names = computed(() => props as { ariaLabel?: string; ariaLabelledby?: string });

// Previous and Next sit outside the list, so the CSS keeps them at the two
// ends of the one row, and they always take their place. At the
// ends, links give way to an empty span: a link cannot be disabled. Buttons
// stay, marked aria-disabled, so a press on Next that reaches the last page
// does not take the focused button away. Both are icons drawn in CSS, named
// by aria-label.
const previous = computed(() => getStep(props.page - 1, props.previousLabel ?? 'Previous page'));
const next = computed(() => getStep(props.page + 1, props.nextLabel ?? 'Next page'));
// Bound as an object: vue-tsc's strictTemplates rejects data-* attributes.
const digits = computed((): Record<string, string> => ({ 'data-digits': String(String(props.pageCount).length) }));
// Rendered here, not added by the element, so the server HTML and the
// element agree. The element opens the field.
const jump = computed((): Record<string, string> => ({ 'data-jump': '', 'aria-label': props.jumpLabel ?? DEFAULT_JUMP_LABEL }));

const entries = computed((): PageEntry[] => {
  const items = getPageItems({
    page: props.page,
    pageCount: props.pageCount,
    siblingCount: props.siblingCount ?? 1,
    boundaryCount: props.boundaryCount ?? 1,
  });
  const currentIndex = items.indexOf(props.page);
  const drops = getItemDrops(items, props.page, props.pageCount);
  return items.map((item, index) => {
    const drop = drops[index] as ItemDrop;
    const dropMarks = toDropAttributes(drop);
    if (item === 'gap') {
      return { key: index < currentIndex ? 'gap-before' : 'gap-after', page: null, marks: dropMarks, control: {}, hasJump: true };
    }
    const isCurrent = item === props.page;
    const marks: Record<string, string> = { 'data-page': String(item), ...dropMarks };
    return {
      key: String(item),
      page: item,
      marks,
      control: {
        'aria-label': fillPagePattern(props.pageLabel ?? DEFAULT_PAGE_LABEL, item, props.pageCount),
        'aria-current': isCurrent ? 'page' : undefined,
      },
      hasJump: drop.isGapMark,
    };
  });
});

function getStep(page: number, name: string): Step {
  const isOutside = page < 1 || page > props.pageCount;
  return { page, name, isOutside };
}

// vue-tsc checks a listener apart from the props, so `get-href` with a
// `@page-change` listener compiles. The nav, not the host: the element
// clears the host's report every time it checks its own markup.
const nav = useTemplateRef<HTMLElement>('nav');
watchPostEffect(() => {
  const element = nav.value;
  if (!element) return;
  const isBoth = props.getHref !== undefined && props.onPageChange !== undefined;
  reportProblem(
    element,
    isBoth
      ? {
          message:
            'Pagination has both get-href and a @page-change listener. Pass get-href for links, or listen to @page-change for buttons; not both.',
        }
      : null,
  );
});

// A nested element's events bubble through this host too. With links the
// event comes from a typed page only, and the element has no URL for it.
function handlePageChange(event: Event): void {
  if (event.target !== event.currentTarget) return;
  const { page } = (event as CustomEvent<PaginationPageChangeDetail>).detail;
  if (props.getHref) window.location.assign(props.getHref(page));
  else props.onPageChange?.(page);
}
</script>

<template>
  <component
    :is="'artui-pagination'"
    :page-count="props.pageCount"
    v-bind="digits"
    :page-label="props.pageLabel"
    :jump-label="props.jumpLabel"
    :results="props.results"
    @artui-page-change="handlePageChange"
  >
    <nav ref="nav" :aria-label="names.ariaLabel" :aria-labelledby="names.ariaLabelledby">
      <span v-if="props.getHref && previous.isOutside" aria-hidden="true"></span>
      <a v-else-if="props.getHref" :href="props.getHref(previous.page)" rel="prev" :aria-label="previous.name"></a>
      <button v-else type="button" :aria-label="previous.name" :aria-disabled="previous.isOutside || undefined"></button>
      <ul>
        <li v-for="entry in entries" :key="entry.key" v-bind="entry.marks">
          <a v-if="entry.page !== null && props.getHref" :href="props.getHref(entry.page)" v-bind="entry.control">{{ entry.page }}</a>
          <button v-else-if="entry.page !== null" type="button" v-bind="entry.control">{{ entry.page }}</button>
          <button v-if="entry.hasJump" type="button" v-bind="jump">…</button>
        </li>
      </ul>
      <span v-if="props.getHref && next.isOutside" aria-hidden="true"></span>
      <a v-else-if="props.getHref" :href="props.getHref(next.page)" rel="next" :aria-label="next.name"></a>
      <button v-else type="button" :aria-label="next.name" :aria-disabled="next.isOutside || undefined"></button>
    </nav>
  </component>
</template>

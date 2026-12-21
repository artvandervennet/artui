<script lang="ts">
/**
 * Vue layer for `<artui-table>`. It renders a native `<table>` with its
 * caption, so the server HTML is the finished table, and vue-tsc requires a
 * name: `caption` (which `hide-caption` hides from sight) or
 * `aria-labelledby`, never both. Put TableHead and TableBody in the default
 * slot. Sorting is the app's: sort the rows and pass `sort-direction` to the
 * column they are sorted by; the element announces the new order. `class`
 * and other attributes go to the `<table>`.
 *
 *   <Table caption="Planets">
 *     <TableHead>…</TableHead>
 *     <TableBody>…</TableBody>
 *   </Table>
 */
import type { ComputedRef, InjectionKey, TableHTMLAttributes } from 'vue';

import type { AccessibleText } from '../../../lib/a11y-types';

/** A message with `{column}` in it. A string from a translation function passes; a literal without `{column}` does not. */
export type SortPattern<P extends string> = string extends P
  ? string
  : P extends `${string}{column}${string}`
    ? P
    : never;

type TableNameProps<C extends string> =
  | {
      /** The table's name, rendered as its `<caption>`. */
      caption: AccessibleText<C>;
      /** Hides the caption from sight; screen readers still read it. */
      hideCaption?: boolean;
      'aria-labelledby'?: never;
    }
  | {
      caption?: never;
      hideCaption?: never;
      /** Id of the visible heading that names the table. */
      'aria-labelledby': string;
    };

type TableBaseProps<A extends string, D extends string> = {
  /** Keeps the header in view while the rows scroll; the table then scrolls within a set height. */
  stickyHeader?: boolean;
  /** Announced after a sort, with `{column}`. Default "Sorted by {column}, ascending". */
  ascendingMessage?: SortPattern<A>;
  /** Announced after a sort, with `{column}`. Default "Sorted by {column}, descending". */
  descendingMessage?: SortPattern<D>;
  /** What screen readers add to each sort button. Default "Sortable". */
  sortableDescription?: AccessibleText;
  /** Nobody sees aria-label: pass caption (hide-caption hides it) or aria-labelledby. */
  'aria-label'?: never;
  /** A data table keeps its table role. */
  role?: never;
};

export type TableProps<C extends string = string, A extends string = string, D extends string = string> =
  TableNameProps<C> & TableBaseProps<A, D>;

/** The attributes that reach the `<table>`, such as `aria-describedby`. */
type TableAttributes = Omit<TableHTMLAttributes, keyof TableBaseProps<string, string> | 'aria-labelledby' | 'summary'>;

export interface TableContext {
  sortableDescription: ComputedRef<string>;
}

export const TABLE_CONTEXT: InjectionKey<TableContext> = Symbol('artui-table');
</script>

<script setup lang="ts" generic="const C extends string, const A extends string = string, const D extends string = string">
import { computed, provide, useId } from 'vue';

import { DEFAULT_SORTABLE_DESCRIPTION } from '../table-element';

import '../table-element';

defineOptions({ inheritAttrs: false });

// The table attributes stay out of the runtime props, so they reach the
// <table> through $attrs; vue-tsc still checks them.
const props = defineProps<TableProps<C, A, D> & /* @vue-ignore */ TableAttributes>();

// NOTE: Vue stores a declared prop under its camelCase name, while the type
// keeps the attribute name, so `props['aria-labelledby']` is always undefined.
const labelledBy = computed(() => (props as { ariaLabelledby?: string }).ariaLabelledby);
// Rendered, not left to the element, which names the scroll region after the
// caption by its id: the server HTML must already carry it.
const captionId = `${useId()}-caption`;
// NOTE: bound as an object because vue-tsc's strictTemplates rejects data-*
// attributes, and a consumer's vue-tsc checks this file.
const captionMarks = computed((): Record<string, string> => (props.hideCaption ? { 'data-visually-hidden': '' } : {}));

provide(TABLE_CONTEXT, {
  sortableDescription: computed(() => props.sortableDescription ?? DEFAULT_SORTABLE_DESCRIPTION),
});
</script>

<template>
  <component
    :is="'artui-table'"
    :sticky-header="props.stickyHeader ? '' : undefined"
    :ascending-message="props.ascendingMessage"
    :descending-message="props.descendingMessage"
    :sortable-description="props.sortableDescription"
  >
    <table v-bind="$attrs" :aria-labelledby="labelledBy">
      <caption v-if="props.caption" :id="captionId" v-bind="captionMarks">{{ props.caption }}</caption>
      <slot />
    </table>
  </component>
</template>

<script lang="ts">
/**
 * Vue layer for `<artui-table>`. It renders a native `<table>` with its
 * caption, so the server HTML is the finished table, and vue-tsc requires a
 * name: `caption` (which `hide-caption` hides from sight) or
 * `aria-labelledby`, never both. Put TableHead and TableBody in the default
 * slot.
 *
 * `sortable` makes every column sortable and the element sorts the rows it
 * holds. Pass `:sort` with `@sort-change` to sort them in your app, for paged
 * or server data; `:selected-rows` needs `@selection-change` the same way.
 * `class` and other attributes go to the `<table>`.
 *
 *   <Table caption="Planets" sortable>
 *     <TableHead>…</TableHead>
 *     <TableBody>…</TableBody>
 *   </Table>
 */
import type { ComputedRef, InjectionKey, TableHTMLAttributes } from 'vue';

import type { AccessibleText } from '../../../lib/a11y-types';
import type { SortDirection } from '../table-element';

/** A message with `{column}` in it. A string from a translation function passes; a literal without `{column}` does not. */
export type SortPattern<P extends string> = string extends P
  ? string
  : P extends `${string}{column}${string}`
    ? P
    : never;

/** The column the rows are sorted by, as its `column` key, and the order. */
export interface TableSort {
  column: string;
  direction: SortDirection;
}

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

// Props, not emits, so vue-tsc requires the listener next to the value the
// app holds.
type TableSortProps =
  | {
      /** The order your app shows the rows in; null before it sorts. Sort the rows yourself, for paged or server data. */
      sort: TableSort | null;
      /** Runs with the order the user asks for: sort the rows and pass it back as `sort`. */
      onSortChange: (sort: TableSort) => void;
    }
  | {
      sort?: never;
      /** Runs after the table sorted its rows. */
      onSortChange?: (sort: TableSort) => void;
    };

type TableSelectionProps =
  | {
      /** The row-keys of the selected rows. */
      selectedRows: readonly string[];
      /** Runs with the row-keys the user selected: pass them back as `selected-rows`. */
      onSelectionChange: (selected: string[]) => void;
    }
  | {
      selectedRows?: never;
      /** Runs with the row-keys of the selected rows after each change. */
      onSelectionChange?: (selected: string[]) => void;
    };

type TableBaseProps<A extends string, D extends string> = {
  /** Makes every column sortable; a TableColumnHeader with `:sortable="false"` stays plain. */
  sortable?: boolean;
  /** Keeps the header in view while the rows scroll; the table then scrolls within a set height. */
  stickyHeader?: boolean;
  /** Keeps the first column in view while the table scrolls sideways. */
  stickyFirstColumn?: boolean;
  /** Marks the table busy while new rows load; the rows dim and keep their place. */
  busy?: boolean;
  /** Announced after a sort, with `{column}`. Default "Sorted by {column}, ascending". */
  ascendingMessage?: SortPattern<A>;
  /** Announced after a sort, with `{column}`. Default "Sorted by {column}, descending". */
  descendingMessage?: SortPattern<D>;
  /** What screen readers add to each sort button. Default "Sortable". */
  sortableDescription?: AccessibleText;
  /** Name of the select-all checkbox. Default "Select all rows". */
  selectAllLabel?: AccessibleText;
  /** Said before the row header to name a row checkbox, as in "Select Mars". Default "Select". */
  selectRowLabel?: AccessibleText;
  /** Nobody sees aria-label: pass caption (hide-caption hides it) or aria-labelledby. */
  'aria-label'?: never;
  /** Comes from busy. */
  'aria-busy'?: never;
  /** A data table keeps its table role. */
  role?: never;
};

export type TableProps<C extends string = string, A extends string = string, D extends string = string> =
  TableNameProps<C> & TableSortProps & TableSelectionProps & TableBaseProps<A, D>;

/** The attributes that reach the `<table>`, such as `aria-describedby`. */
type TableAttributes = Omit<TableHTMLAttributes, keyof TableBaseProps<string, string> | 'aria-labelledby' | 'summary'>;

export interface TableContext {
  sortableDescription: ComputedRef<string>;
  isSortable: ComputedRef<boolean>;
  /** undefined while the element sorts; the app's sort, or null, once the app does. */
  sort: ComputedRef<TableSort | null | undefined>;
  selectedRows: ComputedRef<readonly string[] | undefined>;
  selectAllLabel: ComputedRef<string>;
  selectRowLabel: ComputedRef<string>;
}

export const TABLE_CONTEXT: InjectionKey<TableContext> = Symbol('artui-table');

/** The id of the row's header, which names the row's checkbox. */
export const ROW_CONTEXT: InjectionKey<string> = Symbol('artui-table-row');
</script>

<script setup lang="ts" generic="const C extends string, const A extends string = string, const D extends string = string">
import { computed, provide, useId, useTemplateRef, watchPostEffect } from 'vue';

import {
  ArtuiTableElement,
  DEFAULT_SELECT_ALL_LABEL,
  DEFAULT_SELECT_ROW_LABEL,
  DEFAULT_SORTABLE_DESCRIPTION,
} from '../table-element';

import type { TableSelectionChangeDetail, TableSortChangeDetail } from '../table-element';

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
const host = useTemplateRef<HTMLElement>('host');

provide(TABLE_CONTEXT, {
  sortableDescription: computed(() => props.sortableDescription ?? DEFAULT_SORTABLE_DESCRIPTION),
  isSortable: computed(() => props.sortable),
  sort: computed(() => props.sort),
  selectedRows: computed(() => props.selectedRows),
  selectAllLabel: computed(() => props.selectAllLabel ?? DEFAULT_SELECT_ALL_LABEL),
  selectRowLabel: computed(() => props.selectRowLabel ?? DEFAULT_SELECT_ROW_LABEL),
});

// The checkboxes are the element's to check, so a selection the app changes
// goes through it, which also updates select-all.
watchPostEffect(() => {
  const selected = props.selectedRows ? [...props.selectedRows] : undefined;
  if (selected && host.value instanceof ArtuiTableElement) host.value.selectedRows = selected;
});

function handleSortChange(event: Event): void {
  props.onSortChange?.((event as CustomEvent<TableSortChangeDetail>).detail);
}

function handleSelectionChange(event: Event): void {
  props.onSelectionChange?.((event as CustomEvent<TableSelectionChangeDetail>).detail.selected);
}
</script>

<template>
  <component
    :is="'artui-table'"
    ref="host"
    :manual-sorting="props.sort === undefined ? undefined : ''"
    :sticky-header="props.stickyHeader ? '' : undefined"
    :sticky-first-column="props.stickyFirstColumn ? '' : undefined"
    :ascending-message="props.ascendingMessage"
    :descending-message="props.descendingMessage"
    :sortable-description="props.sortableDescription"
    @artui-sort-change="handleSortChange"
    @artui-selection-change="handleSelectionChange"
  >
    <table v-bind="$attrs" :aria-labelledby="labelledBy" :aria-busy="props.busy ? 'true' : undefined">
      <caption v-if="props.caption" :id="captionId" v-bind="captionMarks">{{ props.caption }}</caption>
      <slot />
    </table>
  </component>
</template>

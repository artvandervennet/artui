<script lang="ts">
/**
 * Vue layer for `<artui-tree>`: a nested list that the element turns into a
 * tree view, one Tab stop with arrow-key navigation, for application UI such
 * as a file tree. Put TreeItem children in its default slot.
 *
 *   <Tree v-model="file" v-model:expanded="open" aria-label="Files" selection-mode="single">
 *     <TreeItem value="src" label="src">
 *       <TreeItem value="index">index.ts</TreeItem>
 *     </TreeItem>
 *     <TreeItem value="readme">README.md</TreeItem>
 *   </Tree>
 *
 * The layer renders the roles, rows, toggles, `aria-expanded`,
 * `aria-selected` and the closed groups' `hidden`, so the server HTML
 * already shows the first state. vue-tsc requires exactly one name, and ties
 * `v-model` to `selection-mode`: none without a mode, a string with
 * "single", a list with "multiple". `class` and other attributes go to
 * `<artui-tree>`.
 */
import type { InjectionKey, Ref } from 'vue';

import type { AccessibleText } from '../../../lib/a11y-types';
import type { TreeSelectionMode } from '../tree-element';

type TreeNameProps<L extends string> =
  | { 'aria-label': AccessibleText<L>; 'aria-labelledby'?: never }
  | { 'aria-label'?: never; 'aria-labelledby': string };

/** What Vue checks at runtime; the rules below narrow it for vue-tsc. */
type TreeRuntimeProps = {
  /** "none" (the default): items are actions or links. "single" or "multiple" lets the user select. */
  selectionMode?: TreeSelectionMode;
  'aria-label'?: string;
  'aria-labelledby'?: string;
  /** The selected value, or with "multiple" the selected values. Bind it with `v-model`. */
  modelValue?: string | readonly string[];
  /** Uncontrolled first selection. The server HTML already shows it. */
  defaultValue?: string | readonly string[];
  /** The values of the open parents. Bind them with `v-model:expanded`. */
  expanded?: readonly string[];
  /** Uncontrolled first open parents. */
  defaultExpanded?: readonly string[];
  /** Use `v-model`: a `value` attribute on the host would select items behind the layer's back. */
  value?: never;
};

// `selectionMode` stays outside the conditional type so vue-tsc can infer `M` from it.
type TreeModeRules<M extends TreeSelectionMode> = { selectionMode?: M } & (M extends 'multiple'
  ? { modelValue?: readonly string[]; defaultValue?: readonly string[] }
  : M extends 'single'
    ? { modelValue?: string; defaultValue?: string }
    : { modelValue?: never; defaultValue?: never });

/** One value with "single", a list with "multiple". */
export type TreeValue<M extends TreeSelectionMode> = M extends 'multiple' ? string[] : string;

export type TreeProps<L extends string, M extends TreeSelectionMode> = TreeRuntimeProps &
  TreeNameProps<L> &
  TreeModeRules<M>;

export interface TreeContext {
  mode: Readonly<Ref<TreeSelectionMode>>;
  selected: Readonly<Ref<readonly string[]>>;
  /** Whether the item of `value` renders open. */
  isExpanded: (value: string, isDefaultExpanded: boolean) => boolean;
}

export const TREE_CONTEXT: InjectionKey<TreeContext> = Symbol('artui-tree');
</script>

<script setup lang="ts" generic="const L extends string, M extends TreeSelectionMode = 'none'">
import { computed, provide } from 'vue';

import '../tree-element';

import type { TreeExpandedChangeDetail, TreeSelectionChangeDetail } from '../tree-element';

const props = defineProps<TreeRuntimeProps & /* @vue-ignore */ (TreeNameProps<L> & TreeModeRules<M>)>();
// NOTE: props and emits, not defineModel: without a parent listener
// defineModel keeps a local copy, a second source of truth next to the element.
const emit = defineEmits<{
  'update:modelValue': [value: TreeValue<M>];
  'update:expanded': [expanded: string[]];
}>();

// NOTE: Vue stores a declared prop under its camelCase name, while the type
// keeps the attribute name, so `props['aria-label']` is always undefined.
const ariaProps = props as { ariaLabel?: string; ariaLabelledby?: string };

const mode = computed<TreeSelectionMode>(() => props.selectionMode ?? 'none');
// The element owns the state after the server HTML; Vue renders only the
// first state, and a bound one each time it changes.
const initialSelected = toValues(props.defaultValue);
const initialExpanded: readonly string[] = props.defaultExpanded ?? [];
const selected = computed(() => (props.modelValue === undefined ? initialSelected : toValues(props.modelValue)));

// NOTE: bound with `.attr`, so Vue writes the attributes the element reads.
const hostValue = computed(() => {
  if (props.modelValue === undefined || mode.value === 'none') return undefined;
  return mode.value === 'multiple' ? JSON.stringify(props.modelValue) : (props.modelValue as string);
});
const hostExpanded = computed(() => (props.expanded === undefined ? undefined : JSON.stringify(props.expanded)));

// NOTE: bound as an object because vue-tsc's strictTemplates rejects data-*
// attributes, and a consumer's vue-tsc checks this file with its own options.
const ALLOW_ATTRIBUTE_MISMATCH = { 'data-allow-mismatch': 'attribute' };

provide(TREE_CONTEXT, {
  mode,
  selected,
  isExpanded: (value, isDefaultExpanded) =>
    props.expanded === undefined ? isDefaultExpanded || initialExpanded.includes(value) : props.expanded.includes(value),
});

function handleSelectionChange(event: Event): void {
  if (event.target !== event.currentTarget) return;
  const { value } = (event as CustomEvent<TreeSelectionChangeDetail>).detail;
  emit('update:modelValue', (mode.value === 'multiple' ? value : (value[0] ?? '')) as TreeValue<M>);
}

function handleExpandedChange(event: Event): void {
  if (event.target !== event.currentTarget) return;
  emit('update:expanded', (event as CustomEvent<TreeExpandedChangeDetail>).detail.expanded);
}

function toValues(value: string | readonly string[] | undefined): readonly string[] {
  if (value === undefined) return [];
  if (typeof value === 'string') return value === '' ? [] : [value];
  return value;
}
</script>

<template>
  <component
    :is="'artui-tree'"
    v-bind="ALLOW_ATTRIBUTE_MISMATCH"
    :selection-mode="mode === 'none' ? undefined : mode"
    :value.attr="hostValue"
    :expanded.attr="hostExpanded"
    @artui-selection-change="handleSelectionChange"
    @artui-expanded-change="handleExpandedChange"
  >
    <ul
      role="tree"
      :aria-label="ariaProps.ariaLabel"
      :aria-labelledby="ariaProps.ariaLabelledby"
      :aria-multiselectable="mode === 'multiple' ? 'true' : undefined"
    >
      <slot />
    </ul>
  </component>
</template>

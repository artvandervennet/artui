<script lang="ts">
/**
 * One item of a Tree. A parent names itself with `label` and holds its
 * TreeItem children in the default slot; a leaf may put its text in the slot
 * instead. With `href` the item is a link, which the element makes the
 * treeitem. `class` goes on the item's `<li>`, and `@click` runs on a click
 * and on Enter and Space, which the element turns into a click.
 */
import type { AccessibleText } from '../../../lib/a11y-types';

export type TreeItemProps<L extends string = string> = {
  /** Identifies the item in v-model, v-model:expanded and the events. Unique in the tree. */
  value: string;
  /** The item's text. Needed when the slot holds nested items. */
  label?: AccessibleText<L>;
  /** Opens the item at first, when the tree's expanded is not bound. */
  defaultExpanded?: boolean;
  /** Makes the item a link. Only in a tree without selection. */
  href?: string;
  /** Marks the link of the current page. */
  'aria-current'?: 'page' | 'location' | 'true';
  // Attributes the layer and the element own.
  role?: never;
  tabindex?: never;
  'aria-expanded'?: never;
  'aria-selected'?: never;
};
</script>

<script setup lang="ts" generic="const L extends string">
import { Comment, Fragment, Text, computed, useId, useSlots } from 'vue';

import { useRequiredInject } from '../../../lib/vue/use-required-inject';
import { TREE_CONTEXT } from './tree.vue';

import type { VNode } from 'vue';

const props = defineProps<TreeItemProps<L>>();
// Declared, so vue-tsc accepts @click on a TreeItem; the element turns Enter
// and Space into this click.
const emit = defineEmits<{ click: [event: MouseEvent] }>();
const slots = useSlots();
const tree = useRequiredInject(TREE_CONTEXT, '[artui] <TreeItem> must be rendered inside <Tree>.');
const groupId = `${useId()}-group`;
// Vue stores the declared prop under its camelCase name.
const ariaProps = props as { ariaCurrent?: TreeItemProps['aria-current'] };

// NOTE: bound as objects because vue-tsc's strictTemplates rejects data-*
// attributes. The element moves the Tab stop and keeps the state the user
// changed before Vue hydrated; data-allow-mismatch keeps Vue quiet.
const itemMark = computed(() => ({ 'data-value': props.value, 'data-allow-mismatch': 'attribute' }));
const ROW_MARK: Record<string, string> = { 'data-artui-tree-row': '' };
const ROW_ITEM_MARK = { 'data-artui-tree-row': '', 'data-allow-mismatch': 'attribute' };
const TOGGLE_MARK: Record<string, string> = { 'data-artui-tree-toggle': '' };
const GROUP_MARK = { 'data-allow-mismatch': 'attribute' };

// Read in the render, so nested items added later make this a parent.
function isParent(): boolean {
  return props.label !== undefined && hasContent(slots.default?.() ?? []);
}

function isOpen(): boolean {
  return isParent() && tree.isExpanded(props.value, props.defaultExpanded);
}

function getExpanded(): 'true' | 'false' | undefined {
  if (!isParent()) return undefined;
  return isOpen() ? 'true' : 'false';
}

function getSelected(): 'true' | 'false' | undefined {
  if (tree.mode.value === 'none' || props.href !== undefined) return undefined;
  return tree.selected.value.includes(props.value) ? 'true' : 'false';
}

// A click in a nested item bubbles through this one, and the toggle opens
// rather than activates: neither is this item's click.
function handleClick(event: MouseEvent): void {
  const target = event.target as Element;
  if (target.closest('[role="treeitem"]') !== event.currentTarget || target.closest('[data-artui-tree-toggle]')) return;
  emit('click', event);
}

function hasContent(nodes: VNode[]): boolean {
  return nodes.some((node) => {
    if (node.type === Comment) return false;
    if (node.type === Text) return String(node.children).trim() !== '';
    if (node.type === Fragment) return hasContent(node.children as VNode[]);
    return true;
  });
}
</script>

<template>
  <li v-if="props.href !== undefined" role="none" v-bind="itemMark">
    <a
      :href="props.href"
      role="treeitem"
      v-bind="ROW_ITEM_MARK"
      :aria-owns="isParent() ? groupId : undefined"
      :aria-current="ariaProps.ariaCurrent"
      :aria-expanded="getExpanded()"
      tabindex="-1"
      @click="handleClick"
    >
      <span v-if="isParent()" v-bind="TOGGLE_MARK" aria-hidden="true"></span>
      <template v-if="props.label !== undefined">{{ props.label }}</template>
      <slot v-else />
    </a>
    <ul v-if="isParent()" :id="groupId" role="group" :hidden="!isOpen()" v-bind="GROUP_MARK"><slot /></ul>
  </li>
  <li
    v-else
    role="treeitem"
    v-bind="itemMark"
    :aria-expanded="getExpanded()"
    :aria-selected="getSelected()"
    tabindex="-1"
    @click="handleClick"
  >
    <span v-bind="ROW_MARK">
      <span v-if="isParent()" v-bind="TOGGLE_MARK" aria-hidden="true"></span>
      <template v-if="props.label !== undefined">{{ props.label }}</template>
      <slot v-else />
    </span>
    <ul v-if="isParent()" :id="groupId" role="group" :hidden="!isOpen()" v-bind="GROUP_MARK"><slot /></ul>
  </li>
</template>

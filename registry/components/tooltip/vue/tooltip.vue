<script lang="ts">
/**
 * Vue layer for `<artui-tooltip>`. It renders the host, the control from the
 * default slot with `aria-labelledby` or `aria-describedby` pointing at the
 * text, and the text as a `<span role="tooltip" popover="manual">`, so the
 * name or description is in the server HTML. vue-tsc requires the kind and
 * a text that is not "" or a placeholder word. Opening, closing and placing
 * it live in the element.
 *
 *   <Tooltip kind="label" text="Bold">
 *     <button type="button"><BoldIcon aria-hidden="true" /></button>
 *   </Tooltip>
 *
 * `class` and other attributes go to the tooltip.
 */
import type { AccessibleText } from '../../../lib/a11y-types';
import type { TooltipKind } from '../tooltip-element';

export type TooltipProps<T extends string = string> = {
  /**
   * What the text is to the control: "label" names a control without text
   * of its own, such as an icon button; "description" adds to the name a
   * control already has.
   */
  kind: TooltipKind;
  /** The tooltip. Plain text, not "" or a placeholder word: a tooltip holds no links or buttons. */
  text: AccessibleText<T>;
  /** Id of the tooltip; generated when left out. */
  id?: string;
};
</script>

<script setup lang="ts" generic="const T extends string">
import { cloneVNode, computed, useId } from 'vue';

import '../tooltip-element';

import type { VNode } from 'vue';

defineOptions({ inheritAttrs: false });

const props = defineProps<TooltipProps<T>>();
const slots = defineSlots<{
  /** The one control the tooltip belongs to: a button, a link, a field, or an artui component that renders one. */
  default(): unknown;
}>();

const uid = useId();
const tooltipId = computed(() => props.id ?? `${uid}-tooltip`);
// NOTE: bound as an object because vue-tsc's strictTemplates rejects
// attributes Vue's DOM types lack, and a consumer's vue-tsc checks this file.
const POPOVER = { popover: 'manual' };

// Renders the slot with the reference added to its elements and components;
// comments and text pass through. Two controls get it both, and the element
// reports them.
function Control(): VNode[] {
  return ((slots.default?.() ?? []) as VNode[]).map((vnode) =>
    typeof vnode.type === 'symbol' ? vnode : cloneVNode(vnode, getReference(vnode)),
  );
}

function getReference(vnode: VNode): Record<string, string> {
  const own = (vnode.props ?? {}) as { 'aria-labelledby'?: string; 'aria-describedby'?: string };
  // An aria-labelledby the control has already is kept: the element then
  // reports that it has a name besides the tooltip.
  if (props.kind === 'label') return { 'aria-labelledby': own['aria-labelledby'] ?? tooltipId.value };
  const ids = (own['aria-describedby'] ?? '').split(/\s+/).filter(Boolean);
  return { 'aria-describedby': (ids.includes(tooltipId.value) ? ids : [...ids, tooltipId.value]).join(' ') };
}
</script>

<template>
  <component :is="'artui-tooltip'" :kind="props.kind">
    <Control />
    <span v-bind="{ ...$attrs, ...POPOVER }" :id="tooltipId" role="tooltip" class="artui-tooltip">{{ props.text }}</span>
  </component>
</template>

<script lang="ts">
/**
 * Vue layer for `<artui-disclosure>`. It renders a `<details>` with its
 * `<summary>`, which opens and closes without script, or with
 * `headingLevel` a heading holding the toggle button and the panel after
 * it. Bind the state with `v-model:open`, or set `defaultOpen`; the server
 * HTML already shows the state.
 *
 *   <Disclosure summary="Show filters" v-model:open="filtersOpen">
 *     <FilterForm />
 *   </Disclosure>
 *
 * The toggle reads the `summary` prop, or the `#summary` slot for markup
 * such as a picture with a name; `openSummary` or `#open-summary` gives it
 * other words while open. vue-tsc rejects a heading level outside 2 to 6
 * and a `name` with `headingLevel`. A slot cannot be required, so a toggle
 * with no words is left to the element's development report. `class` and
 * other attributes go to `<artui-disclosure>`.
 */
import type { AccessibleText } from '../../../lib/a11y-types';

/** Heading levels the heading shape may use: h1 is the page title. */
export type HeadingLevel = 2 | 3 | 4 | 5 | 6;

type DisclosureShapeProps =
  | {
      /** Renders `<details>`. Leave headingLevel out. */
      headingLevel?: undefined;
      /** Exclusive group: opening one `<details>` with this name closes the others. */
      name?: string;
    }
  | {
      /** Renders a real heading of this level holding the toggle button, for a section that needs one. */
      headingLevel: HeadingLevel;
      /** A `name` group needs `<details>`; for a set of sections under headings, use Accordion. */
      name?: never;
    };

export type DisclosureProps = DisclosureShapeProps & {
  /** What the toggle reads: say what it shows, such as "Show filters". Or use the `#summary` slot. */
  summary?: AccessibleText;
  /** Other words while open, such as "Show less". Or use the `#open-summary` slot. */
  openSummary?: AccessibleText;
  /** Bind with `v-model:open`. Left out, the disclosure keeps its own state. */
  open?: boolean;
  /** Uncontrolled initial state. The server HTML already shows it open. */
  defaultOpen?: boolean;
};
</script>

<script setup lang="ts">
import { computed, h, ref, useId } from 'vue';

import '../disclosure-element';

import type { VNodeChild } from 'vue';
import type { DisclosureOpenChangeDetail } from '../disclosure-element';

// `open: undefined` keeps an unbound open undefined instead of false, so the
// host gets no open attribute and the disclosure keeps its own state.
const props = withDefaults(defineProps<DisclosureProps>(), { open: undefined });
const emit = defineEmits<{ 'update:open': [open: boolean] }>();
const slots = defineSlots<{
  default(): VNodeChild;
  summary?(): VNodeChild;
  'open-summary'?(): VNodeChild;
}>();

const panelId = `${useId()}-panel`;
// NOTE: Vue writes `open`, `aria-expanded` and `hidden` only when its value
// changes. The element changes them on every toggle, so the layer keeps that
// state too: Vue's value then matches the page, and the next change Vue
// makes is written.
const isOpen = ref(props.open ?? props.defaultOpen);
const isShown = computed(() => props.open ?? isOpen.value);
// `open` on the host only when bound: a change there is the page's own, so
// the element applies it without reporting it back.
const hostAttributes = computed(() => (props.open === undefined ? {} : { open: props.open }));
// NOTE: bound as an object because vue-tsc's strictTemplates rejects
// attributes Vue's DOM types lack, and a consumer's vue-tsc checks this file.
const toggleCommand = { commandfor: panelId, command: '--toggle' };

function SummaryText(): VNodeChild {
  const closed = slots.summary?.() ?? props.summary;
  const open = slots['open-summary']?.() ?? props.openSummary;
  if (open === undefined) return closed;
  return [h('span', { 'data-artui-when': 'closed' }, closed), h('span', { 'data-artui-when': 'open' }, open)];
}

function handleOpenChange(event: Event): void {
  // A nested disclosure's event bubbles through this host too.
  if (event.target !== event.currentTarget) return;
  const { open } = (event as CustomEvent<DisclosureOpenChangeDetail>).detail;
  isOpen.value = open;
  emit('update:open', open);
}
</script>

<template>
  <component :is="'artui-disclosure'" v-bind="hostAttributes" @artui-open-change="handleOpenChange">
    <details v-if="props.headingLevel === undefined" :open="isShown" :name="props.name">
      <summary><SummaryText /></summary>
      <slot />
    </details>
    <template v-else>
      <component :is="`h${props.headingLevel}`">
        <button type="button" v-bind="toggleCommand" :aria-expanded="isShown"><SummaryText /></button>
      </component>
      <div :id="panelId" :hidden="isShown ? false : 'until-found'"><slot /></div>
    </template>
  </component>
</template>

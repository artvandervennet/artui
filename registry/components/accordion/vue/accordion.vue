<script lang="ts">
/**
 * Vue layer for `<artui-accordion>`. Each item renders as two siblings
 * inside the element: the heading with the trigger button in it, then the
 * panel. The layer writes the ids, `commandfor`, `aria-expanded` and the
 * closed panels' `hidden`, so the server HTML already shows the final state
 * and hydration finds nothing to change. vue-tsc turns the element's rules
 * into errors: `headingLevel` is required and 2 to 6, and `type` decides
 * whether `v-model`, `defaultValue` and `@update:model-value` take one value
 * or a list. `class` and other attributes go to `<artui-accordion>`.
 *
 *   <Accordion :heading-level="3" v-model="open">
 *     <AccordionItem value="faq-1">
 *       <AccordionHeader><AccordionTrigger>Question one?</AccordionTrigger></AccordionHeader>
 *       <AccordionPanel>Answer one.</AccordionPanel>
 *     </AccordionItem>
 *   </Accordion>
 *
 * A template infers the mode from `type`; `h()` does not, so a render
 * function names it: `h(Accordion<'multiple'>, { type: 'multiple', … })`.
 */
import type { InjectionKey, Ref } from 'vue';

import type { AccordionType } from '../accordion-element';

/** Heading levels an accordion item may use: h1 is the page title. */
export type HeadingLevel = 2 | 3 | 4 | 5 | 6;

/** One value in single mode, a list in multiple mode. */
export type AccordionValue<M extends AccordionType> = M extends 'multiple' ? string[] : string;

export type AccordionProps<M extends AccordionType> = {
  /** Level of the heading every AccordionHeader renders (h2..h6). Required. */
  headingLevel: HeadingLevel;
  /** Whether at most one item is open ("single", the default) or several. */
  type?: M;
  /** Open item values. Bind them with `v-model`. */
  modelValue?: AccordionValue<M>;
  /** Uncontrolled initial open value. The server HTML already shows these items open. */
  defaultValue?: AccordionValue<M>;
  /** Use `v-model`: a `value` attribute on the host would open items behind the layer's back. */
  value?: never;
};

export interface AccordionContext {
  headingLevel: Readonly<Ref<HeadingLevel>>;
  openValues: Readonly<Ref<readonly string[]>>;
}

export const ACCORDION_CONTEXT: InjectionKey<AccordionContext> = Symbol('artui-accordion');
</script>

<script setup lang="ts" generic="M extends AccordionType = 'single'">
import { computed, provide, toRef } from 'vue';

import { toOpenValues } from '../accordion-element';

import type { AccordionChangeDetail } from '../accordion-element';

// NOTE: the mode is a type parameter, so vue-tsc ties `modelValue`,
// `defaultValue` and the `update:modelValue` payload to `type`; left out, it
// is "single". Emits cannot depend on a props union, and a union with an
// `onUpdate:modelValue` prop per mode lets a template pass the wrong handler.
const props = defineProps<AccordionProps<M>>();
const emit = defineEmits<{ 'update:modelValue': [value: AccordionValue<M>] }>();

const openValues = computed(() => toOpenValues(props.modelValue ?? props.defaultValue));
// The element reads the heading level from the markup, so headingLevel
// only picks the tag AccordionHeader renders.
provide(ACCORDION_CONTEXT, { headingLevel: toRef(() => props.headingLevel), openValues });

function handleChange(event: Event): void {
  // A nested accordion's event bubbles through this host too.
  if (event.target !== event.currentTarget) return;
  const { value } = (event as CustomEvent<AccordionChangeDetail>).detail;
  if (props.type === 'multiple') {
    emit('update:modelValue', value as AccordionValue<M>);
    return;
  }
  // Single mode reports the item the user opened, not a close.
  const [opened] = value;
  if (opened !== undefined) emit('update:modelValue', opened as AccordionValue<M>);
}
</script>

<template>
  <component
    :is="'artui-accordion'"
    :type="props.type ?? 'single'"
    :value="props.modelValue === undefined ? undefined : openValues.join(' ')"
    @artui-change="handleChange"
  >
    <slot />
  </component>
</template>

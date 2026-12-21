<script lang="ts">
/**
 * A `<button commandfor command="toggle-popover">` for a Popover: the browser
 * opens and closes the panel on press, even before hydration. Several
 * triggers can open one Popover; the panel anchors to the one pressed. Call
 * `event.preventDefault()` in `@click` to stop it opening.
 *
 *   <PopoverTrigger controls="delivery">Delivery</PopoverTrigger>
 *   <Popover id="delivery">Delivered on Tuesday.</Popover>
 *
 * The slot is the button's name; for a button without text, pass
 * `aria-label` or `aria-labelledby` instead, never both.
 */
import type { ButtonHTMLAttributes } from 'vue';

import type { AccessibleText } from '../../../lib/a11y-types';

type PopoverTriggerOwnProps = {
  /** The id passed to the <Popover id="..."> this trigger opens. */
  controls: string;
  // Attributes the trigger and the element own.
  type?: never;
  command?: never;
  commandfor?: never;
  popovertarget?: never;
  'aria-haspopup'?: never;
  'aria-expanded'?: never;
  'aria-controls'?: never;
};

type TriggerNameProps =
  | { 'aria-label'?: never; 'aria-labelledby'?: never }
  | { 'aria-label': AccessibleText; 'aria-labelledby'?: never }
  | { 'aria-label'?: never; 'aria-labelledby': string };

type ButtonAttributes = Omit<ButtonHTMLAttributes, keyof PopoverTriggerOwnProps | keyof TriggerNameProps>;

export type PopoverTriggerProps = PopoverTriggerOwnProps & TriggerNameProps & ButtonAttributes;
</script>

<script setup lang="ts">
import { computed, useTemplateRef, watchPostEffect } from 'vue';

import { reportProblem } from '../../../lib/dev-report';
import { WCAG_NAME_ROLE_VALUE } from '../../../lib/wcag';

// The name props and button attributes stay out of the runtime props, so
// they reach the <button> as attributes. The owned ones are runtime props,
// so a value passed anyway is dropped instead of overriding the trigger's.
const props = defineProps<PopoverTriggerOwnProps & /* @vue-ignore */ (TriggerNameProps & ButtonAttributes)>();

const button = useTemplateRef<HTMLButtonElement>('button');
// NOTE: bound as an object because vue-tsc's strictTemplates rejects
// attributes Vue's DOM types lack, and a consumer's vue-tsc checks this file.
// The element writes aria-expanded and aria-haspopup, possibly before Vue
// hydrates, hence the allowed attribute mismatch. Neither is rendered here:
// without script the browser exposes the expanded state itself.
const triggerAttributes = computed(() => ({
  commandfor: props.controls,
  command: 'toggle-popover',
  'data-allow-mismatch': 'attribute',
}));

// A trigger can sit anywhere on the page, so no element sees one whose
// panel is missing: check it here.
watchPostEffect(() => {
  const element = button.value;
  if (!element) return;
  const root = element.getRootNode() as Document | ShadowRoot;
  const problem = root.getElementById(props.controls)
    ? null
    : {
        wcag: WCAG_NAME_ROLE_VALUE,
        message: `commandfor="${props.controls}" points at no element. Pass the same id to the Popover's id prop.`,
      };
  reportProblem(element, problem);
});
</script>

<template>
  <button
    ref="button"
    type="button"
    :aria-controls="props.controls"
    v-bind="triggerAttributes"
  >
    <slot />
  </button>
</template>

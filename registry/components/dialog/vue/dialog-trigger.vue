<script lang="ts">
/**
 * A `<button commandfor command="show-modal">` for a Dialog: the browser
 * opens the dialog on click, even before hydration. Call
 * `event.preventDefault()` in `@click` to stop it opening.
 *
 *   <DialogTrigger controls="confirm" :open="open" @click="open = true">Delete item</DialogTrigger>
 *   <Dialog id="confirm" :open="open" title="…" @close="open = false">…</Dialog>
 *
 * The slot is the button's name; for a button without text, pass
 * `aria-label` or `aria-labelledby` instead, never both.
 */
import type { ButtonHTMLAttributes } from 'vue';

import type { AccessibleText } from '../../../lib/a11y-types';

type DialogTriggerOwnProps = {
  /** The id passed to the <Dialog id="..."> this trigger opens. */
  controls: string;
  /** Current open state of the dialog, exposed as aria-expanded. */
  open: boolean;
  // Attributes the trigger and the element own.
  type?: never;
  command?: never;
  commandfor?: never;
  'aria-haspopup'?: never;
  'aria-expanded'?: never;
  'aria-controls'?: never;
};

type TriggerNameProps =
  | { 'aria-label'?: never; 'aria-labelledby'?: never }
  | { 'aria-label': AccessibleText; 'aria-labelledby'?: never }
  | { 'aria-label'?: never; 'aria-labelledby': string };

type ButtonAttributes = Omit<ButtonHTMLAttributes, keyof DialogTriggerOwnProps | keyof TriggerNameProps>;

export type DialogTriggerProps = DialogTriggerOwnProps & TriggerNameProps & ButtonAttributes;
</script>

<script setup lang="ts">
import { computed, useTemplateRef, watchPostEffect } from 'vue';

import { reportProblem } from '../../../lib/dev-report';
import { WCAG_NAME_ROLE_VALUE } from '../../../lib/wcag';

// The name props and button attributes stay out of the runtime props, so
// they reach the <button> as attributes. The owned ones are runtime props,
// so a value passed anyway is dropped instead of overriding the trigger's.
const props = defineProps<DialogTriggerOwnProps & /* @vue-ignore */ (TriggerNameProps & ButtonAttributes)>();

const button = useTemplateRef<HTMLButtonElement>('button');
// NOTE: bound as an object because vue-tsc's strictTemplates rejects
// attributes Vue's DOM types lack, and a consumer's vue-tsc checks this file.
const showModalCommand = computed(() => ({ commandfor: props.controls, command: 'show-modal' }));

// The trigger sits outside <artui-dialog>, so no element sees a trigger
// whose dialog is missing: check it here.
watchPostEffect(() => {
  const element = button.value;
  if (!element) return;
  const root = element.getRootNode() as Document | ShadowRoot;
  const problem = root.getElementById(props.controls)
    ? null
    : {
        wcag: WCAG_NAME_ROLE_VALUE,
        message: `commandfor="${props.controls}" points at no element. Pass the same id to the Dialog's id prop.`,
      };
  reportProblem(element, problem);
});
</script>

<template>
  <button
    ref="button"
    type="button"
    aria-haspopup="dialog"
    :aria-expanded="props.open"
    :aria-controls="props.controls"
    v-bind="showModalCommand"
  >
    <slot />
  </button>
</template>

<script lang="ts">
/**
 * Vue layer for `<artui-dialog>`. It renders the `<dialog>`, its heading,
 * description and close button, so the markup is in the server HTML and
 * works before hydration, and turns the element's rules into vue-tsc
 * errors: a title or aria-labelledby is required, never both, and so is a
 * `@close` listener.
 *
 * `@close` runs on the native `close` event, after the dialog has closed:
 * set `open` to false there. `class` and other attributes go to the `<dialog>`.
 */
import type { AccessibleText } from '../../../lib/a11y-types';

type DialogLabelProps =
  | { title: AccessibleText; 'aria-labelledby'?: never }
  | { title?: never; 'aria-labelledby': string };

type DialogBaseProps = {
  open: boolean;
  /** A prop, not an emit, so vue-tsc requires the `@close` listener. */
  onClose: () => void;
  description?: AccessibleText;
  /** Element to focus after the dialog closes. In a template, pass its template ref. */
  returnFocusRef?: HTMLElement | null;
  /** Whether clicking the backdrop closes the dialog. Defaults to true. */
  closeOnBackdropClick?: boolean;
  /** Applied to the <dialog>. Pass the same value to DialogTrigger's controls prop. */
  id?: string;
};

export type DialogProps = DialogBaseProps & DialogLabelProps;
</script>

<script setup lang="ts">
import { computed, useId } from 'vue';

import '../dialog-element';

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<DialogProps>(), { closeOnBackdropClick: true });

const uid = useId();
const dialogId = computed(() => props.id ?? `${uid}-dialog`);
const titleId = `${uid}-title`;
const descriptionId = `${uid}-description`;
// NOTE: Vue stores a declared prop under its camelCase name, while the type
// keeps the attribute name, so `props['aria-labelledby']` is always undefined.
const labelledBy = computed(() =>
  props.title ? titleId : (props as { ariaLabelledby?: string }).ariaLabelledby,
);
// NOTE: bound as objects because vue-tsc's strictTemplates rejects attributes
// Vue's DOM types lack (commandfor, command, data-*), and a consumer's
// vue-tsc checks these files with the consumer's options.
const closeCommand = computed(() => ({ commandfor: dialogId.value, command: 'close' }));
const DESCRIPTION_MARK = { 'data-artui-description': '' };

// `close` fires after the element has put focus back on the trigger, so an
// explicit returnFocusRef still gets the last word.
function handleClose(): void {
  props.returnFocusRef?.focus();
  props.onClose();
}
</script>

<template>
  <component
    :is="'artui-dialog'"
    :open="props.open ? '' : undefined"
    :close-on-backdrop="props.closeOnBackdropClick ? undefined : 'false'"
  >
    <dialog
      v-bind="$attrs"
      :id="dialogId"
      class="artui-dialog"
      :aria-labelledby="labelledBy"
      :aria-describedby="props.description ? descriptionId : undefined"
      :closedby="props.closeOnBackdropClick ? 'any' : 'closerequest'"
      @close="handleClose"
    >
      <h2 v-if="props.title" :id="titleId" class="artui-dialog-title">{{ props.title }}</h2>
      <p
        v-if="props.description"
        :id="descriptionId"
        class="artui-dialog-description"
        v-bind="DESCRIPTION_MARK"
      >
        {{ props.description }}
      </p>
      <button
        type="button"
        class="artui-dialog-close"
        aria-label="Close"
        v-bind="closeCommand"
      >
        <svg
          aria-hidden="true"
          focusable="false"
          width="20"
          height="20"
          viewBox="0 0 20 20"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <line x1="4" y1="4" x2="16" y2="16" />
          <line x1="16" y1="4" x2="4" y2="16" />
        </svg>
      </button>
      <div class="artui-dialog-body"><slot /></div>
    </dialog>
  </component>
</template>

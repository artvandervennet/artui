<script lang="ts">
/**
 * Vue layer for `<artui-popover>`. It renders the host and its panel, a
 * `<div popover>` or, for `role="dialog"`, a `<dialog popover>` with a close
 * button, so the markup is in the server HTML and opens before hydration.
 * vue-tsc enforces the names: a group or a dialog needs `aria-label` or
 * `aria-labelledby`, never both. Placement, focus and open state live in the
 * element.
 *
 *   <PopoverTrigger controls="delivery">Delivery</PopoverTrigger>
 *   <Popover id="delivery" v-model:open="open">Delivered on Tuesday.</Popover>
 *
 * `class` and other attributes go to the panel.
 */
import type { AccessibleText } from '../../../lib/a11y-types';
import type { PopoverPlacement } from '../popover-element';

type PanelNameProps =
  | { 'aria-label': AccessibleText; 'aria-labelledby'?: never }
  | { 'aria-label'?: never; 'aria-labelledby': string };

/**
 * What the panel is, chosen with `role`: left out, a plain panel of content;
 * `group`, a named group; `dialog`, a small non-modal dialog that takes focus
 * and gets a close button. A group and a dialog need a name.
 */
export type PopoverSemanticsProps =
  | { role?: never; 'aria-label'?: never; 'aria-labelledby'?: never; closeLabel?: never }
  | ({ role: 'group'; closeLabel?: never } & PanelNameProps)
  | ({
      role: 'dialog';
      /** Name of the close button a dialog gets. Defaults to "Close". */
      closeLabel?: AccessibleText;
    } & PanelNameProps);

type PopoverBaseProps = {
  /** Id of the panel; pass the same value to PopoverTrigger's controls. */
  id?: string;
  /** Opens or closes the popover; bind it with v-model:open. Left out, the element owns the open state. */
  open?: boolean;
  /** Side of the trigger the panel opens on. Defaults to "bottom-start". */
  placement?: PopoverPlacement;
  /** Gap to the trigger in CSS pixels. */
  offset?: number;
};

export type PopoverProps = PopoverBaseProps & PopoverSemanticsProps;
</script>

<script setup lang="ts">
import { computed, useId } from 'vue';

import '../popover-element';

import type { PopoverOpenChangeDetail } from '../popover-element';

defineOptions({ inheritAttrs: false });

// `open: undefined` keeps an unbound open undefined instead of false, so the
// host gets no open attribute and the element owns the state.
// NOTE: the template binds the boolean, as dropdown-menu does. Vue's server
// renderer writes a false boolean as nothing and true as a bare `open`; the
// client and hydration write open="true" and open="false", which the element
// follows when they change.
const props = withDefaults(defineProps<PopoverProps>(), { open: undefined, closeLabel: 'Close' });
const emit = defineEmits<{ 'update:open': [open: boolean] }>();

const uid = useId();
const panelId = computed(() => props.id ?? `${uid}-popover`);
// NOTE: Vue stores a declared prop under its camelCase name, while the type
// keeps the attribute name, so `props['aria-label']` is always undefined.
const names = computed(() => {
  const { ariaLabel, ariaLabelledby } = props as { ariaLabel?: string; ariaLabelledby?: string };
  return { 'aria-label': ariaLabel, 'aria-labelledby': ariaLabelledby };
});
// NOTE: bound as objects because vue-tsc's strictTemplates rejects attributes
// Vue's DOM types lack (popover, commandfor, command), and a consumer's
// vue-tsc checks these files with the consumer's options.
const POPOVER = { popover: 'auto' };
const closeCommand = computed(() => ({ commandfor: panelId.value, command: 'hide-popover' }));

function handleOpenChange(event: CustomEvent<PopoverOpenChangeDetail>): void {
  emit('update:open', event.detail.open);
}
</script>

<template>
  <component
    :is="'artui-popover'"
    :open="props.open"
    :placement="props.placement"
    :offset="props.offset"
    @artui-open-change="handleOpenChange"
  >
    <dialog
      v-if="props.role === 'dialog'"
      v-bind="{ ...$attrs, ...POPOVER, ...names }"
      :id="panelId"
      class="artui-popover"
    >
      <slot />
      <button type="button" class="artui-popover-close" :aria-label="props.closeLabel" v-bind="closeCommand">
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
    </dialog>
    <div
      v-else
      v-bind="{ ...$attrs, ...POPOVER, ...names }"
      :id="panelId"
      class="artui-popover"
      :role="props.role"
    >
      <slot />
    </div>
  </component>
</template>

<script lang="ts">
/**
 * A toggle button in a ButtonGroup: the group decides whether it is
 * pressed. It takes Button's name, count, pending and slots, and needs a
 * value.
 *
 *   <ButtonGroupItem value="left" label="Left" />
 */
import type { ButtonAttributes, ButtonNameProps, ButtonSharedProps, ToggleButtonProps } from './button.vue';

type ButtonGroupItemOwnProps = Omit<ToggleButtonProps, 'value' | 'pressed'> & {
  /** What the group's value holds while this button is pressed. */
  value: string;
  /** The group decides. */
  pressed?: never;
};

export type ButtonGroupItemProps<T extends string> = ButtonGroupItemOwnProps & ButtonSharedProps & ButtonNameProps<T>;
</script>

<script setup lang="ts" generic="const T extends string">
import { computed, useAttrs } from 'vue';

import { useRequiredInject } from '../../../lib/vue/use-required-inject';

import Button from './button.vue';
import { BUTTON_GROUP_KEY } from './button-group.vue';

defineOptions({ inheritAttrs: false });

// The value and the name are runtime props, so vue-tsc requires them; the
// rest goes on to Button as attributes, and vue-tsc checks those too.
const props = defineProps<
  { value: string } & ButtonNameProps<T> &
    /* @vue-ignore */ (Omit<ButtonGroupItemOwnProps, 'value'> & ButtonSharedProps & ButtonAttributes)
>();

const attrs = useAttrs();
// NOTE: Vue stores a declared prop under its camelCase name, while the type
// keeps the attribute name, so `props['aria-label']` is always undefined.
const nameProps = props as { label?: string; ariaLabel?: string; ariaLabelledby?: string };
const buttonBinding = computed(() => ({
  ...attrs,
  label: nameProps.label,
  'aria-label': nameProps.ariaLabel,
  'aria-labelledby': nameProps.ariaLabelledby,
}));
const group = useRequiredInject(BUTTON_GROUP_KEY, 'ButtonGroupItem must be inside a ButtonGroup.');

function handlePressedChange(pressed: boolean): void {
  group.press(props.value, pressed);
}
</script>

<template>
  <Button
    v-bind="buttonBinding as ButtonNameProps<string>"
    :value="props.value"
    :pressed="group.isPressed(props.value)"
    @update:pressed="handlePressedChange"
  >
    <template v-if="$slots.icon" #icon><slot name="icon" /></template>
    <template v-if="$slots['pressed-icon']" #pressed-icon><slot name="pressed-icon" /></template>
  </Button>
</template>

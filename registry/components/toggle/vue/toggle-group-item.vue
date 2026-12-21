<script lang="ts">
/**
 * A toggle in a ToggleGroup: the group decides whether it is pressed. It
 * takes Toggle's name, count, pending and slots, and needs a value.
 *
 *   <ToggleGroupItem value="left" label="Left" />
 */
import type { ToggleButtonAttributes, ToggleNameProps, ToggleOwnProps } from './toggle.vue';

type ToggleGroupItemOwnProps = Omit<ToggleOwnProps, 'value'> & {
  /** What the group's value holds while this toggle is pressed. */
  value: string;
  /** The group decides. */
  pressed?: never;
};

export type ToggleGroupItemProps = ToggleGroupItemOwnProps & ToggleNameProps;
</script>

<script setup lang="ts">
import { computed, useAttrs } from 'vue';

import { useRequiredInject } from '../../../lib/vue/use-required-inject';

import Toggle from './toggle.vue';
import { TOGGLE_GROUP_KEY } from './toggle-group.vue';

defineOptions({ inheritAttrs: false });

// The value and the name are runtime props, so vue-tsc requires them; the
// rest goes on to Toggle as attributes, and vue-tsc checks those too.
const props = defineProps<
  { value: string } & ToggleNameProps & /* @vue-ignore */ (Omit<ToggleGroupItemOwnProps, 'value'> & ToggleButtonAttributes)
>();

const attrs = useAttrs();
// NOTE: Vue stores a declared prop under its camelCase name, while the type
// keeps the attribute name, so `props['aria-label']` is always undefined.
const nameProps = props as { label?: string; ariaLabel?: string; ariaLabelledby?: string };
const toggleBinding = computed(
  () =>
    ({
      ...attrs,
      label: nameProps.label,
      'aria-label': nameProps.ariaLabel,
      'aria-labelledby': nameProps.ariaLabelledby,
    }) as ToggleNameProps,
);
const group = useRequiredInject(TOGGLE_GROUP_KEY, 'ToggleGroupItem must be inside a ToggleGroup.');

function handlePressedChange(pressed: boolean): void {
  group.press(props.value, pressed);
}
</script>

<template>
  <Toggle v-bind="toggleBinding" :value="props.value" :pressed="group.isPressed(props.value)" @update:pressed="handlePressedChange">
    <template v-if="$slots.icon" #icon><slot name="icon" /></template>
    <template v-if="$slots['pressed-icon']" #pressed-icon><slot name="pressed-icon" /></template>
  </Toggle>
</template>

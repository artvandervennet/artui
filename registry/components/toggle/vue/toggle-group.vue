<script lang="ts">
/**
 * Vue layer for `<artui-toggle-group>`: a named group of toggle buttons, one
 * pressed at most (`type="single"`, v-model a string or null) or any number
 * (`type="multiple"`, v-model a list). A name is a vue-tsc error to leave
 * out. Each toggle in it is a ToggleGroupItem with a value. `class` and
 * other attributes go to the `<artui-toggle-group>`.
 *
 *   <ToggleGroup v-model="align" type="single" aria-label="Text alignment">
 *     <ToggleGroupItem value="left" label="Left" />
 *     <ToggleGroupItem value="center" label="Center" />
 *   </ToggleGroup>
 */
import type { InjectionKey } from 'vue';

import type { AccessibleText } from '../../../lib/a11y-types';

type GroupNameProps =
  | { 'aria-label': AccessibleText; 'aria-labelledby'?: never }
  | { 'aria-label'?: never; 'aria-labelledby': string };

export type ToggleGroupType = 'single' | 'multiple';

/** One value or null in a single group, a list in a multiple group. */
export type ToggleGroupValue<T extends ToggleGroupType> = T extends 'single' ? string | null : string[];

export type ToggleGroupProps<T extends ToggleGroupType> = {
  type: T;
  /** Bind with v-model, or leave out and the group keeps its own value. */
  modelValue?: ToggleGroupValue<T>;
} & GroupNameProps;

export interface ToggleGroupContext {
  isPressed(value: string): boolean;
  press(value: string, pressed: boolean): void;
}

export const TOGGLE_GROUP_KEY: InjectionKey<ToggleGroupContext> = Symbol('artui-toggle-group');
</script>

<script setup lang="ts" generic="T extends ToggleGroupType">
import { computed, provide, ref } from 'vue';

import '../toggle-group-element';

const props = defineProps<ToggleGroupProps<T>>();
const emit = defineEmits<{ 'update:modelValue': [value: ToggleGroupValue<T>] }>();

// Without v-model the group keeps its own value.
const innerValue = ref<string[]>([]);
const current = computed(() => (props.modelValue === undefined ? innerValue.value : toList(props.modelValue)));
// NOTE: Vue stores a declared prop under its camelCase name, while the type
// keeps the attribute name, so `props['aria-label']` is always undefined.
const nameProps = props as { ariaLabel?: string; ariaLabelledby?: string };

provide(TOGGLE_GROUP_KEY, {
  isPressed: (value) => current.value.includes(value),
  press(value, pressed) {
    // A single group keeps its pressed item: pressing it again does nothing.
    if (props.type === 'single' && !pressed) return;
    const next =
      props.type === 'single'
        ? [value]
        : pressed
          ? [...current.value, value]
          : current.value.filter((entry) => entry !== value);
    innerValue.value = next;
    emit('update:modelValue', (props.type === 'single' ? (next[0] ?? null) : next) as ToggleGroupValue<T>);
  },
});

function toList(value: string | string[] | null): string[] {
  if (Array.isArray(value)) return value;
  return value ? [value] : [];
}
</script>

<template>
  <component
    :is="'artui-toggle-group'"
    role="group"
    :type="props.type"
    controlled
    :aria-label="nameProps.ariaLabel"
    :aria-labelledby="nameProps.ariaLabelledby"
  >
    <slot />
  </component>
</template>

<script lang="ts">
/**
 * Vue layer for `<artui-button-group>`: a named group of toggle buttons, one
 * pressed at most (`type="single"`, v-model a string or null) or any number
 * (`type="multiple"`, v-model a list). A name is a vue-tsc error to leave
 * out. Each button in it is a ButtonGroupItem with a value. `class` and
 * other attributes go to the `<artui-button-group>`.
 *
 *   <ButtonGroup v-model="align" type="single" aria-label="Text alignment">
 *     <ButtonGroupItem value="left" label="Left" />
 *     <ButtonGroupItem value="center" label="Center" />
 *   </ButtonGroup>
 */
import type { InjectionKey } from 'vue';

import type { AccessibleText } from '../../../lib/a11y-types';

type GroupNameProps =
  | { 'aria-label': AccessibleText; 'aria-labelledby'?: never }
  | { 'aria-label'?: never; 'aria-labelledby': string };

export type ButtonGroupType = 'single' | 'multiple';

/** One value or null in a single group, a list in a multiple group. */
export type ButtonGroupValue<T extends ButtonGroupType> = T extends 'single' ? string | null : string[];

export type ButtonGroupProps<T extends ButtonGroupType> = {
  type: T;
  /** Bind with v-model, or leave out and the group keeps its own value. */
  modelValue?: ButtonGroupValue<T>;
} & GroupNameProps;

export interface ButtonGroupContext {
  isPressed(value: string): boolean;
  press(value: string, pressed: boolean): void;
}

export const BUTTON_GROUP_KEY: InjectionKey<ButtonGroupContext> = Symbol('artui-button-group');
</script>

<script setup lang="ts" generic="T extends ButtonGroupType">
import { computed, provide, ref } from 'vue';

import '../button-group-element';

const props = defineProps<ButtonGroupProps<T>>();
const emit = defineEmits<{ 'update:modelValue': [value: ButtonGroupValue<T>] }>();

// Without v-model the group keeps its own value.
const innerValue = ref<string[]>([]);
const current = computed(() => (props.modelValue === undefined ? innerValue.value : toList(props.modelValue)));
// NOTE: Vue stores a declared prop under its camelCase name, while the type
// keeps the attribute name, so `props['aria-label']` is always undefined.
const nameProps = props as { ariaLabel?: string; ariaLabelledby?: string };

provide(BUTTON_GROUP_KEY, {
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
    emit('update:modelValue', (props.type === 'single' ? (next[0] ?? null) : next) as ButtonGroupValue<T>);
  },
});

function toList(value: string | string[] | null): string[] {
  if (Array.isArray(value)) return value;
  return value ? [value] : [];
}
</script>

<template>
  <component
    :is="'artui-button-group'"
    role="group"
    :type="props.type"
    controlled
    :aria-label="nameProps.ariaLabel"
    :aria-labelledby="nameProps.ariaLabelledby"
  >
    <slot />
  </component>
</template>

<script lang="ts">
/**
 * Vue layer for `<artui-switch>`. It renders the label and an
 * `<input type="checkbox" role="switch">`, so the switch works in the server
 * HTML, and turns the element's rules into vue-tsc errors: exactly one of
 * label, aria-label or aria-labelledby. Other attributes, `class` included,
 * go to the `<input>`.
 *
 *   <Switch v-model="isOn" label="Notifications" />
 */
import type { InputHTMLAttributes } from 'vue';

import type { AccessibleText } from '../../../lib/a11y-types';

/** The words shown after the switch: "On" and "Off" with `true`, or your own. */
export type SwitchStateText = boolean | { on: AccessibleText; off: AccessibleText };

type SwitchNameProps =
  | { label: AccessibleText; 'aria-label'?: never; 'aria-labelledby'?: never }
  | { label?: never; 'aria-label': AccessibleText; 'aria-labelledby'?: never }
  | { label?: never; 'aria-label'?: never; 'aria-labelledby': string };

type SwitchBaseProps = {
  /** Whether the switch is on. Bind it with v-model, or leave it out and read the form. */
  modelValue?: boolean;
  /**
   * While true the switch is aria-busy and ignores presses, but stays
   * focusable: set it while a change is being saved.
   */
  pending?: boolean;
  /** Shows the state in words after the switch. Screen readers skip them. */
  stateText?: SwitchStateText;
  /** Id of the input. Defaults to a generated one. */
  id?: string;
  disabled?: boolean;
  /** Bind the state with v-model. */
  checked?: never;
  /** The component makes it a checkbox. */
  type?: never;
  /** The component gives it the switch role. */
  role?: never;
  /** The browser reads the state from checked. */
  'aria-checked'?: never;
  /** Set pending instead. */
  'aria-busy'?: never;
  /**
   * "off" stops the browser restoring the state on back navigation.
   * NOTE: a prop of its own, narrowed to what a checkbox uses: Vue's union
   * of autofill tokens, crossed with the name union, is more than vue-tsc
   * can represent (TS2590).
   */
  autocomplete?: 'on' | 'off';
};

type InputAttributes = Omit<InputHTMLAttributes, keyof SwitchBaseProps | 'aria-label' | 'aria-labelledby'>;

export type SwitchProps = SwitchBaseProps & SwitchNameProps;
</script>

<script setup lang="ts">
import { computed, nextTick, onMounted, useId, useTemplateRef } from 'vue';

import '../switch-element';

defineOptions({ inheritAttrs: false });

// The input attributes stay out of the runtime props, so they reach the
// <input> through $attrs; vue-tsc still checks them.
// NOTE: Vue turns a missing boolean prop into false; the undefined default
// keeps a switch without v-model uncontrolled.
const props = withDefaults(defineProps<SwitchProps & /* @vue-ignore */ InputAttributes>(), {
  modelValue: undefined,
});
// NOTE: a prop and an emit, not defineModel or v-model on the input: Vue
// then writes `checked` back when the parent refuses a change (below).
const emit = defineEmits<{ 'update:modelValue': [checked: boolean] }>();

const input = useTemplateRef<HTMLInputElement>('input');
const uid = useId();
const inputId = computed(() => props.id ?? `${uid}-switch`);
// NOTE: Vue stores a declared prop under its camelCase name, while the type
// keeps the attribute name, so `props['aria-label']` is always undefined.
const nameProps = props as { ariaLabel?: string; ariaLabelledby?: string };
const texts = computed(() => (typeof props.stateText === 'object' ? props.stateText : undefined));
// Left out when no value is bound, so the input keeps its own state.
const checkedBinding = computed(() => (props.modelValue === undefined ? {} : { checked: props.modelValue }));

// Hydration sets `checked` from the model, undoing a press made before the
// app ran. Tell the parent instead, so the press counts.
onMounted(() => {
  const element = input.value;
  if (element && props.modelValue !== undefined && element.checked !== props.modelValue) {
    emit('update:modelValue', element.checked);
  }
});

async function handleChange(event: Event): Promise<void> {
  const element = event.target as HTMLInputElement;
  emit('update:modelValue', element.checked);
  // Vue patches `checked` only when the model changes; a parent that keeps
  // the old value would leave the switch showing a state that is not true.
  await nextTick();
  if (props.modelValue !== undefined) element.checked = props.modelValue;
}
</script>

<template>
  <component
    :is="'artui-switch'"
    :state-text="props.stateText ? '' : undefined"
    :text-on="texts?.on"
    :text-off="texts?.off"
  >
    <label v-if="props.label" :for="inputId" class="artui-switch-label">{{ props.label }}</label>
    <input
      ref="input"
      v-bind="{ ...$attrs, ...checkedBinding }"
      :id="inputId"
      type="checkbox"
      role="switch"
      :autocomplete="props.autocomplete"
      :disabled="props.disabled"
      :aria-label="nameProps.ariaLabel"
      :aria-labelledby="nameProps.ariaLabelledby"
      :aria-busy="props.pending || undefined"
      @change="handleChange"
    />
  </component>
</template>

<script lang="ts">
/**
 * One option of a CheckboxGroup: a native checkbox in its `<label>`, with
 * the default slot as its visible name and an optional description below
 * it. The whole label is clickable. `class` goes on the label.
 */
export type CheckboxGroupOptionProps = {
  /** Submitted with the form, and listed in the group's `v-model`. Unique in the group. */
  value: string;
  /** Extra text below the name, read as the checkbox's description and kept out of its name. */
  description?: string;
  /** Ids of more elements that describe this option. */
  'aria-describedby'?: string;
  disabled?: boolean;
};
</script>

<script setup lang="ts">
import { computed, useId } from 'vue';

import { useRequiredInject } from '../../../lib/vue/use-required-inject';
import { CHECKBOX_GROUP_CONTEXT } from './checkbox-group.vue';

const props = defineProps<CheckboxGroupOptionProps>();
defineSlots<{ default: () => unknown }>();

// NOTE: Vue stores a declared prop under its camelCase name; see checkbox-group.vue.
const ariaProps = props as { ariaDescribedby?: string };
const group = useRequiredInject(CHECKBOX_GROUP_CONTEXT, '[artui] <CheckboxGroupOption> must be inside <CheckboxGroup>.');
const uid = useId();
const labelId = `${uid}-label`;
const descriptionId = `${uid}-description`;
const describedBy = computed(
  () => [props.description ? descriptionId : undefined, ariaProps.ariaDescribedby].filter(Boolean).join(' ') || undefined,
);
// NOTE: `checked` is bound with `.attr`, the default checked state, as
// React's defaultChecked: the element owns the checked state after the
// server HTML (select-all and a bound value change it), and Vue would write
// the property back over it on every render.
const isChecked = computed(() => group.selection.value.includes(props.value));
// NOTE: bound as objects because vue-tsc's strictTemplates rejects data-* attributes.
const DESCRIPTION_MARK = { 'data-artui-description': '' };
// The element may mark the box aria-invalid before Vue hydrates.
const ALLOW_ATTRIBUTE_MISMATCH = { 'data-allow-mismatch': 'attribute' };
</script>

<!-- With a description inside the label, aria-labelledby keeps the box's
     name to the title and aria-describedby reads the rest as its description. -->
<template>
  <label class="artui-checkbox-group-option">
    <input
      type="checkbox"
      :name="group.name.value"
      :value="props.value"
      :checked.attr="isChecked || undefined"
      :disabled="props.disabled"
      :aria-invalid="group.isInvalid.value ? 'true' : undefined"
      :aria-labelledby="props.description ? labelId : undefined"
      :aria-describedby="describedBy"
      v-bind="ALLOW_ATTRIBUTE_MISMATCH"
    />
    <span :id="labelId" class="artui-checkbox-group-label"><slot /></span>
    <span
      v-if="props.description"
      :id="descriptionId"
      class="artui-checkbox-group-description"
      v-bind="DESCRIPTION_MARK"
      >{{ props.description }}</span
    >
  </label>
</template>

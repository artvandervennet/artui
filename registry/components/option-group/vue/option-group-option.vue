<script lang="ts">
/**
 * One option of an OptionGroup: a native radio, or a checkbox when the group
 * has `multiple`, in its `<label>`, with the default slot as its visible name
 * and an optional description below it. The whole label is clickable.
 * `class` goes on the label.
 */
export type OptionGroupOptionProps = {
  /** Submitted with the form, and what `v-model` receives. Unique in the group. */
  value: string;
  /** Extra text below the name, read as the input's description and kept out of its name. */
  description?: string;
  /** Ids of more elements that describe this option. */
  'aria-describedby'?: string;
  disabled?: boolean;
};
</script>

<script setup lang="ts">
import { computed, useId } from 'vue';

import { useRequiredInject } from '../../../lib/vue/use-required-inject';
import { OPTION_GROUP_CONTEXT } from './option-group.vue';

const props = defineProps<OptionGroupOptionProps>();
defineSlots<{ default: () => unknown }>();

// NOTE: Vue stores a declared prop under its camelCase name; see option-group.vue.
const ariaProps = props as { ariaDescribedby?: string };
const group = useRequiredInject(OPTION_GROUP_CONTEXT, '[artui] <OptionGroupOption> must be inside <OptionGroup>.');
const uid = useId();
const labelId = `${uid}-label`;
const descriptionId = `${uid}-description`;
const describedBy = computed(
  () => [props.description ? descriptionId : undefined, ariaProps.ariaDescribedby].filter(Boolean).join(' ') || undefined,
);
// NOTE: `checked` is bound with `.attr`, the input's default state: Vue
// hydration force-patches a bound `checked` property and would uncheck a
// radio the user chose before hydration, and the element owns the boxes'
// checked state after the server HTML (select-all and a bound value change
// it). A new bound value reaches the live state through the host's `value`,
// which the element applies.
const isChecked = computed(() => group.selection.value.includes(props.value));
// "false", not absent, on a radio: Firefox and Safari announce an untouched
// required radio as invalid. The element sets "true" on a box only while an
// error shows.
const ariaInvalid = computed(() => {
  if (group.isMultiple.value) return group.isInvalid.value ? 'true' : undefined;
  return group.isInvalid.value ? 'true' : 'false';
});
// NOTE: bound as objects because vue-tsc's strictTemplates rejects data-* attributes.
const DESCRIPTION_MARK = { 'data-artui-description': '' };
// The element writes aria-invalid after a failed submit, which may be before Vue hydrates.
const ALLOW_ATTRIBUTE_MISMATCH = { 'data-allow-mismatch': 'attribute' };

function handleChange(): void {
  if (!group.isMultiple.value) group.select(props.value);
}
</script>

<!-- With a description inside the label, aria-labelledby keeps the input's
     name to the title and aria-describedby reads the rest as its description. -->
<template>
  <label class="artui-option-group-option">
    <input
      :type="group.isMultiple.value ? 'checkbox' : 'radio'"
      :name="group.name.value"
      :value="props.value"
      :checked.attr="isChecked || undefined"
      :disabled="props.disabled"
      :required="group.isRequired.value"
      :aria-invalid="ariaInvalid"
      :aria-labelledby="props.description ? labelId : undefined"
      :aria-describedby="describedBy"
      v-bind="ALLOW_ATTRIBUTE_MISMATCH"
      @change="handleChange"
    />
    <span :id="labelId" class="artui-option-group-label"><slot /></span>
    <span
      v-if="props.description"
      :id="descriptionId"
      class="artui-option-group-description"
      v-bind="DESCRIPTION_MARK"
      >{{ props.description }}</span
    >
  </label>
</template>

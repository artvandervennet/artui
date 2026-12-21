<script lang="ts">
/**
 * One option of a RadioGroup: a native radio in its `<label>`, with the
 * default slot as its visible name and an optional description below it.
 * The whole label is clickable. `class` goes on the label.
 */
export type RadioGroupOptionProps = {
  /** Submitted with the form, and what `v-model` receives. Unique in the group. */
  value: string;
  /** Extra text below the name, read as the radio's description. */
  description?: string;
  /** Ids of more elements that describe this option. */
  'aria-describedby'?: string;
  disabled?: boolean;
};
</script>

<script setup lang="ts">
import { computed, useId } from 'vue';

import { useRequiredInject } from '../../../lib/vue/use-required-inject';
import { RADIO_GROUP_CONTEXT } from './radio-group.vue';

const props = defineProps<RadioGroupOptionProps>();
defineSlots<{ default: () => unknown }>();

// NOTE: Vue stores a declared prop under its camelCase name; see radio-group.vue.
const ariaProps = props as { ariaDescribedby?: string };
const group = useRequiredInject(RADIO_GROUP_CONTEXT, '[artui] <RadioGroupOption> must be rendered inside <RadioGroup>.');
const uid = useId();
const labelId = `${uid}-label`;
const descriptionId = `${uid}-description`;
const describedBy = computed(
  () => [props.description ? descriptionId : undefined, ariaProps.ariaDescribedby].filter(Boolean).join(' ') || undefined,
);
// NOTE: bound as an object because vue-tsc's strictTemplates rejects data-* attributes.
const DESCRIPTION_MARK = { 'data-artui-description': '' };
// The element writes aria-invalid after a failed submit, which may be before Vue hydrates.
// NOTE: `checked` is bound with `.attr`, the radio's default state: Vue
// hydration force-patches a bound `checked` property and would uncheck a
// radio the user chose before hydration. A new bound value reaches the live
// state through the host's `value`, which the element applies.
const ALLOW_STATE_MISMATCH = { 'data-allow-mismatch': 'attribute' };
</script>

<!-- With a description inside the label, aria-labelledby keeps the radio's
     name to the title and aria-describedby reads the rest as its description. -->
<template>
  <label class="artui-radio-group-option">
    <input
      type="radio"
      :name="group.name.value"
      :value="props.value"
      :checked.attr="group.selected.value === props.value || undefined"
      :disabled="props.disabled"
      :required="group.isRequired.value"
      :aria-invalid="group.isInvalid.value ? 'true' : 'false'"
      :aria-labelledby="props.description ? labelId : undefined"
      :aria-describedby="describedBy"
      v-bind="ALLOW_STATE_MISMATCH"
      @change="group.select(props.value)"
    />
    <span :id="labelId" class="artui-radio-group-label"><slot /></span>
    <span
      v-if="props.description"
      :id="descriptionId"
      class="artui-radio-group-description"
      v-bind="DESCRIPTION_MARK"
      >{{ props.description }}</span
    >
  </label>
</template>

<script lang="ts">
/**
 * Vue layer for `<artui-combobox>`: an editable text field with a list of
 * suggestions. It renders the label, the input, an optional clear button and
 * the listbox with its options, so the field is complete in the server HTML,
 * and turns the element's rules into vue-tsc errors: exactly one of label,
 * aria-label or aria-labelledby, a text input type and `{count}` in
 * `results-message`. Other attributes, `class` included, go to the `<input>`.
 *
 *   <Combobox v-model="city" label="City" name="city" filter>
 *     <ComboboxOption value="bru">Brussels</ComboboxOption>
 *   </Combobox>
 *
 * Load options as the user types with `@query-change`, and render the
 * results as ComboboxOption children.
 */
import type { InputHTMLAttributes } from 'vue';

import type { AccessibleText } from '../../../lib/a11y-types';

/** The input types a combobox can edit: text, not numbers, dates or files. */
export type ComboboxInputType = 'text' | 'search' | 'email' | 'url' | 'tel';

/** An announcement with `{count}` where the number of results goes. */
export type ResultsMessage = `${string}{count}${string}`;

type ComboboxNameProps =
  | { label: AccessibleText; 'aria-label'?: never; 'aria-labelledby'?: never }
  | { label?: never; 'aria-label': AccessibleText; 'aria-labelledby'?: never }
  | { label?: never; 'aria-label'?: never; 'aria-labelledby': string };

type ComboboxBaseProps = {
  /** The value of the accepted option (or the text, with `free-text`). Bind it with v-model. */
  modelValue?: string;
  defaultValue?: string;
  /** Whether the list is open. Bind it with `v-model:open`. */
  open?: boolean;
  /** The element hides the options that do not contain the text. Leave it off when you filter yourself. */
  filter?: boolean;
  /** Any text is a value. Without it, text that names no option is invalid. */
  freeText?: boolean;
  /** Options are loading: the list is busy and shows `loading-message` while it is empty. */
  loading?: boolean;
  /** Render a clear button after the input. */
  clearable?: boolean;
  /** Name of the clear button. Defaults to "Clear". */
  clearLabel?: AccessibleText;
  type?: ComboboxInputType;
  /**
   * Defaults to "off", so the browser's own autofill list does not cover the
   * suggestions. Typed as a string: Vue's autofill union, crossed with the
   * name rules, is too large for TypeScript.
   */
  autocomplete?: string;
  /** Id of the input. Defaults to a generated one. */
  id?: string;
  disabled?: boolean;
  /** Shown in the empty list while loading. Defaults to "Loading…". */
  loadingMessage?: AccessibleText;
  /** Shown and announced when nothing matches. Defaults to "No results.". */
  noResultsMessage?: AccessibleText;
  /** Announced when several options match. Defaults to "{count} results available.". */
  resultsMessage?: ResultsMessage;
  /** Announced when one option matches. Defaults to "1 result available.". */
  oneResultMessage?: AccessibleText;
  /** Validation message for text that names no option. Defaults to "Choose one of the suggestions.". */
  invalidMessage?: AccessibleText;
  /** Bind the value with v-model; the text follows the accepted option. */
  value?: never;
  /** The element owns the role. */
  role?: never;
  /** A native datalist would show next to the listbox. */
  list?: never;
};

type InputAttributes = Omit<InputHTMLAttributes, keyof ComboboxBaseProps | 'aria-label' | 'aria-labelledby'>;

export type ComboboxProps = ComboboxBaseProps & ComboboxNameProps;
</script>

<script setup lang="ts">
import { Fragment, useId, useSlots } from 'vue';

import '../combobox-element';
import ComboboxGroup from './combobox-group.vue';
import ComboboxOption from './combobox-option.vue';

import type { Slots, VNode } from 'vue';
import type { QueryChangeDetail, ValueChangeDetail } from '../combobox-element';

defineOptions({ inheritAttrs: false });

// The input attributes stay out of the runtime props, so they reach the
// <input> through $attrs; vue-tsc still checks them.
const props = withDefaults(defineProps<ComboboxProps & /* @vue-ignore */ InputAttributes>(), {
  clearLabel: 'Clear',
  type: 'text',
});
const emit = defineEmits<{
  'update:modelValue': [value: string];
  'update:open': [open: boolean];
  'query-change': [query: string];
}>();
const slots: Slots = useSlots();

const uid = useId();
const inputId = props.id ?? `${uid}-combobox`;
const labelId = `${uid}-label`;
const listboxId = `${uid}-listbox`;
// NOTE: Vue stores a declared prop under its camelCase name, while the type
// keeps the attribute name, so `props['aria-label']` is always undefined.
const nameProps = props as { ariaLabel?: string; ariaLabelledby?: string };
const autocomplete = props.autocomplete ?? 'off';

// The server HTML shows the text of the option the value names, so the
// field reads right before any script runs. Read once, in render, where
// calling the slot is allowed.
let initialText: string | undefined;
function readInitialText(): string | undefined {
  const value = props.modelValue ?? props.defaultValue;
  if (value === undefined) return undefined;
  initialText ??= findOptionLabel(slots.default?.(), value) ?? (props.freeText ? value : '');
  return initialText;
}

// NOTE: the text is bound as the `value` attribute (`^value`), not the
// property: Vue writes an input's value property while it hydrates, which
// would wipe what the user typed before the app hydrated.
function readInputBindings(attrs: Record<string, unknown>): Record<string, unknown> {
  const text = readInitialText();
  return { ...attrs, autocomplete, ...ALLOW_STATE_MISMATCH, ...(text ? { '^value': text } : {}) };
}

function handleValueChange(event: Event): void {
  emit('update:modelValue', (event as CustomEvent<ValueChangeDetail>).detail.value);
}

function handleQueryChange(event: Event): void {
  emit('query-change', (event as CustomEvent<QueryChangeDetail>).detail.query);
}

function handleOpenChange(event: Event): void {
  emit('update:open', (event as CustomEvent<{ open: boolean }>).detail.open);
}

function findOptionLabel(nodes: readonly VNode[] | undefined, value: string): string | undefined {
  for (const node of nodes ?? []) {
    const nodeProps = (node.props ?? {}) as { value?: string; label?: string };
    if (node.type === ComboboxOption && nodeProps.value === value) return nodeProps.label ?? readText(node);
    const children = node.type === ComboboxGroup ? getDefaultSlot(node)?.() : node.type === Fragment ? node.children : undefined;
    const nested = Array.isArray(children) ? findOptionLabel(children as VNode[], value) : undefined;
    if (nested !== undefined) return nested;
  }
  return undefined;
}

// The option's text when its slot holds only text; a rich option has `label`.
function readText(node: VNode): string | undefined {
  const content = getDefaultSlot(node)?.();
  const parts = Array.isArray(content) ? content : [content];
  const texts = parts.map((part) => {
    if (typeof part === 'string') return part;
    const children = (part as VNode | null)?.children;
    return typeof children === 'string' ? children : '';
  });
  return texts.join('').trim() || undefined;
}

function getDefaultSlot(node: VNode): (() => unknown) | undefined {
  const children = node.children;
  if (!children || typeof children !== 'object' || Array.isArray(children)) return undefined;
  return (children as Slots).default;
}

// The element writes the open, active, busy and filtered state; Vue would
// warn about the difference while it hydrates.
const ALLOW_STATE_MISMATCH = { 'data-allow-mismatch': 'attribute' };
</script>

<template>
  <component
    :is="'artui-combobox'"
    v-bind="ALLOW_STATE_MISMATCH"
    :value="props.modelValue ?? props.defaultValue"
    :open="props.open ? '' : undefined"
    :filter="props.filter ? '' : undefined"
    :free-text="props.freeText ? '' : undefined"
    :loading="props.loading ? '' : undefined"
    :loading-message="props.loadingMessage"
    :no-results-message="props.noResultsMessage"
    :results-message="props.resultsMessage"
    :one-result-message="props.oneResultMessage"
    :invalid-message="props.invalidMessage"
    @artui-value-change="handleValueChange"
    @artui-query-change="handleQueryChange"
    @artui-open-change="handleOpenChange"
  >
    <label v-if="props.label" :id="labelId" :for="inputId" class="artui-combobox-label">{{ props.label }}</label>
    <input
      v-bind="readInputBindings($attrs)"
      :id="inputId"
      :type="props.type"
      role="combobox"
      aria-autocomplete="list"
      aria-expanded="false"
      :aria-controls="listboxId"
      :aria-label="nameProps.ariaLabel"
      :aria-labelledby="nameProps.ariaLabelledby"
      :disabled="props.disabled"
    />
    <button v-if="props.clearable" type="button" tabindex="-1" :aria-label="props.clearLabel" :disabled="props.disabled">
      <svg
        aria-hidden="true"
        focusable="false"
        width="16"
        height="16"
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        stroke-width="1.75"
        stroke-linecap="round"
      >
        <path d="M4 4l8 8M12 4l-8 8" />
      </svg>
    </button>
    <div
      :id="listboxId"
      v-bind="{ popover: 'manual', ...ALLOW_STATE_MISMATCH }"
      role="listbox"
      :aria-label="nameProps.ariaLabel"
      :aria-labelledby="props.label ? labelId : nameProps.ariaLabelledby"
    >
      <slot />
    </div>
  </component>
</template>

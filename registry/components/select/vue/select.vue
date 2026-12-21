<script lang="ts">
/**
 * Vue layer for `<artui-select>`. It renders the native `<select>`,
 * `<option>` and `<optgroup>` markup, so the server HTML is a working
 * select, and keeps the accessible-name rules as vue-tsc errors.
 *
 * **Single mode** (default): a styled native `<select>`. Name it with
 * exactly one of `label` (a visible `<label>` above the select), `aria-label`
 * or `aria-labelledby`. `v-model` holds a string.
 *
 *   <Select v-model="country" label="Country">
 *     <SelectOption value="be">Belgium</SelectOption>
 *   </Select>
 *
 * **Multi mode** (`multiple`): a `<select multiple>` that the element turns
 * into a field with chips, a listbox, optional clear-all and announcements.
 * `v-model` holds the values in option order, `v-model:open` the listbox.
 *
 *   <Select v-model="countries" multiple>
 *     <SelectControl aria-label="Countries" show-clear-all />
 *     <SelectContent>
 *       <SelectGroup label="Benelux"><SelectOption value="be">Belgium</SelectOption></SelectGroup>
 *     </SelectContent>
 *   </Select>
 *
 * The `<select>` holds the selection. A bound value that the owner does not
 * update after `update:modelValue` is written back, as a controlled React
 * select does. `class` and other attributes go to the `<select>`.
 */
import type { InjectionKey, Ref } from 'vue';

import type { AccessibleText } from '../../../lib/a11y-types';

type SingleAccessibleName =
  | { label: AccessibleText; 'aria-label'?: never; 'aria-labelledby'?: never }
  | { label?: never; 'aria-label': AccessibleText; 'aria-labelledby'?: never }
  | { label?: never; 'aria-label'?: never; 'aria-labelledby': string };

/** What Vue checks at runtime; the mode rules narrow each type for vue-tsc. */
type SelectRuntimeProps = {
  multiple?: boolean;
  modelValue?: string | readonly string[];
  defaultValue?: string | readonly string[];
  open?: boolean;
  name?: string;
  disabled?: boolean;
  /** Single mode: visible label text. A prop, so it never reaches the <select> as an attribute. */
  label?: string;
};

type SelectSingleRules = SingleAccessibleName & { modelValue?: string; defaultValue?: string; open?: never };

type SelectMultiRules = {
  modelValue?: readonly string[];
  defaultValue?: readonly string[];
  /** Whether the listbox is open. Bind with `v-model:open`. */
  open?: boolean;
  // Multi mode is named by SelectControl.
  label?: never;
  'aria-label'?: never;
  'aria-labelledby'?: never;
};

// `multiple` stays outside the conditional type so vue-tsc can infer `M` from it.
type SelectModeRules<M extends boolean> = { multiple?: M } & (M extends true ? SelectMultiRules : SelectSingleRules);

export type SelectValue<M extends boolean> = M extends true ? string[] : string;
export type SelectProps<M extends boolean> = SelectRuntimeProps & SelectModeRules<M>;

/** The values the options render as `selected`. Select provides it, SelectOption reads it. */
export const SELECT_SELECTION: InjectionKey<Readonly<Ref<readonly string[]>>> = Symbol('artui-select-selection');
</script>

<script setup lang="ts" generic="M extends boolean = false">
import { Fragment, camelize, computed, h, nextTick, provide, useAttrs, useId, useSlots } from 'vue';

import { LABEL_SLOT_NAME, LABEL_TOKEN } from '../select-element';
import SelectContent from './select-content.vue';
import SelectControl from './select-control.vue';

import type { FunctionalComponent, Slots, VNode, VNodeArrayChildren, VNodeChild } from 'vue';

/** SelectControl's props, read from its vnode. */
interface ControlFields {
  class?: unknown;
  ariaLabel?: string;
  ariaLabelledby?: string;
  placeholder?: string;
  removeLabel?: (label: string) => string;
  showClearAll?: boolean | '';
  clearAllLabel?: string;
}

defineOptions({ inheritAttrs: false });

// The mode rules are typed for vue-tsc only: the runtime part keeps
// `multiple` and `open` Boolean, so a bare `multiple` attribute is true.
const props = defineProps<SelectRuntimeProps & /* @vue-ignore */ SelectModeRules<M>>();
const emit = defineEmits<{ 'update:modelValue': [value: SelectValue<M>]; 'update:open': [open: boolean] }>();
const slots: Slots = useSlots();
const attrs = useAttrs();

const generatedId = `${useId()}-select`;
// React reads defaultValue once, when the select mounts.
const initialValue = props.defaultValue;
provide(
  SELECT_SELECTION,
  computed(() => toValues(props.modelValue ?? initialValue)),
);

const RenderNodes: FunctionalComponent<{ nodes: VNodeChild }> = (nodeProps) => nodeProps.nodes;

// The visible <label>, inside the host, which stacks it above the select.
// A render function rather than `<label v-if>`: Vue writes the placeholder of
// a false v-if as `<!--v-if-->` in development builds only, so the server
// HTML would differ between builds. The text comes in as a prop, so the label
// redraws with every render of the Select. The slot attribute is what the
// element would give a hand-written label, so hydration matches.
const VisibleLabel: FunctionalComponent<{ text: (() => unknown) | undefined; for: string | undefined }> = (
  labelProps,
) =>
  labelProps.text
    ? h(
        'label',
        { for: labelProps.for, slot: LABEL_SLOT_NAME, class: 'artui-select-label' },
        labelProps.text() as string | VNode | VNodeArrayChildren,
      )
    : null;

// NOTE: like React's findPart, multi mode reads SelectControl and
// SelectContent from the slot instead of rendering them, because the
// <label>, the host attributes and the <select> name all come before the
// options in the server HTML. The slot is called in render, where Vue
// tracks what it reads, so each read below calls it again.
function readPart(part: unknown): VNode | undefined {
  return findPart(slots.default?.(), part);
}

// Single mode: the label prop. Multi mode: SelectControl's slot.
function readLabel(): (() => unknown) | undefined {
  if (props.multiple) return getDefaultSlot(readPart(SelectControl));
  const label = props.label;
  return label ? () => label : undefined;
}

// An id given to the Select goes to the <select>, so the label points at it.
// A single select without a label keeps the id it was given, or none.
function readSelectId(): string | undefined {
  const given = typeof attrs.id === 'string' ? attrs.id : undefined;
  return given ?? (props.multiple || props.label ? generatedId : undefined);
}

function readControl(): ControlFields | undefined {
  const control = readPart(SelectControl);
  if (!control) return undefined;
  return Object.fromEntries(Object.entries(control.props ?? {}).map(([key, value]) => [camelize(key), value]));
}

function readOptions(): VNodeChild | undefined {
  return getDefaultSlot(readPart(SelectContent))?.() as VNodeChild | undefined;
}

// The React layer's host attributes. `data-value` mirrors the bound value so
// that a change to it is a mutation the element redraws on; the element
// itself reads the <select>.
function readHostAttributes(): Record<string, unknown> {
  const control = readControl();
  return {
    class: control?.class,
    open: props.open ? '' : undefined,
    'data-open': props.open ? '' : undefined,
    'data-value': props.modelValue === undefined ? undefined : JSON.stringify(props.modelValue),
    placeholder: control?.placeholder,
    'show-clear-all': control?.showClearAll === true || control?.showClearAll === '' ? '' : undefined,
    'clear-all-label': control?.clearAllLabel,
    'remove-label': control?.removeLabel?.(LABEL_TOKEN),
  };
}

function readSelectName(): Record<string, string | undefined> {
  const control = readControl();
  return { 'aria-label': control?.ariaLabel, 'aria-labelledby': control?.ariaLabelledby };
}

function handleChange(event: Event): void {
  const select = event.currentTarget as HTMLSelectElement;
  const bound = props.modelValue;
  const value = props.multiple ? Array.from(select.selectedOptions, (option) => option.value) : select.value;
  // The change restoreBoundValue dispatches: the owner already has this value.
  if (bound !== undefined && isSameSelection(value, bound)) return;
  emit('update:modelValue', value as SelectValue<M>);
  if (bound !== undefined) void nextTick(() => restoreBoundValue(select));
}

// Runs once the owner has had its say. The element reads option.selected
// right after the change to announce it, so the value can't be put back
// before then.
function restoreBoundValue(select: HTMLSelectElement): void {
  const bound = props.modelValue;
  if (bound === undefined) return;
  const values = toValues(bound);
  if (isSameSelection(Array.from(select.selectedOptions, (option) => option.value), values)) return;
  for (const option of Array.from(select.options)) option.selected = values.includes(option.value);
  // How script that sets option.selected tells the element to redraw; a
  // single select has nothing drawn to redraw.
  if (props.multiple) select.dispatchEvent(new Event('change', { bubbles: true }));
}

function handleOpenChange(event: Event): void {
  emit('update:open', (event as CustomEvent<{ open: boolean }>).detail.open);
}

function findPart(nodes: readonly VNode[] | undefined, part: unknown): VNode | undefined {
  for (const node of nodes ?? []) {
    if (node.type === part) return node;
    const nested = node.type === Fragment && Array.isArray(node.children) ? findPart(node.children as VNode[], part) : undefined;
    if (nested) return nested;
  }
  return undefined;
}

function getDefaultSlot(node: VNode | undefined): (() => unknown) | undefined {
  const children = node?.children;
  if (!children || typeof children !== 'object' || Array.isArray(children)) return undefined;
  return (children as Slots).default;
}

function toValues(value: string | readonly string[] | undefined): readonly string[] {
  if (value === undefined) return [];
  return typeof value === 'string' ? [value] : value;
}

function isSameSelection(a: string | readonly string[], b: string | readonly string[]): boolean {
  const left = toValues(a);
  const right = toValues(b);
  return left.length === right.length && left.every((value) => right.includes(value));
}
</script>

<template>
  <component :is="'artui-select'" v-if="!props.multiple">
    <VisibleLabel :text="readLabel()" :for="readSelectId()" />
    <select v-bind="$attrs" :id="readSelectId()" :name="props.name" :disabled="props.disabled" @change="handleChange">
      <slot />
    </select>
  </component>
  <component :is="'artui-select'" v-else v-bind="readHostAttributes()" @artui-open-change="handleOpenChange">
    <VisibleLabel :text="readLabel()" :for="readSelectId()" />
    <select
      v-bind="{ ...$attrs, ...readSelectName() }"
      :id="readSelectId()"
      multiple
      :name="props.name"
      :disabled="props.disabled"
      @change="handleChange"
    >
      <RenderNodes :nodes="readOptions()" />
    </select>
  </component>
</template>

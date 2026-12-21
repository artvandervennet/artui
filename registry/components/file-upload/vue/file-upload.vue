<script lang="ts">
/**
 * Vue layer for `<artui-file-upload>`. It renders the label, hint, error
 * message, file input and file list inside the element, so the server HTML
 * is a labelled file input that submits without script, and turns the
 * element's rules into vue-tsc errors: exactly one of label, aria-label or
 * aria-labelledby, an `accept` token that is not an extension or MIME type,
 * and `max-files` without `multiple`. `class` goes to the host; other
 * attributes go to the `<input>`.
 *
 *   <FileUpload v-model="files" label="Documents" name="docs" accept=".pdf" multiple :max-files="3" />
 */
import type { InputHTMLAttributes } from 'vue';

import type { AccessibleText } from '../../../lib/a11y-types';
import type { FileUploadMessage } from '../file-upload-element';
import type { FileUploadCountProps } from '../file-upload-types';

type FileUploadNameProps =
  | { label: AccessibleText; 'aria-label'?: never; 'aria-labelledby'?: never }
  | { label?: never; 'aria-label': AccessibleText; 'aria-labelledby'?: never }
  | { label?: never; 'aria-label'?: never; 'aria-labelledby': string };

type FileUploadBaseProps = {
  /** The files the input holds. Bind them with v-model; set [] to clear the field. */
  modelValue?: File[];
  /** The largest file, in bytes. Larger files are listed as refused. */
  maxSize?: number;
  /** Lets the whole field take files dropped on it, as well as the picker. */
  dropArea?: boolean;
  /** Help text above the input, read as its description. Say the types and limits here. */
  hint?: string;
  /** An error from the app, such as a failed upload. Wins over the field's own messages. */
  error?: string;
  /** BCP-47 tag the sizes and the list of types are written in. Defaults to the page language. */
  locale?: string;
  /** The field's texts, translated. {name}, {size}, {max}, {types} and {count} are filled in. */
  messages?: Partial<Record<FileUploadMessage, string>>;
  /** Id of the input. Defaults to a generated one. */
  id?: string;
  disabled?: boolean;
  'aria-describedby'?: string;
  /** The input is a file input. */
  type?: never;
  /** Bind the files with v-model; only the person can set a file input's value. */
  value?: never;
  /** Pass error instead. */
  'aria-invalid'?: never;
  /**
   * A file input has nothing to fill in.
   * NOTE: a prop of its own: Vue's union of autofill tokens, crossed with
   * the name union, is more than vue-tsc can represent (TS2590).
   */
  autocomplete?: never;
};

type InputAttributes = Omit<
  InputHTMLAttributes,
  keyof FileUploadBaseProps | 'aria-label' | 'aria-labelledby' | 'accept' | 'multiple'
>;
</script>

<script setup lang="ts" generic="const Accept extends string">
import { computed, onMounted, useAttrs, useId, useTemplateRef, watch } from 'vue';

import { FILE_UPLOAD_MESSAGE_ATTRIBUTES } from '../file-upload-element';

import type { ArtuiFileUploadElement, FileUploadChangeDetail } from '../file-upload-element';
import type { FileUploadAccept } from '../file-upload-types';

defineOptions({ inheritAttrs: false });

// The input attributes stay out of the runtime props, so they reach the
// <input> through $attrs; vue-tsc still checks them.
// NOTE: Vue turns a missing boolean prop into false; the undefined defaults
// keep a field without v-model uncontrolled.
const props = withDefaults(
  defineProps<
    FileUploadBaseProps &
      FileUploadNameProps &
      FileUploadCountProps & {
        /** File types the picker offers and the field keeps: extensions with their dot (".pdf") or MIME types ("image/*"). */
        accept?: FileUploadAccept<Accept>;
      } & /* @vue-ignore */ InputAttributes
  >(),
  { modelValue: undefined, disabled: undefined, multiple: undefined, dropArea: undefined },
);
const emit = defineEmits<{ 'update:modelValue': [files: File[]] }>();

const attrs = useAttrs();
const uid = useId();
const inputId = computed(() => props.id ?? `${uid}-input`);
const hintId = `${uid}-hint`;
const errorId = `${uid}-error`;
// NOTE: Vue stores a declared prop under its camelCase name, while the type
// keeps the attribute name, so `props['aria-label']` is always undefined.
const nameProps = props as { ariaLabel?: string; ariaLabelledby?: string; ariaDescribedby?: string };
const errorText = computed(() => (props.error?.trim() ? props.error : undefined));
const inputAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});

const hostAttributes = computed(() => {
  const attributes: Record<string, unknown> = {
    class: attrs.class,
    'drop-area': props.dropArea ? '' : undefined,
    'max-size': props.maxSize,
    'max-files': props.maxFiles,
    locale: props.locale,
    error: errorText.value,
  };
  for (const [key, attribute] of Object.entries(FILE_UPLOAD_MESSAGE_ATTRIBUTES)) {
    attributes[attribute] = props.messages?.[key as FileUploadMessage];
  }
  return attributes;
});

const describedBy = computed(
  () =>
    [nameProps.ariaDescribedby, props.hint ? hintId : null, errorText.value ? errorId : null]
      .filter(Boolean)
      .join(' ') || undefined,
);

const host = useTemplateRef<ArtuiFileUploadElement>('host');

// The model reaches the input through the host's `files`, which checks the
// files as a choice does. Files the host already holds are left alone.
watch(
  () => props.modelValue,
  (files) => {
    const element = host.value;
    if (!element || files === undefined || isSameFiles(files, element.files)) return;
    element.files = files;
  },
);

// Files chosen before the app hydrated stay on the input; tell the parent.
onMounted(() => {
  const element = host.value;
  if (element && props.modelValue !== undefined && !isSameFiles(props.modelValue, element.files)) {
    emit('update:modelValue', element.files);
  }
});

function handleChange(event: Event): void {
  emit('update:modelValue', (event as CustomEvent<FileUploadChangeDetail>).detail.files);
}

function isSameFiles(a: readonly File[], b: readonly File[]): boolean {
  return a.length === b.length && a.every((file, index) => file === b[index]);
}

// NOTE: bound as objects because vue-tsc's strictTemplates rejects data-*
// attributes, and a consumer's vue-tsc checks this file with their options.
const HINT_MARK = { 'data-artui-hint': '' };
// The error message goes before the input, so it is read on the way to the
// field, not after it.
const ERROR_MARK = { 'data-artui-error-message': '' };
// The element fills the list and writes aria-describedby and aria-invalid,
// which can happen before hydration.
const LIST_MARK = { 'data-artui-file-list': '', 'data-allow-mismatch': 'children,attribute' };
const ALLOW_STATE_MISMATCH = { 'data-allow-mismatch': 'attribute' };
</script>

<template>
  <component :is="'artui-file-upload'" ref="host" v-bind="hostAttributes" @artui-change="handleChange">
    <label v-if="props.label" :for="inputId">{{ props.label }}</label>
    <p v-if="props.hint" :id="hintId" v-bind="HINT_MARK">{{ props.hint }}</p>
    <p :id="errorId" v-bind="ERROR_MARK">{{ errorText }}</p>
    <input
      v-bind="{ ...inputAttrs, ...ALLOW_STATE_MISMATCH }"
      :id="inputId"
      type="file"
      :accept="props.accept"
      :multiple="props.multiple"
      :disabled="props.disabled"
      :aria-label="nameProps.ariaLabel"
      :aria-labelledby="nameProps.ariaLabelledby"
      :aria-describedby="describedBy"
      :aria-invalid="errorText ? 'true' : 'false'"
    />
    <ul hidden v-bind="LIST_MARK"></ul>
  </component>
</template>

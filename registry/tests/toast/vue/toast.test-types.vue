<!--
  Type-only test file, checked by `pnpm typecheck:vue` (vue-tsc). Every line
  marked @ts-expect-error or @vue-expect-error MUST be an error: if vue-tsc
  stops flagging one, the directive is unused and the check fails. Each one
  differs from a valid use above it in one thing only, so the error comes
  from the rule.
-->
<script setup lang="ts">
import { toast } from '../../../components/toast/toast-element';
import Toaster from '../../../components/toast/vue/toaster.vue';

const noop = (): void => {};

function showValidToasts(): void {
  toast.success('Saved.');
  toast.error('Upload failed.', { duration: null, action: { label: 'Retry', onAction: noop } });
  toast.show({ title: 'Notification', description: 'Something happened.', type: 'info', duration: 5000 });
  toast.warning('Low disk space.');
  toast.info('New message received.');
}

function showInvalidTitles(): void {
  // @ts-expect-error empty title is not AccessibleText
  toast.show({ title: '' });
  // @ts-expect-error whitespace title is not AccessibleText
  toast.show({ title: ' ' });
  // @ts-expect-error "image" is a placeholder value, not AccessibleText
  toast.show({ title: 'image' });
  // @ts-expect-error "Image" is a placeholder value, not AccessibleText
  toast.show({ title: 'Image' });
  // @ts-expect-error missing title property
  toast.show({ type: 'info' });
  // @ts-expect-error unknown type "danger"
  toast.show({ title: 'Alert', type: 'danger' });
  // @ts-expect-error empty action label
  toast.show({ title: 'Alert', action: { label: '', onAction: noop } });
  // @ts-expect-error whitespace action label
  toast.show({ title: 'Alert', action: { label: ' ', onAction: noop } });
  // @ts-expect-error empty title on shortcut
  toast.success('');
}

function showInvalidActions(): void {
  // @ts-expect-error action missing label
  toast.show({ title: 'Done.', action: { onAction: noop } });
  // @ts-expect-error action missing onAction
  toast.show({ title: 'Done.', action: { label: 'Undo' } });
}
</script>

<template>
  <!-- The toaster with and without its attributes. -->
  <Toaster />
  <Toaster position="bottom-right" :max-visible="3" :default-duration="null" />
  <Toaster :default-duration="8000" />

  <!-- @vue-expect-error position is one of the six corners and edges -->
  <Toaster position="middle" />

  <!-- @vue-expect-error max-visible is a number: bind it -->
  <Toaster max-visible="3" />

  <!-- @vue-expect-error default-duration is a number, or null to keep toasts -->
  <Toaster :default-duration="'none'" />

  <!-- The toast API in template handlers: fine. -->
  <button type="button" @click="toast.success('Saved.')">Save</button>
  <button type="button" @click="toast.show({ title: 'Alert', action: { label: 'Undo', onAction: noop } })">Show</button>

  <!-- @vue-expect-error an empty title is rejected in a template handler too -->
  <button type="button" @click="toast.success('')">Save</button>

  <!-- @vue-expect-error a placeholder title is rejected in a template handler too -->
  <button type="button" @click="toast.show({ title: 'image' })">Show</button>

  <!-- @vue-expect-error a placeholder action label is rejected in a template handler too -->
  <button type="button" @click="toast.show({ title: 'Alert', action: { label: ' ', onAction: noop } })">Show</button>

  <button type="button" @click="showValidToasts">Valid</button>
  <button type="button" @click="showInvalidTitles">Invalid titles</button>
  <button type="button" @click="showInvalidActions">Invalid actions</button>
</template>

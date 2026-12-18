<script lang="ts">
/**
 * Vue layer for `<artui-toaster>`: renders the page's one toaster with these
 * props as attributes, so it is in the server HTML and its live regions are
 * listening before the first toast. Mount one, next to the app's root view.
 * Show toasts with the `toast` API from any script, template handler, store
 * or router guard:
 *
 *   <Toaster position="bottom-right" :max-visible="3" />
 *
 *   import { toast } from '../toast-element';
 *   toast.success('Profile saved.');
 *
 * vue-tsc rejects a position outside the six corners and edges, and a
 * `maxVisible` or `defaultDuration` that is not a number. The `toast` API's
 * own types reject an empty or placeholder title or action label, in
 * `<script>` and in template expressions alike.
 */
import type { ToastPosition } from '../toast-element';

export type ToasterProps = {
  /** Most toasts shown at once; the oldest one makes way. Rendered as `max-visible`. */
  maxVisible?: number;
  /** Milliseconds before a toast that sets no duration goes; null keeps it. Rendered as `default-duration`. */
  defaultDuration?: number | null;
  /** Where the stack sits. Without it, top on the inline-end side. */
  position?: ToastPosition;
};
</script>

<script setup lang="ts">
import '../toast-element';
import { toDefaultDurationAttribute, toMaxVisibleAttribute } from '../toast-rules';

const props = defineProps<ToasterProps>();
</script>

<template>
  <component
    :is="'artui-toaster'"
    :position="props.position"
    :max-visible="toMaxVisibleAttribute(props.maxVisible)"
    :default-duration="toDefaultDurationAttribute(props.defaultDuration)"
  />
</template>

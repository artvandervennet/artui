<script lang="ts">
/**
 * Vue layer for `<artui-error-summary>`. It renders the heading and the list,
 * with a link per error passed in, so the server HTML holds them, and makes
 * a missing or placeholder heading a vue-tsc error. Render it at the top of
 * the form; after a failed submit the element fills the list itself. `class`
 * goes on the host.
 *
 *   <ErrorSummary heading="There is a problem" :errors="serverErrors" />
 */
import type { AccessibleText } from '../../../lib/a11y-types';

export type ErrorSummaryHeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

/** One error from a server check: `#` and the id of the field's control, and the message shown next to it. */
export interface ErrorSummaryError {
  href: `#${string}`;
  message: string;
}

export type ErrorSummaryProps<T extends string = string> = {
  /** What happened, such as "There is a problem". Required, and not "" or a placeholder word. */
  heading: AccessibleText<T>;
  /** The heading's level. Default 2. */
  headingLevel?: ErrorSummaryHeadingLevel;
  /** Id of the form whose errors it lists, when it is not inside that form. */
  for?: string;
  /** Errors your server found. Without them the summary lists the form's errors after a failed submit. */
  errors?: readonly ErrorSummaryError[];
};
</script>

<script setup lang="ts" generic="const T extends string">
import '../error-summary-element';

const props = withDefaults(defineProps<ErrorSummaryProps<T>>(), { headingLevel: 2, for: undefined, errors: () => [] });
</script>

<template>
  <component :is="'artui-error-summary'" :for="props.for">
    <component :is="`h${props.headingLevel}`">{{ props.heading }}</component>
    <ul>
      <li v-for="(error, index) in props.errors" :key="`${index}${error.href}`">
        <a :href="error.href">{{ error.message }}</a>
      </li>
    </ul>
  </component>
</template>

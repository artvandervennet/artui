<!--
  Type-only test file, checked by `pnpm typecheck:vue` (vue-tsc). Every line
  marked @vue-expect-error MUST be an error: if vue-tsc stops flagging one,
  the directive is unused and the check fails. Each one differs from a valid
  use above it in one thing only, so the error comes from the rule.
-->
<script setup lang="ts">
import ErrorSummary from '../../../components/error-summary/vue/error-summary.vue';

import type { ErrorSummaryError } from '../../../components/error-summary/vue/error-summary.vue';

const serverErrors: ErrorSummaryError[] = [{ href: '#email', message: 'Enter your email address' }];
</script>

<template>
  <ErrorSummary heading="There is a problem" />
  <ErrorSummary heading="Er is een probleem" :heading-level="1" for="signup" class="errors" />
  <ErrorSummary heading="There is a problem" :errors="serverErrors" />

  <!-- @vue-expect-error a heading is required -->
  <ErrorSummary />

  <!-- @vue-expect-error an empty heading says nothing -->
  <ErrorSummary heading="" />

  <!-- @vue-expect-error there is no h7 -->
  <ErrorSummary heading="There is a problem" :heading-level="7" />

  <!-- @vue-expect-error a link goes to an id on this page: # first -->
  <ErrorSummary heading="There is a problem" :errors="[{ href: 'email', message: 'Enter your email address' }]" />
</template>

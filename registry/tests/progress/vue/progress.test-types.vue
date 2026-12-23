<!--
  Type-only test file, checked by `pnpm typecheck:vue` (vue-tsc). Every line
  marked @vue-expect-error MUST be an error: if vue-tsc stops flagging one,
  the directive is unused and the check fails. Each one differs from a valid
  use above it in one thing only, so the error comes from the rule.
-->
<script setup lang="ts">
import { ref } from 'vue';

import Progress from '../../../components/progress/vue/progress.vue';

const done = ref<number | null>(3);
</script>

<template>
  <!-- label, aria-label, aria-labelledby -->
  <Progress label="Uploading files" :value="done" :max="8" />
  <Progress aria-label="Loading results" />
  <Progress aria-labelledby="export-heading" :value="0.4" />

  <!-- the value text, the region and the message -->
  <Progress label="Uploading files" :value="done" :max="8" :value-text="`${done} of 8 files`" />
  <Progress label="Loading results" region="results" complete-message="{label}: klaar" />

  <!-- progress attributes -->
  <Progress id="upload" label="Uploading files" :value="done" :max="8" class="wide" aria-describedby="upload-hint" />

  <!-- @vue-expect-error no name: needs label, aria-label or aria-labelledby -->
  <Progress :value="done" :max="8" />

  <!-- @vue-expect-error label and aria-label are mutually exclusive -->
  <Progress label="Uploading files" aria-label="Uploading files" />

  <!-- @vue-expect-error aria-label and aria-labelledby are mutually exclusive -->
  <Progress aria-label="Uploading files" aria-labelledby="upload-heading" />

  <!-- @vue-expect-error aria-valuetext comes from value-text -->
  <Progress label="Uploading files" :value="done" :max="8" aria-valuetext="3 of 8 files" />

  <!-- @vue-expect-error the browser reads the value from value -->
  <Progress label="Uploading files" :value="done" :max="8" aria-valuenow="3" />

  <!-- @vue-expect-error value is a number, not a string -->
  <Progress label="Uploading files" value="3" :max="8" />
</template>

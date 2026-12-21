<!--
  Type-only test file, checked by `pnpm typecheck:vue` (vue-tsc). Every line
  marked @vue-expect-error MUST be an error: if vue-tsc stops flagging one,
  the directive is unused and the check fails. Each one differs from a valid
  use above it in one thing only, so the error comes from the rule.
-->
<script setup lang="ts">
import { ref } from 'vue';

import Button from '../../../components/button/vue/button.vue';

const saving = ref(false);
const noop = (): void => {};
</script>

<template>
  <!-- label, aria-label, aria-labelledby -->
  <Button label="Save" />
  <Button aria-label="Delete list"><template #icon><svg /></template></Button>
  <Button aria-labelledby="delete-label"><template #icon><svg /></template></Button>

  <!-- types, pending with a translated message, disabled, button attributes -->
  <Button label="Save" type="submit" :pending="saving" pending-label="Bezig met bewaren" />
  <Button label="Save" disabled focusable-when-disabled aria-describedby="why" />
  <Button label="Save" class="primary" name="intent" value="save" @click="noop" />

  <!-- @vue-expect-error no name: needs label, aria-label or aria-labelledby -->
  <Button />

  <!-- @vue-expect-error label and aria-label are mutually exclusive -->
  <Button label="Save" aria-label="Save the list" />

  <!-- @vue-expect-error aria-label and aria-labelledby are mutually exclusive -->
  <Button aria-label="Delete list" aria-labelledby="delete-label" />

  <!-- @vue-expect-error an empty label says nothing -->
  <Button label="" />

  <!-- @vue-expect-error "Click here" says nothing about what it does -->
  <Button label="Click here" />

  <!-- @vue-expect-error "icon" is a placeholder, not a name -->
  <Button aria-label="icon" />

  <!-- @vue-expect-error pending and focusable-when-disabled own aria-disabled -->
  <Button label="Save" aria-disabled="true" />

  <!-- @vue-expect-error a toggle button is <Toggle> -->
  <Button label="Bold" aria-pressed="false" />

  <!-- @vue-expect-error only button, submit and reset are types -->
  <Button label="Save" type="menu" />
</template>

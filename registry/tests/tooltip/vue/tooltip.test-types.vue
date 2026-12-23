<!--
  Type-only test file, checked by `pnpm typecheck:vue` (vue-tsc). Every line
  marked @vue-expect-error MUST be an error: if vue-tsc stops flagging one,
  the directive is unused and the check fails. Each one differs from a valid
  use above it in one thing only, so the error comes from the rule.
-->
<script setup lang="ts">
import Tooltip from '../../../components/tooltip/vue/tooltip.vue';
</script>

<template>
  <!-- names an icon button, describes a named one -->
  <Tooltip kind="label" text="Bold">
    <button type="button"><svg aria-hidden="true" /></button>
  </Tooltip>
  <Tooltip id="save-tip" kind="description" text="Saves a draft" class="tip">
    <button type="button">Save</button>
  </Tooltip>

  <!-- @vue-expect-error the kind is a required choice -->
  <Tooltip text="Bold">
    <button type="button" />
  </Tooltip>

  <!-- @vue-expect-error "name" is not a kind -->
  <Tooltip kind="name" text="Bold">
    <button type="button" />
  </Tooltip>

  <!-- @vue-expect-error the text is required -->
  <Tooltip kind="label">
    <button type="button" />
  </Tooltip>

  <!-- @vue-expect-error an empty text says nothing -->
  <Tooltip kind="label" text="">
    <button type="button" />
  </Tooltip>

  <!-- @vue-expect-error a placeholder text says nothing -->
  <Tooltip kind="label" text="icon">
    <button type="button" />
  </Tooltip>
</template>

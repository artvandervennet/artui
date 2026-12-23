<!--
  Type-only test file, checked by `pnpm typecheck:vue` (vue-tsc). Every line
  marked @vue-expect-error MUST be an error: if vue-tsc stops flagging one,
  the directive is unused and the check fails. Each one differs from a valid
  use above it in one thing only, so the error comes from the rule.
-->
<script setup lang="ts">
import SkipLink from '../../../components/skip-link/vue/skip-link.vue';
</script>

<template>
  <SkipLink href="#main" label="Skip to main content" />
  <SkipLink href="#zoeken" label="Naar zoeken" class="skip" />

  <!-- @vue-expect-error a skip link leads to a part of this page: href is a fragment -->
  <SkipLink href="/main" label="Skip to main content" />

  <!-- @vue-expect-error "#" leads nowhere -->
  <SkipLink href="#" label="Skip to main content" />

  <!-- @vue-expect-error href is required -->
  <SkipLink label="Skip to main content" />

  <!-- @vue-expect-error a link needs text -->
  <SkipLink href="#main" />

  <!-- @vue-expect-error an empty label says nothing -->
  <SkipLink href="#main" label="" />

  <!-- @vue-expect-error "Skip" does not say where it leads -->
  <SkipLink href="#main" label="Skip" />
</template>

<!--
  Type-only test file, checked by `pnpm typecheck:vue` (vue-tsc). Every line
  marked @vue-expect-error MUST be an error: if vue-tsc stops flagging one,
  the directive is unused and the check fails. Each one differs from a valid
  use above it in one thing only, so the error comes from the rule.
-->
<script setup lang="ts">
import Image from '../../../components/image/vue/image.vue';
</script>

<template>
  <!-- Real alt text: fine. -->
  <Image src="/x.jpg" alt="Engineering team photo from May 2026" />

  <!-- Explicit decorative opt-out: fine. -->
  <Image src="/x.jpg" decorative />

  <!-- Other img attributes: fine. -->
  <Image src="/x.jpg" alt="Engineering team photo" width="800" height="450" loading="eager" />

  <!-- @vue-expect-error placeholder alt text is rejected at compile time -->
  <Image src="/x.jpg" alt="image" />

  <!-- @vue-expect-error placeholder alt text is rejected in any letter case -->
  <Image src="/x.jpg" alt="Photo" />

  <!-- @vue-expect-error a bound placeholder literal is rejected too -->
  <Image src="/x.jpg" :alt="'picture'" />

  <!-- @vue-expect-error empty alt without `decorative` is ambiguous -->
  <Image src="/x.jpg" alt="" />

  <!-- @vue-expect-error alt is required when not decorative -->
  <Image src="/x.jpg" />

  <!-- @vue-expect-error alt and decorative are mutually exclusive -->
  <Image src="/x.jpg" alt="Engineering team photo from May 2026" decorative />

  <!-- @vue-expect-error the role is the layer's: presentation when decorative, none otherwise -->
  <Image src="/x.jpg" alt="Engineering team photo from May 2026" role="img" />
</template>

<!--
  Type-only test file, checked by `pnpm typecheck:vue` (vue-tsc). Every line
  marked @vue-expect-error MUST be an error: if vue-tsc stops flagging one,
  the directive is unused and the check fails. Each one differs from a valid
  use above it in one thing only, so the error comes from the rule.
-->
<script setup lang="ts">
import { ref } from 'vue';

import Disclosure from '../../../components/disclosure/vue/disclosure.vue';

const isOpen = ref(false);
</script>

<template>
  <Disclosure summary="Show filters">Colour and size</Disclosure>
  <Disclosure summary="Show more" open-summary="Show less" default-open>Rest of the text</Disclosure>
  <Disclosure v-model:open="isOpen" summary="Show filters">Colour and size</Disclosure>
  <Disclosure summary="Show filters" :open="true" @update:open="(open: boolean) => open">Colour and size</Disclosure>
  <Disclosure summary="Shipping" name="faq">Two days</Disclosure>
  <Disclosure summary="Filters" :heading-level="3" class="filters">Colour and size</Disclosure>
  <Disclosure>
    <template #summary><img src="/ana.png" alt="" /> Ana</template>
    <template #open-summary>Ana, open</template>
    Lists Ana shares
  </Disclosure>

  <!-- @vue-expect-error h1 is the page title, not a section toggle -->
  <Disclosure summary="Filters" :heading-level="1">Colour and size</Disclosure>

  <!-- @vue-expect-error there is no h7 -->
  <Disclosure summary="Filters" :heading-level="7">Colour and size</Disclosure>

  <!-- @vue-expect-error a name group needs <details>, which the heading shape is not -->
  <Disclosure summary="Filters" :heading-level="3" name="faq">Colour and size</Disclosure>

  <!-- @vue-expect-error open is a boolean -->
  <Disclosure summary="Show filters" open="yes">Colour and size</Disclosure>

  <!-- @vue-expect-error update:open receives the new state -->
  <Disclosure summary="Show filters" @update:open="(open: string) => open">Colour and size</Disclosure>
</template>

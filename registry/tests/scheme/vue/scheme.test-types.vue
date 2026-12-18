<!--
  Type-only test file, checked by `pnpm typecheck:vue` (vue-tsc). Every line
  marked @vue-expect-error MUST be an error: if vue-tsc stops flagging one,
  the directive is unused and the check fails. Each one differs from a valid
  use above it in one thing only, so the error comes from the rule.
-->
<script setup lang="ts">
import Scheme from '../../../components/scheme/vue/scheme.vue';
import SchemeChoice from '../../../components/scheme/vue/scheme-choice.vue';

import type { SchemeValue } from '../../../components/scheme/scheme-script';

const handleScheme = (scheme: SchemeValue): SchemeValue => scheme;
</script>

<template>
  <Scheme />
  <Scheme remember storage-key="site-scheme" attribute="data-mode" @scheme-change="handleScheme" />
  <Scheme button-label="Kleurschema: {scheme}. Kies {next}." auto-label="Systeem" light-label="Licht" dark-label="Donker" />
  <SchemeChoice legend="Colour scheme" />
  <SchemeChoice legend="Kleurschema" auto-label="Systeem" remember @scheme-change="handleScheme" />

  <!-- @vue-expect-error button-label must say which scheme is on: it needs {scheme} -->
  <Scheme button-label="Switch theme" />

  <!-- @vue-expect-error a scheme name cannot be empty -->
  <Scheme auto-label="" />

  <!-- @vue-expect-error the radio group needs a legend -->
  <SchemeChoice />

  <!-- @vue-expect-error the legend cannot be empty -->
  <SchemeChoice legend="" />

  <!-- @vue-expect-error the legend cannot be a placeholder -->
  <SchemeChoice legend="Icon" />

  <!-- @vue-expect-error a scheme name cannot be blank -->
  <SchemeChoice legend="Colour scheme" dark-label=" " />
</template>

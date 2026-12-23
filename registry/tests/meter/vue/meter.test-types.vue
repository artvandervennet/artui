<!--
  Type-only test file, checked by `pnpm typecheck:vue` (vue-tsc). Every line
  marked @vue-expect-error MUST be an error: if vue-tsc stops flagging one,
  the directive is unused and the check fails. Each one differs from a valid
  use above it in one thing only, so the error comes from the rule.
-->
<script setup lang="ts">
import { ref } from 'vue';

import Meter from '../../../components/meter/vue/meter.vue';

const used = ref(80);
</script>

<template>
  <!-- label, aria-label, aria-labelledby -->
  <Meter label="Disk used" :value="used" :max="100" />
  <Meter aria-label="Battery" :value="0.6" />
  <Meter aria-labelledby="storage-heading" :value="0.4" />

  <!-- a value text, with and without thresholds -->
  <Meter label="Score" :value="7" :min="0" :max="10" value-text="7 out of 10" />
  <Meter label="Disk used" :value="used" :max="100" :low="70" :high="90" :optimum="20" value-text="Almost full" />

  <!-- meter attributes -->
  <Meter id="disk" label="Disk used" :value="used" :max="100" class="wide" />

  <!-- @vue-expect-error no name: needs label, aria-label or aria-labelledby -->
  <Meter :value="used" :max="100" />

  <!-- @vue-expect-error label and aria-label are mutually exclusive -->
  <Meter label="Disk used" aria-label="Disk used" :value="used" />

  <!-- @vue-expect-error a meter always has a value -->
  <Meter label="Disk used" :max="100" />

  <!-- @vue-expect-error low, high or optimum colour the value: a value text must say it too -->
  <Meter label="Disk used" :value="used" :max="100" :low="70" :high="90" :optimum="20" />

  <!-- @vue-expect-error aria-valuetext comes from value-text -->
  <Meter label="Disk used" :value="used" :max="100" aria-valuetext="80 GB" />
</template>

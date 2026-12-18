<!--
  Type-only test file, checked by `pnpm typecheck:vue` (vue-tsc). Every line
  marked @vue-expect-error MUST be an error: if vue-tsc stops flagging one,
  the directive is unused and the check fails. Each one differs from a valid
  use above it in one thing only, so the error comes from the rule.
-->
<script setup lang="ts">
import { ref } from 'vue';

import Datepicker from '../../../components/datepicker/vue/datepicker.vue';

const date = ref<Date | null>(null);
const isoDate = ref('2026-05-15');
</script>

<template>
  <!-- Visible label: fine. -->
  <Datepicker v-model="date" label="Date of birth" />

  <!-- Non-visible aria-label: fine. -->
  <Datepicker v-model="date" aria-label="Date of birth" />

  <!-- Reference to another element's id: fine. -->
  <Datepicker v-model="date" aria-labelledby="external-label-id" />

  <!-- A one-way value with its own listener, and the optional props: fine. -->
  <Datepicker
    :model-value="date"
    label="Delivery date"
    locale="nl-BE"
    week-start="saturday"
    :min="new Date(2026, 0, 1)"
    :max="new Date(2026, 11, 31)"
    :is-date-disabled="(day: Date) => day.getDay() === 0"
    error="This date is taken"
    required
    name="delivery"
    @update:model-value="date = $event"
  />

  <!-- @vue-expect-error no label source at all: must provide label, aria-label, or aria-labelledby -->
  <Datepicker v-model="date" />

  <!-- @vue-expect-error two label sources at once: mutually exclusive -->
  <Datepicker v-model="date" label="Date of birth" aria-label="Date of birth" />

  <!-- @vue-expect-error label and aria-labelledby together: mutually exclusive -->
  <Datepicker v-model="date" label="Date of birth" aria-labelledby="external-label-id" />

  <!-- @vue-expect-error aria-label and aria-labelledby together: mutually exclusive -->
  <Datepicker v-model="date" aria-label="Date of birth" aria-labelledby="external-label-id" />

  <!-- @vue-expect-error a value is required: bind one with v-model -->
  <Datepicker label="Date of birth" />

  <!-- @vue-expect-error the value is a Date or null, not an ISO string -->
  <Datepicker v-model="isoDate" label="Date of birth" />

  <!-- @vue-expect-error week-start takes a lowercase English day name -->
  <Datepicker v-model="date" label="Date of birth" week-start="Monday" />

  <!-- @vue-expect-error bind the date with v-model, not a value attribute -->
  <Datepicker v-model="date" label="Date of birth" value="2026-05-15" />
</template>

<!--
  Type-only test file, checked by `pnpm typecheck:vue` (vue-tsc). Every line
  marked @vue-expect-error MUST be an error: if vue-tsc stops flagging one,
  the directive is unused and the check fails. Each one differs from a valid
  use above it in one thing only, so the error comes from the rule.
-->
<script setup lang="ts">
import { ref } from 'vue';

import Slider from '../../../components/slider/vue/slider.vue';

const volume = ref(50);
const price = ref<readonly [number, number]>([100, 750]);
const range = ref<[number, number]>([20, 80]);
const noop = (): void => {};
</script>

<template>
  <!-- Single thumb with aria-label -->
  <Slider :min="0" :max="100" aria-label="Volume" @update:model-value="noop" />

  <!-- Single thumb with aria-labelledby -->
  <Slider :min="0" :max="100" aria-labelledby="volume-label" @update:model-value="noop" />

  <!-- Single thumb with formatValue -->
  <Slider :min="0" :max="1000" :step="10" :default-value="250" aria-label="Maximum price" :format-value="(v) => `€${v}`" />

  <!-- Single thumb vertical -->
  <Slider :min="0" :max="100" orientation="vertical" aria-label="Volume" />

  <!-- Single thumb bound with v-model -->
  <Slider v-model="volume" :min="0" :max="100" aria-label="Volume" />

  <!-- A listener gets the bound value's type -->
  <Slider :model-value="volume" aria-label="Volume" @update:model-value="(v: number) => (volume = v)" />
  <Slider :default-value="50" aria-label="Volume" @update:model-value="volume = $event" />
  <Slider :model-value="price" aria-label="Range" :thumbs="[{ 'aria-label': 'Min' }, { 'aria-label': 'Max' }]" @update:model-value="price = $event" />

  <!-- Single thumb with a value and no listener -->
  <Slider :min="0" :max="100" :model-value="50" aria-label="Volume" />

  <!-- Range with aria-label on the group and per-thumb aria-labels -->
  <Slider
    :min="0"
    :max="1000"
    :step="10"
    :default-value="[100, 750]"
    aria-label="Price range"
    :thumbs="[{ 'aria-label': 'Minimum price' }, { 'aria-label': 'Maximum price' }]"
    @update:model-value="noop"
  />

  <!-- Range with aria-labelledby -->
  <Slider :min="0" :max="100" aria-labelledby="range-label" :thumbs="[{ 'aria-label': 'From' }, { 'aria-label': 'To' }]" />

  <!-- Range with children as the thumbs' names -->
  <Slider :min="0" :max="100" aria-label="Date range" :thumbs="[{ children: 'Start date' }, { children: 'End date' }]" />

  <!-- Range with thumb-level formatValue -->
  <Slider
    :min="0"
    :max="100"
    aria-label="Budget"
    :thumbs="[
      { 'aria-label': 'Min', formatValue: (v) => `$${v}` },
      { 'aria-label': 'Max', formatValue: (v) => `$${v}` },
    ]"
  />

  <!-- Range bound with v-model, readonly or not -->
  <Slider v-model="price" aria-label="Price range" :thumbs="[{ 'aria-label': 'Min' }, { 'aria-label': 'Max' }]" />
  <Slider v-model="range" aria-label="Range" :thumbs="[{ 'aria-label': 'Min' }, { 'aria-label': 'Max' }]" />

  <!-- @vue-expect-error a single thumb needs aria-label or aria-labelledby -->
  <Slider :min="0" :max="100" @update:model-value="noop" />

  <!-- @vue-expect-error aria-label and aria-labelledby together: mutually exclusive -->
  <Slider :min="0" :max="100" aria-label="Volume" aria-labelledby="volume-label" />

  <!-- @vue-expect-error empty descriptors: each thumb needs a name -->
  <Slider :min="0" :max="100" aria-label="Range" :thumbs="[{}, {}]" />

  <!-- @vue-expect-error the second thumb has no name -->
  <Slider :min="0" :max="100" aria-label="Range" :thumbs="[{ 'aria-label': 'Min' }, {}]" />

  <!-- @vue-expect-error a range takes exactly two thumbs -->
  <Slider :min="0" :max="100" aria-label="Range" :thumbs="[{ 'aria-label': 'Min' }]" />

  <!-- @vue-expect-error a single thumb's value is a number -->
  <Slider :model-value="[20, 80]" aria-label="Volume" />

  <!-- @vue-expect-error a range's value is a pair -->
  <Slider :model-value="50" aria-label="Range" :thumbs="[{ 'aria-label': 'Min' }, { 'aria-label': 'Max' }]" />

  <!-- @vue-expect-error a single thumb reports a number, not a pair -->
  <Slider :model-value="volume" aria-label="Volume" @update:model-value="(v: readonly [number, number]) => (price = v)" />

  <!-- @vue-expect-error bind the value with v-model, not a value attribute -->
  <Slider :min="0" :max="100" :value="50" aria-label="Volume" />
</template>

<!--
  Type-only test file, checked by `pnpm typecheck:vue` (vue-tsc). Every line
  marked @vue-expect-error MUST be an error: if vue-tsc stops flagging one,
  the directive is unused and the check fails. Each one differs from a valid
  use above it in one thing only, so the error comes from the rule.

  Two React rules depend on slot content, which vue-tsc cannot check: a
  SelectControl with no name at all, and one with both a slot and an
  aria-label. The element reports both at runtime.
-->
<script setup lang="ts">
import { ref } from 'vue';

import Select from '../../../components/select/vue/select.vue';
import SelectContent from '../../../components/select/vue/select-content.vue';
import SelectControl from '../../../components/select/vue/select-control.vue';
import SelectGroup from '../../../components/select/vue/select-group.vue';
import SelectOption from '../../../components/select/vue/select-option.vue';

const country = ref('be');
const countries = ref<string[]>([]);
const readonlyCountries = ref<readonly string[]>(['be']);
const open = ref(false);
const onCountry = (value: string): void => void value;
const onCountries = (value: readonly string[]): void => void value;
</script>

<template>
  <!-- Multi: SelectControl named by aria-label -->
  <Select v-model="countries" multiple>
    <SelectControl aria-label="Countries" />
    <SelectContent><SelectOption value="be">Belgium</SelectOption></SelectContent>
  </Select>

  <!-- Multi: SelectControl named by aria-labelledby -->
  <Select v-model="countries" multiple>
    <SelectControl aria-labelledby="external-label" />
    <SelectContent><SelectOption value="be">Belgium</SelectOption></SelectContent>
  </Select>

  <!-- Multi: SelectControl named by a visible label -->
  <Select v-model="countries" multiple>
    <SelectControl>Pick countries</SelectControl>
    <SelectContent><SelectOption value="be">Belgium</SelectOption></SelectContent>
  </Select>

  <!-- Multi: a readonly array, a default value and a listener -->
  <Select v-model="readonlyCountries" multiple>
    <SelectControl aria-label="Countries" />
    <SelectContent><SelectOption value="be">Belgium</SelectOption></SelectContent>
  </Select>
  <Select :default-value="['be']" multiple @update:model-value="onCountries">
    <SelectControl aria-label="Countries" />
    <SelectContent><SelectOption value="be">Belgium</SelectOption></SelectContent>
  </Select>

  <!-- Multi: bound open, disabled, name -->
  <Select v-model="countries" v-model:open="open" multiple disabled name="countries">
    <SelectControl aria-label="Countries" />
    <SelectContent><SelectOption value="be">Belgium</SelectOption></SelectContent>
  </Select>

  <!-- Multi: every SelectControl option, classes, groups and disabled options -->
  <Select v-model="countries" multiple>
    <SelectControl
      aria-label="Pays"
      class="my-control"
      placeholder="Choisir"
      :remove-label="(label) => `Supprimer ${label}`"
      show-clear-all
      clear-all-label="Tout effacer"
    />
    <SelectContent class="my-content">
      <SelectGroup label="Benelux" disabled>
        <SelectOption value="be" class="my-option">Belgium</SelectOption>
      </SelectGroup>
      <SelectOption value="fr" disabled>France</SelectOption>
    </SelectContent>
  </Select>

  <!-- Single: a visible label -->
  <Select v-model="country" label="Country">
    <SelectOption value="be">Belgium</SelectOption>
  </Select>

  <!-- Single: aria-label, aria-labelledby, explicit multiple="false" -->
  <Select v-model="country" aria-label="Country">
    <SelectOption value="be">Belgium</SelectOption>
  </Select>
  <Select v-model="country" aria-labelledby="country-label">
    <SelectOption value="be">Belgium</SelectOption>
  </Select>
  <Select v-model="country" :multiple="false" aria-label="Country">
    <SelectOption value="be">Belgium</SelectOption>
  </Select>

  <!-- Single: default value, name, disabled, a listener and a group -->
  <Select default-value="be" name="country" disabled aria-label="Country" @update:model-value="onCountry">
    <SelectGroup label="Benelux"><SelectOption value="be">Belgium</SelectOption></SelectGroup>
    <SelectOption value="fr">France</SelectOption>
  </Select>

  <!-- @vue-expect-error aria-label and aria-labelledby together on SelectControl: mutually exclusive -->
  <SelectControl aria-label="Countries" aria-labelledby="external-label" />

  <!-- @vue-expect-error single mode without a name: needs label, aria-label or aria-labelledby -->
  <Select v-model="country"><SelectOption value="be">Belgium</SelectOption></Select>

  <!-- @vue-expect-error single mode with aria-label and aria-labelledby: mutually exclusive -->
  <Select v-model="country" aria-label="Country" aria-labelledby="country-label"><SelectOption value="be">Belgium</SelectOption></Select>

  <!-- @vue-expect-error single mode with label and aria-label: mutually exclusive -->
  <Select v-model="country" label="Country" aria-label="Country"><SelectOption value="be">Belgium</SelectOption></Select>

  <!-- @vue-expect-error single mode with label and aria-labelledby: mutually exclusive -->
  <Select v-model="country" label="Country" aria-labelledby="country-label"><SelectOption value="be">Belgium</SelectOption></Select>

  <!-- @vue-expect-error multi mode takes its label from SelectControl, not the Select -->
  <Select v-model="countries" multiple label="Countries"><SelectContent /></Select>

  <!-- @vue-expect-error multi mode is named by SelectControl, not the Select -->
  <Select v-model="countries" multiple aria-label="Countries"><SelectContent /></Select>

  <!-- @vue-expect-error single mode holds a string, not an array -->
  <Select v-model="countries" aria-label="Country"><SelectOption value="be">Belgium</SelectOption></Select>

  <!-- @vue-expect-error multi mode holds an array, not a string -->
  <Select v-model="country" multiple><SelectContent /></Select>

  <!-- @vue-expect-error a single-mode listener receives a string -->
  <Select aria-label="Country" @update:model-value="onCountries"><SelectOption value="be">Belgium</SelectOption></Select>

  <!-- @vue-expect-error only multi mode has a listbox to open -->
  <Select v-model="country" v-model:open="open" aria-label="Country"><SelectOption value="be">Belgium</SelectOption></Select>

  <!-- @vue-expect-error a group needs a label -->
  <SelectGroup><SelectOption value="be">Belgium</SelectOption></SelectGroup>

  <!-- @vue-expect-error an option needs a value -->
  <SelectOption>Belgium</SelectOption>

</template>

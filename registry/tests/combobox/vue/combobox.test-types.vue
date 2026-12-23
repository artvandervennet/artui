<!--
  Type-only test file, checked by `pnpm typecheck:vue` (vue-tsc). Every line
  marked @vue-expect-error MUST be an error: if vue-tsc stops flagging one,
  the directive is unused and the check fails. Each one differs from a valid
  use above it in one thing only, so the error comes from the rule.
-->
<script setup lang="ts">
import { ref } from 'vue';

import Combobox from '../../../components/combobox/vue/combobox.vue';
import ComboboxGroup from '../../../components/combobox/vue/combobox-group.vue';
import ComboboxOption from '../../../components/combobox/vue/combobox-option.vue';

const city = ref('');
const isOpen = ref(false);

function search(query: string): string {
  return query;
}
</script>

<template>
  <!-- label, aria-label, aria-labelledby -->
  <Combobox v-model="city" label="City" filter>
    <ComboboxOption value="bru">Brussels</ComboboxOption>
  </Combobox>
  <Combobox v-model="city" aria-label="City">
    <ComboboxOption value="bru">Brussels</ComboboxOption>
  </Combobox>
  <Combobox v-model="city" aria-labelledby="city-label">
    <ComboboxOption value="bru">Brussels</ComboboxOption>
  </Combobox>

  <!-- async, free text, a rich option, a group, the input attributes pakske passes -->
  <Combobox
    v-model="city"
    v-model:open="isOpen"
    label="Person"
    type="email"
    name="person"
    loading
    free-text
    clearable
    placeholder="Name or email"
    autocapitalize="words"
    enterkeyhint="done"
    maxlength="60"
    required
    class="field"
    aria-describedby="person-hint"
    @query-change="search"
  >
    <ComboboxGroup label="Friends">
      <ComboboxOption value="u1" label="Jane Doe"><img src="" alt="" /><span>Jane Doe</span></ComboboxOption>
    </ComboboxGroup>
  </Combobox>

  <!-- every string the user meets -->
  <Combobox
    v-model="city"
    label="Stad"
    clear-label="Wissen"
    loading-message="Laden…"
    no-results-message="Geen resultaten."
    results-message="{count} resultaten."
    one-result-message="1 resultaat."
    invalid-message="Kies een stad uit de lijst."
  >
    <ComboboxOption value="bru">Brussel</ComboboxOption>
  </Combobox>

  <!-- @vue-expect-error no name: needs label, aria-label or aria-labelledby -->
  <Combobox v-model="city"><ComboboxOption value="bru">Brussels</ComboboxOption></Combobox>

  <!-- @vue-expect-error label and aria-label are mutually exclusive -->
  <Combobox v-model="city" label="City" aria-label="City"><ComboboxOption value="bru">Brussels</ComboboxOption></Combobox>

  <!-- @vue-expect-error aria-label and aria-labelledby are mutually exclusive -->
  <Combobox v-model="city" aria-label="City" aria-labelledby="city-label"><ComboboxOption value="bru">Brussels</ComboboxOption></Combobox>

  <!-- @vue-expect-error a combobox edits text, not numbers -->
  <Combobox v-model="city" label="Amount" type="number"><ComboboxOption value="1">One</ComboboxOption></Combobox>

  <!-- @vue-expect-error resultsMessage needs {count} -->
  <Combobox v-model="city" label="City" results-message="Results."><ComboboxOption value="bru">Brussels</ComboboxOption></Combobox>

  <!-- @vue-expect-error the value is bound with v-model -->
  <Combobox v-model="city" label="City" value="bru"><ComboboxOption value="bru">Brussels</ComboboxOption></Combobox>

  <!-- @vue-expect-error a native datalist would show next to the listbox -->
  <Combobox v-model="city" label="City" list="cities"><ComboboxOption value="bru">Brussels</ComboboxOption></Combobox>

  <Combobox v-model="city" label="City">
    <!-- @vue-expect-error a group needs a label -->
    <ComboboxGroup><ComboboxOption value="bru">Brussels</ComboboxOption></ComboboxGroup>
  </Combobox>

  <Combobox v-model="city" label="City">
    <!-- @vue-expect-error an option needs a value -->
    <ComboboxOption>Brussels</ComboboxOption>
  </Combobox>
</template>

<!--
  Type-only test file, checked by `pnpm typecheck:vue` (vue-tsc). Every line
  marked @vue-expect-error MUST be an error: if vue-tsc stops flagging one,
  the directive is unused and the check fails. Each one differs from a valid
  use above it in one thing only, so the error comes from the rule.
-->
<script setup lang="ts">
import { ref } from 'vue';

import Switch from '../../../components/switch/vue/switch.vue';

const isOn = ref(false);
const isSaving = ref(false);
</script>

<template>
  <!-- label, aria-label, aria-labelledby -->
  <Switch v-model="isOn" label="Notifications" />
  <Switch v-model="isOn" aria-label="Dark mode" />
  <Switch v-model="isOn" aria-labelledby="alerts-label" />

  <!-- no v-model, a one-way value -->
  <Switch label="Notifications" />
  <Switch label="Notifications" :model-value="true" />

  <!-- pending and the state text -->
  <Switch v-model="isOn" label="Notifications" :pending="isSaving" />
  <Switch v-model="isOn" label="Notifications" state-text />
  <Switch v-model="isOn" label="Meldingen" :state-text="{ on: 'Aan', off: 'Uit' }" />

  <!-- the input attributes pakske passes -->
  <Switch
    id="alerts"
    v-model="isOn"
    label="Notifications"
    name="alerts"
    value="yes"
    required
    disabled
    aria-describedby="alerts-hint"
    class="field"
    autocomplete="off"
    @change="isSaving = true"
  />

  <!-- @vue-expect-error no name: needs label, aria-label or aria-labelledby -->
  <Switch v-model="isOn" />

  <!-- @vue-expect-error label and aria-label are mutually exclusive -->
  <Switch v-model="isOn" label="Notifications" aria-label="Notifications" />

  <!-- @vue-expect-error aria-label and aria-labelledby are mutually exclusive -->
  <Switch v-model="isOn" aria-label="Notifications" aria-labelledby="alerts-label" />

  <!-- @vue-expect-error the state is bound with v-model -->
  <Switch label="Notifications" checked />

  <!-- @vue-expect-error the type belongs to the component -->
  <Switch v-model="isOn" label="Notifications" type="radio" />

  <!-- @vue-expect-error the role belongs to the component -->
  <Switch v-model="isOn" label="Notifications" role="checkbox" />

  <!-- @vue-expect-error the browser reads the state from checked -->
  <Switch v-model="isOn" label="Notifications" aria-checked="true" />

  <!-- @vue-expect-error aria-busy comes from pending -->
  <Switch v-model="isOn" label="Notifications" aria-busy="true" />

  <!-- @vue-expect-error a checkbox has nothing to autofill -->
  <Switch v-model="isOn" label="Notifications" autocomplete="email" />

  <!-- @vue-expect-error the state text needs both words -->
  <Switch v-model="isOn" label="Meldingen" :state-text="{ on: 'Aan' }" />
</template>

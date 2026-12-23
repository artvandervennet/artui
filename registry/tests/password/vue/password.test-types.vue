<!--
  Type-only test file, checked by `pnpm typecheck:vue` (vue-tsc). Every line
  marked @vue-expect-error MUST be an error: if vue-tsc stops flagging one,
  the directive is unused and the check fails. Each one differs from a valid
  use above it in one thing only, so the error comes from the rule.
-->
<script setup lang="ts">
import { ref } from 'vue';

import Password from '../../../components/password/vue/password.vue';

const password = ref('');
</script>

<template>
  <!-- label, aria-label, aria-labelledby -->
  <Password v-model="password" label="Password" autocomplete="current-password" />
  <Password v-model="password" aria-label="New password" autocomplete="new-password" />
  <Password v-model="password" aria-labelledby="password-label" autocomplete="current-password" />

  <!-- one-time code, passkeys, no v-model -->
  <Password label="Code" autocomplete="one-time-code" />
  <Password label="Password" autocomplete="current-password webauthn" />

  <!-- every string the user meets, an id and a disabled field -->
  <Password
    id="pw"
    label="Wachtwoord"
    autocomplete="current-password"
    toggle-label="Wachtwoord tonen"
    shown-message="Wachtwoord zichtbaar"
    hidden-message="Wachtwoord verborgen"
    disabled
  />

  <!-- the input attributes pakske passes -->
  <Password
    v-model="password"
    label="Password"
    autocomplete="new-password"
    name="password"
    required
    :minlength="8"
    maxlength="128"
    autocapitalize="none"
    spellcheck="false"
    aria-describedby="password-hint"
    aria-invalid="true"
    class="field"
  />

  <!-- @vue-expect-error no name: needs label, aria-label or aria-labelledby -->
  <Password v-model="password" autocomplete="current-password" />

  <!-- @vue-expect-error label and aria-label are mutually exclusive -->
  <Password v-model="password" label="Password" aria-label="Password" autocomplete="current-password" />

  <!-- @vue-expect-error aria-label and aria-labelledby are mutually exclusive -->
  <Password v-model="password" aria-label="Password" aria-labelledby="password-label" autocomplete="current-password" />

  <!-- @vue-expect-error autocomplete is required -->
  <Password v-model="password" label="Password" />

  <!-- @vue-expect-error autocomplete must be a password value -->
  <Password v-model="password" label="Password" autocomplete="off" />

  <!-- @vue-expect-error the value is bound with v-model -->
  <Password label="Password" autocomplete="current-password" value="secret" />

  <!-- @vue-expect-error the type belongs to the component -->
  <Password v-model="password" label="Password" autocomplete="current-password" type="text" />
</template>

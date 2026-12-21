<!--
  Type-only test file, checked by `pnpm typecheck:vue` (vue-tsc). Every line
  marked @vue-expect-error MUST be an error: if vue-tsc stops flagging one,
  the directive is unused and the check fails. Each one differs from a valid
  use above it in one thing only, so the error comes from the rule.
-->
<script setup lang="ts">
import { ref } from 'vue';

import Field from '../../../components/field/vue/field.vue';
import Password from '../../../components/password/vue/password.vue';

const email = ref('');
const password = ref('');
</script>

<template>
  <!-- a plain slot -->
  <Field label="Email" error="Taken." validate>
    <input v-model="email" type="email" name="email" autocomplete="email" required>
  </Field>

  <!-- every prop -->
  <Field
    id="bio"
    label="Bio"
    hint="Shown on your profile."
    :messages="{ valueMissing: 'Write something about yourself.', tooShort: 'Write at least 20 characters.' }"
    marker="optional"
    required-mark="*"
    optional-text="(optioneel)"
    error-label="Fout:"
    counter
    counter-text="{remaining} tekens over"
    counter-message="Nog {remaining} tekens"
    class="wide"
  >
    <textarea maxlength="200" />
  </Field>

  <!-- the slot's control attributes, on an input and on a Password -->
  <Field v-slot="{ control }" label="Email">
    <input v-bind="control" v-model="email" type="email" autocomplete="email">
  </Field>
  <Field v-slot="{ control }" label="Password">
    <Password v-bind="control" v-model="password" autocomplete="current-password" />
  </Field>

  <!-- @vue-expect-error a label is required -->
  <Field>
    <input v-model="email" type="email" autocomplete="email">
  </Field>

  <!-- @vue-expect-error an empty label says nothing -->
  <Field label="">
    <input v-model="email" type="email" autocomplete="email">
  </Field>

  <!-- @vue-expect-error a placeholder label says nothing -->
  <Field label="Image">
    <input v-model="email" type="email" autocomplete="email">
  </Field>

  <!-- @vue-expect-error marker takes required, optional or none -->
  <Field label="Email" marker="always">
    <input v-model="email" type="email" autocomplete="email">
  </Field>

  <!-- @vue-expect-error a message for a check that does not exist -->
  <Field label="Email" :messages="{ missing: 'Enter your email.' }">
    <input v-model="email" type="email" autocomplete="email">
  </Field>
</template>

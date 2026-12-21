<!--
  Type-only test file, checked by `pnpm typecheck:vue` (vue-tsc). Every line
  marked @vue-expect-error MUST be an error: if vue-tsc stops flagging one,
  the directive is unused and the check fails. Each one differs from a valid
  use above it in one thing only, so the error comes from the rule.
-->
<script setup lang="ts">
import { ref } from 'vue';

import Popover from '../../../components/popover/vue/popover.vue';
import PopoverTrigger from '../../../components/popover/vue/popover-trigger.vue';

const open = ref(false);
</script>

<template>
  <!-- Plain content: no role, no name -->
  <Popover id="delivery">Delivered on Tuesday.</Popover>

  <!-- A named group, controlled -->
  <Popover id="amount" v-model:open="open" role="group" aria-label="Amount"><button type="button">More</button></Popover>

  <!-- A dialog named by another element, with its own close label -->
  <Popover id="note" role="dialog" aria-labelledby="note-title" close-label="Sluiten" placement="top-end" :offset="8">
    <h2 id="note-title">Note</h2>
  </Popover>

  <!-- @vue-expect-error a group needs a name -->
  <Popover id="amount" role="group"><button type="button">More</button></Popover>

  <!-- @vue-expect-error a dialog needs a name -->
  <Popover id="note" role="dialog"><input aria-label="Note"></Popover>

  <!-- @vue-expect-error aria-label and aria-labelledby together: mutually exclusive -->
  <Popover id="note" role="dialog" aria-label="Note" aria-labelledby="note-title"><input aria-label="Note"></Popover>

  <!-- @vue-expect-error a menu is DropdownMenu's job -->
  <Popover id="actions" role="menu" aria-label="Actions">Rename</Popover>

  <!-- @vue-expect-error not a placement -->
  <Popover id="delivery" placement="below">Delivered on Tuesday.</Popover>

  <!-- Text, aria-label or aria-labelledby names the trigger. -->
  <PopoverTrigger controls="delivery">Delivery</PopoverTrigger>
  <PopoverTrigger controls="delivery" aria-label="Delivery" />
  <PopoverTrigger controls="delivery" aria-labelledby="delivery-label" class="link" />

  <!-- @vue-expect-error controls is required -->
  <PopoverTrigger>Delivery</PopoverTrigger>

  <!-- @vue-expect-error aria-label and aria-labelledby together: mutually exclusive -->
  <PopoverTrigger controls="delivery" aria-label="Delivery" aria-labelledby="delivery-label" />

  <!-- @vue-expect-error the trigger owns aria-expanded -->
  <PopoverTrigger controls="delivery" aria-expanded="true">Delivery</PopoverTrigger>

  <!-- @vue-expect-error the trigger owns the command -->
  <PopoverTrigger controls="delivery" command="show-modal">Delivery</PopoverTrigger>
</template>

<!--
  Type-only test file, checked by `pnpm typecheck:vue` (vue-tsc). Every line
  marked @vue-expect-error MUST be an error: if vue-tsc stops flagging one,
  the directive is unused and the check fails. Each one differs from a valid
  use above it in one thing only, so the error comes from the rule.
-->
<script setup lang="ts">
import { ref } from 'vue';

import Dialog from '../../../components/dialog/vue/dialog.vue';
import DialogTrigger from '../../../components/dialog/vue/dialog-trigger.vue';

const open = ref(false);
const noop = (): void => {};
</script>

<template>
  <!-- title: visible h2 heading -->
  <Dialog :open="open" title="Confirm deletion" @close="open = false"><p>Are you sure?</p></Dialog>

  <!-- aria-labelledby referencing an external element -->
  <Dialog :open="open" aria-labelledby="external-heading" @close="open = false"><p>Content</p></Dialog>

  <!-- With optional description -->
  <Dialog :open="open" title="Settings" description="Adjust your preferences." @close="noop">
    <p>Content</p>
  </Dialog>

  <!-- Without alert, nothing changes -->
  <Dialog :open="open" title="Settings" :alert="false" :close-on-backdrop-click="false" @close="open = false">
    <p>Content</p>
  </Dialog>

  <!-- alert: description and cancel-label are required -->
  <Dialog
    alert
    :open="open"
    title="Delete project?"
    description="Its files are removed for good."
    cancel-label="Keep project"
    @close="open = false"
  >
    <button type="button">Delete</button>
  </Dialog>

  <!-- @vue-expect-error alert without description: the alert must say what will happen -->
  <Dialog alert :open="open" title="Delete project?" cancel-label="Keep project" @close="open = false"><button type="button">Delete</button></Dialog>

  <!-- @vue-expect-error alert without cancel-label: focus needs a safe button to start on -->
  <Dialog alert :open="open" title="Delete project?" description="Its files are removed for good." @close="open = false"><button type="button">Delete</button></Dialog>

  <!-- @vue-expect-error an alert dialog never closes on a backdrop click -->
  <Dialog alert :open="open" title="Delete project?" description="Its files are removed for good." cancel-label="Keep project" close-on-backdrop-click @close="open = false"><button type="button">Delete</button></Dialog>

  <!-- @vue-expect-error cancel-label without alert: only an alert dialog renders a cancel button -->
  <Dialog :open="open" title="Settings" cancel-label="Keep project" @close="open = false"><p>Content</p></Dialog>

  <!-- @vue-expect-error no label source: must provide title or aria-labelledby -->
  <Dialog :open="open" @close="open = false"><p>Content</p></Dialog>

  <!-- @vue-expect-error title and aria-labelledby together: mutually exclusive -->
  <Dialog :open="open" title="Heading" aria-labelledby="external-heading" @close="open = false"><p>Content</p></Dialog>

  <!-- @vue-expect-error open is required -->
  <Dialog title="Confirm deletion" @close="open = false"><p>Are you sure?</p></Dialog>

  <!-- @vue-expect-error a close listener is required: set open to false in it -->
  <Dialog :open="open" title="Confirm deletion"><p>Are you sure?</p></Dialog>

  <!-- Text, aria-label or aria-labelledby names the trigger. -->
  <DialogTrigger controls="confirm" :open="open">Delete item</DialogTrigger>
  <DialogTrigger controls="confirm" :open="open" aria-label="Delete item" />
  <DialogTrigger controls="confirm" :open="open" aria-labelledby="delete-label" class="danger" disabled />

  <!-- @vue-expect-error controls is required -->
  <DialogTrigger :open="open">Delete item</DialogTrigger>

  <!-- @vue-expect-error open is required -->
  <DialogTrigger controls="confirm">Delete item</DialogTrigger>

  <!-- @vue-expect-error aria-label and aria-labelledby together: mutually exclusive -->
  <DialogTrigger controls="confirm" :open="open" aria-label="Delete item" aria-labelledby="delete-label" />

  <!-- @vue-expect-error the trigger owns type -->
  <DialogTrigger controls="confirm" :open="open" type="submit">Delete item</DialogTrigger>

  <!-- @vue-expect-error the trigger owns aria-expanded -->
  <DialogTrigger controls="confirm" :open="open" aria-expanded="true">Delete item</DialogTrigger>

  <!-- @vue-expect-error the trigger owns the command -->
  <DialogTrigger controls="confirm" :open="open" command="close">Delete item</DialogTrigger>
</template>

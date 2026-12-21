<!--
  Type-only test file, checked by `pnpm typecheck:vue` (vue-tsc). Every line
  marked @vue-expect-error MUST be an error: if vue-tsc stops flagging one,
  the directive is unused and the check fails. Each one differs from a valid
  use above it in one thing only, so the error comes from the rule.
-->
<script setup lang="ts">
import { ref } from 'vue';

import ButtonGroupItem from '../../../components/button/vue/button-group-item.vue';
import ButtonGroup from '../../../components/button/vue/button-group.vue';
import Button from '../../../components/button/vue/button.vue';

const saving = ref(false);
const liked = ref(false);
const likes = ref(12);
const align = ref<string | null>('left');
const styles = ref<string[]>(['bold']);
const noop = (): void => {};
</script>

<template>
  <!-- label, aria-label, aria-labelledby -->
  <Button label="Save" />
  <Button aria-label="Delete list"><template #icon><svg /></template></Button>
  <Button aria-labelledby="delete-label"><template #icon><svg /></template></Button>

  <!-- types, pending with a translated message, disabled, button attributes -->
  <Button label="Save" type="submit" :pending="saving" pending-label="Bezig met bewaren" />
  <Button label="Save" disabled focusable-when-disabled aria-describedby="why" />
  <Button label="Save" class="primary" name="intent" value="save" @click="noop" />

  <!-- toggle buttons: v-model, a first state without v-model, aria-label, aria-labelledby -->
  <Button v-model:pressed="liked" label="Like" />
  <Button :pressed="false" label="Like" />
  <Button v-model:pressed="liked" aria-label="Like"><template #icon><svg /></template></Button>
  <Button v-model:pressed="liked" aria-labelledby="like-label"><template #icon><svg /></template></Button>

  <!-- odyfeed's like: icons, a count, saving, every string, button attributes -->
  <Button
    v-model:pressed="liked"
    aria-label="Vind ik leuk"
    :count="likes"
    count-label="likes"
    :pending="saving"
    rollback-message="Niet bewaard"
    class="action"
    aria-describedby="hint"
    disabled
    focusable-when-disabled
  >
    <template #icon><svg /></template>
    <template #pressed-icon><svg /></template>
  </Button>

  <ButtonGroup v-model="align" type="single" aria-label="Text alignment">
    <ButtonGroupItem value="left" label="Left" />
    <ButtonGroupItem value="right" aria-label="Right"><template #icon><svg /></template></ButtonGroupItem>
  </ButtonGroup>
  <ButtonGroup v-model="styles" type="multiple" aria-labelledby="style-label">
    <ButtonGroupItem value="bold" label="Bold" :count="3" />
  </ButtonGroup>

  <!-- @vue-expect-error no name: needs label, aria-label or aria-labelledby -->
  <Button />

  <!-- @vue-expect-error label and aria-label are mutually exclusive -->
  <Button label="Save" aria-label="Save the list" />

  <!-- @vue-expect-error aria-label and aria-labelledby are mutually exclusive -->
  <Button aria-label="Delete list" aria-labelledby="delete-label" />

  <!-- @vue-expect-error an empty label says nothing -->
  <Button label="" />

  <!-- @vue-expect-error "Click here" says nothing about what it does -->
  <Button label="Click here" />

  <!-- @vue-expect-error "icon" is a placeholder, not a name -->
  <Button aria-label="icon" />

  <!-- @vue-expect-error pending and focusable-when-disabled own aria-disabled -->
  <Button label="Save" aria-disabled="true" />

  <!-- @vue-expect-error the element owns aria-pressed: bind v-model:pressed -->
  <Button label="Bold" aria-pressed="false" />

  <!-- @vue-expect-error the element owns aria-busy -->
  <Button label="Save" aria-busy="true" />

  <!-- @vue-expect-error only button, submit and reset are types -->
  <Button label="Save" type="menu" />

  <!-- @vue-expect-error a count goes with a toggle button -->
  <Button label="Like" :count="likes" />

  <!-- @vue-expect-error count-label goes with a toggle button -->
  <Button label="Like" count-label="likes" />

  <!-- @vue-expect-error a rollback needs a toggle button -->
  <Button label="Save" rollback-message="Not saved" />

  <!-- @vue-expect-error a toggle button never submits -->
  <Button v-model:pressed="liked" label="Like" type="submit" />

  <!-- @vue-expect-error a toggle button keeps its state while pending; pending-label is for a plain button -->
  <Button v-model:pressed="liked" label="Like" :pending="saving" pending-label="Saving" />

  <!-- @vue-expect-error a toggle button needs a name too -->
  <Button v-model:pressed="liked" />

  <!-- @vue-expect-error a group needs a name -->
  <ButtonGroup v-model="align" type="single"><ButtonGroupItem value="left" label="Left" /></ButtonGroup>

  <!-- @vue-expect-error a group needs a type -->
  <ButtonGroup v-model="align" aria-label="Text alignment"><ButtonGroupItem value="left" label="Left" /></ButtonGroup>

  <ButtonGroup v-model="styles" type="multiple" aria-label="Style">
    <!-- @vue-expect-error an item needs a value -->
    <ButtonGroupItem label="Bold" />
  </ButtonGroup>

  <ButtonGroup v-model="styles" type="multiple" aria-label="Style">
    <!-- @vue-expect-error an item needs a name -->
    <ButtonGroupItem value="bold" />
  </ButtonGroup>

  <ButtonGroup v-model="styles" type="multiple" aria-label="Style">
    <!-- @vue-expect-error the group decides whether an item is pressed -->
    <ButtonGroupItem value="bold" label="Bold" :pressed="true" />
  </ButtonGroup>
</template>

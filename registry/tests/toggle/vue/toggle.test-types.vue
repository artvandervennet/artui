<!--
  Type-only test file, checked by `pnpm typecheck:vue` (vue-tsc). Every line
  marked @vue-expect-error MUST be an error: if vue-tsc stops flagging one,
  the directive is unused and the check fails. Each one differs from a valid
  use above it in one thing only, so the error comes from the rule.
-->
<script setup lang="ts">
import { ref } from 'vue';

import Toggle from '../../../components/toggle/vue/toggle.vue';
import ToggleGroup from '../../../components/toggle/vue/toggle-group.vue';
import ToggleGroupItem from '../../../components/toggle/vue/toggle-group-item.vue';

const liked = ref(false);
const saving = ref(false);
const likes = ref(12);
const align = ref<string | null>('left');
const styles = ref<string[]>(['bold']);
</script>

<template>
  <!-- label, aria-label, aria-labelledby -->
  <Toggle v-model:pressed="liked" label="Like" />
  <Toggle v-model:pressed="liked" aria-label="Like" />
  <Toggle v-model:pressed="liked" aria-labelledby="like-label" />

  <!-- odyfeed's like: icons, a count, saving, every string, button attributes -->
  <Toggle
    v-model:pressed="liked"
    aria-label="Vind ik leuk"
    :count="likes"
    count-label="likes"
    :pending="saving"
    rollback-message="Niet bewaard"
    class="action"
    aria-describedby="hint"
    aria-disabled="true"
  >
    <template #icon><svg /></template>
    <template #pressed-icon><svg /></template>
  </Toggle>

  <!-- no v-model -->
  <Toggle label="Like" />

  <ToggleGroup v-model="align" type="single" aria-label="Text alignment">
    <ToggleGroupItem value="left" label="Left" />
    <ToggleGroupItem value="right" aria-label="Right"><template #icon><svg /></template></ToggleGroupItem>
  </ToggleGroup>
  <ToggleGroup v-model="styles" type="multiple" aria-labelledby="style-label">
    <ToggleGroupItem value="bold" label="Bold" />
  </ToggleGroup>

  <!-- @vue-expect-error no name: needs label, aria-label or aria-labelledby -->
  <Toggle v-model:pressed="liked" />

  <!-- @vue-expect-error label and aria-label are mutually exclusive -->
  <Toggle v-model:pressed="liked" label="Liked" aria-label="Like" />

  <!-- @vue-expect-error the element owns aria-pressed -->
  <Toggle v-model:pressed="liked" label="Like" aria-pressed="true" />

  <!-- @vue-expect-error the layer owns the type -->
  <Toggle v-model:pressed="liked" label="Like" type="submit" />

  <!-- @vue-expect-error a group needs a name -->
  <ToggleGroup v-model="align" type="single"><ToggleGroupItem value="left" label="Left" /></ToggleGroup>

  <!-- @vue-expect-error a group needs a type -->
  <ToggleGroup v-model="align" aria-label="Text alignment"><ToggleGroupItem value="left" label="Left" /></ToggleGroup>

  <ToggleGroup v-model="styles" type="multiple" aria-label="Style">
    <!-- @vue-expect-error an item needs a value -->
    <ToggleGroupItem label="Bold" />
  </ToggleGroup>

  <ToggleGroup v-model="styles" type="multiple" aria-label="Style">
    <!-- @vue-expect-error an item needs a name -->
    <ToggleGroupItem value="bold" />
  </ToggleGroup>
</template>

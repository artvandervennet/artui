<!--
  Type-only test file, checked by `pnpm typecheck:vue` (vue-tsc). Every line
  marked @vue-expect-error MUST be an error: if vue-tsc stops flagging one,
  the directive is unused and the check fails. Each one differs from a valid
  use above it in one thing only, so the error comes from the rule.
-->
<script setup lang="ts">
import Toolbar from '../../../components/toolbar/vue/toolbar.vue';
import ToolbarGroup from '../../../components/toolbar/vue/toolbar-group.vue';
import ToolbarSeparator from '../../../components/toolbar/vue/toolbar-separator.vue';
</script>

<template>
  <!-- aria-label, aria-labelledby -->
  <Toolbar aria-label="Text formatting"><button type="button">Bold</button></Toolbar>
  <Toolbar aria-labelledby="tools-heading"><button type="button">Bold</button></Toolbar>

  <!-- orientation, a class and the element it acts on, groups and separators -->
  <Toolbar aria-label="Drawing tools" orientation="vertical" class="tools" aria-controls="canvas">
    <ToolbarGroup aria-label="Shapes"><button type="button">Circle</button></ToolbarGroup>
    <ToolbarSeparator />
    <ToolbarGroup aria-labelledby="colours-heading" class="colours"><button type="button">Red</button></ToolbarGroup>
    <ToolbarSeparator class="rule" />
  </Toolbar>

  <!-- @vue-expect-error no name: needs aria-label or aria-labelledby -->
  <Toolbar><button type="button">Bold</button></Toolbar>

  <!-- @vue-expect-error aria-label and aria-labelledby are mutually exclusive -->
  <Toolbar aria-label="Text formatting" aria-labelledby="tools-heading"><button type="button">Bold</button></Toolbar>

  <!-- @vue-expect-error an empty name says nothing -->
  <Toolbar aria-label=""><button type="button">Bold</button></Toolbar>

  <!-- @vue-expect-error the orientation is horizontal or vertical -->
  <Toolbar aria-label="Text formatting" orientation="diagonal"><button type="button">Bold</button></Toolbar>

  <!-- @vue-expect-error the role belongs to the component -->
  <Toolbar aria-label="Text formatting" role="menubar"><button type="button">Bold</button></Toolbar>

  <!-- @vue-expect-error aria-orientation follows orientation -->
  <Toolbar aria-label="Text formatting" aria-orientation="vertical"><button type="button">Bold</button></Toolbar>

  <!-- @vue-expect-error a group needs a name -->
  <ToolbarGroup><button type="button">Bold</button></ToolbarGroup>

  <!-- @vue-expect-error a group takes one name, not two -->
  <ToolbarGroup aria-label="Style" aria-labelledby="style-heading"><button type="button">Bold</button></ToolbarGroup>

  <!-- @vue-expect-error the separator's orientation follows the toolbar -->
  <ToolbarSeparator aria-orientation="horizontal" />
</template>

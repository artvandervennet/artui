<!--
  Type-only test file, checked by `pnpm typecheck:vue` (vue-tsc). Every line
  marked @vue-expect-error MUST be an error: if vue-tsc stops flagging one,
  the directive is unused and the check fails. Each one differs from a valid
  use above it in one thing only, so the error comes from the rule.
-->
<script setup lang="ts">
import Card from '../../../components/card/vue/card.vue';
import CardLink from '../../../components/card/vue/card-link.vue';
</script>

<template>
  <!-- The slot names the link. -->
  <Card class="project">
    <h3><CardLink href="/work/solid-notes" target="_blank" rel="me">Solid notes</CardLink></h3>
  </Card>

  <!-- aria-label or aria-labelledby for a link without text. -->
  <Card>
    <h3><CardLink href="/work/solid-notes" aria-label="Solid notes" /></h3>
    <h3 id="solid-notes-title">Solid notes</h3>
    <CardLink href="/work/solid-notes" aria-labelledby="solid-notes-title" />
  </Card>

  <Card>
    <!-- @vue-expect-error href is required: a link without one is not a link -->
    <CardLink>Solid notes</CardLink>
  </Card>

  <Card>
    <!-- @vue-expect-error a vague aria-label does not say where the link goes -->
    <CardLink href="/work/solid-notes" aria-label="Read more" />
  </Card>

  <Card>
    <!-- @vue-expect-error a placeholder aria-label -->
    <CardLink href="/work/solid-notes" aria-label="image" />
  </Card>

  <Card>
    <!-- @vue-expect-error aria-label and aria-labelledby together: mutually exclusive -->
    <CardLink href="/work/solid-notes" aria-label="Solid notes" aria-labelledby="solid-notes-title" />
  </Card>

  <Card>
    <!-- @vue-expect-error the link must stay in the Tab order -->
    <CardLink href="/work/solid-notes" tabindex="-1">Solid notes</CardLink>
  </Card>

  <!-- @vue-expect-error the card takes no focus: the link does -->
  <Card tabindex="0">
    <h3><CardLink href="/work/solid-notes">Solid notes</CardLink></h3>
  </Card>

  <!-- @vue-expect-error the card has no role: it is not a link of its own -->
  <Card role="link">
    <h3><CardLink href="/work/solid-notes">Solid notes</CardLink></h3>
  </Card>
</template>

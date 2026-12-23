<!--
  Type-only test file, checked by `pnpm typecheck:vue` (vue-tsc). Every line
  marked @vue-expect-error MUST be an error: if vue-tsc stops flagging one,
  the directive is unused and the check fails. Each one differs from a valid
  use above it in one thing only, so the error comes from the rule.
-->
<script setup lang="ts">
import Share from '../../../components/share/vue/share.vue';

import type { ShareDetail } from '../../../components/share/share-element';

const noop = (detail: ShareDetail): string => detail.via;
</script>

<template>
  <!-- Slot text that never changes. -->
  <Share url="/lists/kerst">Share the list</Share>

  <!-- Words per state; share is left out where the button only copies. -->
  <Share url="/lists/kerst" :wordings="{ share: 'Share', copy: 'Copy link', copied: 'Copied' }" />
  <Share url="/lists/kerst" copy-only :wordings="{ copy: 'Copy link', copied: 'Copied' }" />
  <Share :wordings="{ copy: 'Copy link', copied: 'Copied' }"><template #copied-icon><svg aria-hidden="true" /></template></Share>

  <!-- An icon button named by aria-label or aria-labelledby. -->
  <Share aria-label="Share the list"><template #icon><svg aria-hidden="true" /></template></Share>
  <Share aria-labelledby="share-label"><template #icon><svg aria-hidden="true" /></template></Share>

  <!-- Messages, the event and button attributes. -->
  <Share
    text="Here is my wishlist."
    share-title="Christmas list"
    copied-label="Link gekopieerd"
    manual-label="Kopieer deze link"
    class="primary"
    aria-disabled="true"
    @share="noop"
  >
    Deel
  </Share>

  <!-- @vue-expect-error wordings and aria-label together: one name source -->
  <Share aria-label="Share the list" :wordings="{ copy: 'Copy link', copied: 'Copied' }" />

  <!-- @vue-expect-error aria-label and aria-labelledby together -->
  <Share aria-label="Share the list" aria-labelledby="share-label" />

  <!-- @vue-expect-error wordings need a "copy" wording, which shows when nothing else fits -->
  <Share :wordings="{ share: 'Share', copied: 'Copied' }" />

  <!-- @vue-expect-error wordings need a "copied" wording -->
  <Share :wordings="{ share: 'Share', copy: 'Copy link' }" />

  <!-- @vue-expect-error the layer owns type -->
  <Share type="submit">Share</Share>

  <!-- @vue-expect-error copy-only is a boolean -->
  <Share :copy-only="'yes'">Copy link</Share>
</template>

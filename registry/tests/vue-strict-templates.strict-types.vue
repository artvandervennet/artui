<!--
  Type-only test file, checked by the strictTemplates run of
  `pnpm typecheck:vue` only. Without strictTemplates vue-tsc lets an unknown
  attribute or listener through to the root element, as Vue does at runtime;
  React's types reject it. Every line marked @vue-expect-error MUST be an
  error under strictTemplates. Each differs from a valid use in one unknown
  prop only.
-->
<script setup lang="ts">
import { ref } from 'vue';

import Accordion from '../components/accordion/vue/accordion.vue';
import Card from '../components/card/vue/card.vue';
import CardLink from '../components/card/vue/card-link.vue';
import Datepicker from '../components/datepicker/vue/datepicker.vue';
import Dialog from '../components/dialog/vue/dialog.vue';
import DropdownMenu from '../components/dropdown-menu/vue/dropdown-menu.vue';
import Image from '../components/image/vue/image.vue';
import Nav from '../components/nav/vue/nav.vue';
import Password from '../components/password/vue/password.vue';
import Scheme from '../components/scheme/vue/scheme.vue';
import Select from '../components/select/vue/select.vue';
import SelectOption from '../components/select/vue/select-option.vue';
import Share from '../components/share/vue/share.vue';
import Slider from '../components/slider/vue/slider.vue';
import Toaster from '../components/toast/vue/toaster.vue';

const date = ref<Date | null>(null);
const open = ref(false);
</script>

<template>
  <!-- @vue-expect-error Accordion has no collapsible prop -->
  <Accordion :heading-level="3" collapsible />

  <!-- @vue-expect-error Card has no href prop: the link carries it -->
  <Card href="/projects"><h3><CardLink href="/projects">Projects</CardLink></h3></Card>

  <!-- @vue-expect-error Datepicker has no format prop -->
  <Datepicker v-model="date" label="Date" format="dd/MM/yyyy" />

  <!-- @vue-expect-error Dialog has no modal prop: it is always modal -->
  <Dialog :open="open" title="Settings" modal @close="open = false" />

  <!-- @vue-expect-error DropdownMenu has no placement prop -->
  <DropdownMenu placement="bottom" />

  <!-- @vue-expect-error Image has no caption prop -->
  <Image src="/x.jpg" alt="Team photo from May 2026" caption="The team" />

  <!-- @vue-expect-error Nav has no sticky prop -->
  <Nav aria-label="Main" sticky />

  <!-- @vue-expect-error Password has no strength prop -->
  <Password label="Password" autocomplete="current-password" strength />

  <!-- @vue-expect-error Scheme has no theme prop -->
  <Scheme theme="dark" />

  <!-- @vue-expect-error Select has no searchable prop -->
  <Select aria-label="Country" searchable><SelectOption value="be">Belgium</SelectOption></Select>

  <!-- @vue-expect-error Share has no network prop -->
  <Share network="mastodon">Share</Share>

  <!-- @vue-expect-error Slider has no marks prop -->
  <Slider aria-label="Volume" :marks="[0, 50, 100]" />

  <!-- @vue-expect-error Toaster has no theme prop -->
  <Toaster theme="dark" />
</template>

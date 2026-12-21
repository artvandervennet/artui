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
import CheckboxGroup from '../components/checkbox-group/vue/checkbox-group.vue';
import Combobox from '../components/combobox/vue/combobox.vue';
import Datepicker from '../components/datepicker/vue/datepicker.vue';
import Dialog from '../components/dialog/vue/dialog.vue';
import Disclosure from '../components/disclosure/vue/disclosure.vue';
import DropdownMenu from '../components/dropdown-menu/vue/dropdown-menu.vue';
import Field from '../components/field/vue/field.vue';
import Image from '../components/image/vue/image.vue';
import Nav from '../components/nav/vue/nav.vue';
import Password from '../components/password/vue/password.vue';
import Popover from '../components/popover/vue/popover.vue';
import RadioGroup from '../components/radio-group/vue/radio-group.vue';
import Scheme from '../components/scheme/vue/scheme.vue';
import Select from '../components/select/vue/select.vue';
import SelectOption from '../components/select/vue/select-option.vue';
import Share from '../components/share/vue/share.vue';
import Slider from '../components/slider/vue/slider.vue';
import Switch from '../components/switch/vue/switch.vue';
import Tabs from '../components/tabs/vue/tabs.vue';
import Toggle from '../components/toggle/vue/toggle.vue';
import Toaster from '../components/toast/vue/toaster.vue';

const date = ref<Date | null>(null);
const open = ref(false);
</script>

<template>
  <!-- @vue-expect-error Accordion has no collapsible prop -->
  <Accordion :heading-level="3" collapsible />

  <!-- @vue-expect-error Card has no href prop: the link carries it -->
  <Card href="/projects"><h3><CardLink href="/projects">Projects</CardLink></h3></Card>

  <!-- @vue-expect-error CheckboxGroup has no columns prop -->
  <CheckboxGroup legend="Toppings" :columns="2" />

  <!-- @vue-expect-error Combobox has no searchable prop -->
  <Combobox label="City" searchable />

  <!-- @vue-expect-error Datepicker has no format prop -->
  <Datepicker v-model="date" label="Date" format="dd/MM/yyyy" />

  <!-- @vue-expect-error Dialog has no modal prop: it is always modal -->
  <Dialog :open="open" title="Settings" modal @close="open = false" />

  <!-- @vue-expect-error Disclosure has no animated prop -->
  <Disclosure summary="Show filters" animated>Colour and size</Disclosure>

  <!-- @vue-expect-error DropdownMenu has no placement prop -->
  <DropdownMenu placement="bottom" />

  <!-- @vue-expect-error Field has no required prop: the control carries it -->
  <Field label="Email" required><input type="email" autocomplete="email"></Field>

  <!-- @vue-expect-error Image has no caption prop -->
  <Image src="/x.jpg" alt="Team photo from May 2026" caption="The team" />

  <!-- @vue-expect-error Nav has no sticky prop -->
  <Nav aria-label="Main" sticky />

  <!-- @vue-expect-error Password has no strength prop -->
  <Password label="Password" autocomplete="current-password" strength />

  <!-- @vue-expect-error Popover has no modal prop -->
  <Popover id="delivery" modal>Delivered on Tuesday.</Popover>

  <!-- @vue-expect-error RadioGroup has no multiple prop -->
  <RadioGroup legend="Delivery" multiple />

  <!-- @vue-expect-error Scheme has no theme prop -->
  <Scheme theme="dark" />

  <!-- @vue-expect-error Select has no searchable prop -->
  <Select aria-label="Country" searchable><SelectOption value="be">Belgium</SelectOption></Select>

  <!-- @vue-expect-error Share has no network prop -->
  <Share network="mastodon">Share</Share>

  <!-- @vue-expect-error Slider has no marks prop -->
  <Slider aria-label="Volume" :marks="[0, 50, 100]" />

  <!-- @vue-expect-error Switch has no variant prop -->
  <Switch label="Notifications" variant="ios" />

  <!-- @vue-expect-error Tabs has no variant prop -->
  <Tabs default-value="profile" variant="pills" />

  <!-- @vue-expect-error Toggle has no variant prop -->
  <Toggle label="Like" variant="outline" />

  <!-- @vue-expect-error Toaster has no theme prop -->
  <Toaster theme="dark" />
</template>

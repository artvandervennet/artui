<!--
  Type-only test file, checked by `pnpm typecheck:vue` (vue-tsc). Every line
  marked @vue-expect-error MUST be an error: if vue-tsc stops flagging one,
  the directive is unused and the check fails. Each one differs from a valid
  use above it in one thing only, so the error comes from the rule.
-->
<script setup lang="ts">
import { ref } from 'vue';

import Tab from '../../../components/tabs/vue/tab.vue';
import TabList from '../../../components/tabs/vue/tab-list.vue';
import TabPanel from '../../../components/tabs/vue/tab-panel.vue';
import Tabs from '../../../components/tabs/vue/tabs.vue';

const tab = ref('profile');
</script>

<template>
  <!-- Bound with v-model. -->
  <Tabs v-model="tab">
    <TabList aria-label="Account">
      <Tab value="profile">Profile</Tab>
      <Tab value="security" disabled>Security</Tab>
      <Tab value="search" aria-label="Search"><svg aria-hidden="true" /></Tab>
    </TabList>
    <TabPanel value="profile">Profile settings</TabPanel>
    <TabPanel value="security">Security settings</TabPanel>
    <TabPanel value="search">Search</TabPanel>
  </Tabs>

  <!-- Uncontrolled, with every option. -->
  <Tabs default-value="profile" orientation="vertical" activation="manual" class="account" @update:model-value="(value: string) => value">
    <TabList aria-labelledby="account-heading" class="list" />
  </Tabs>

  <!-- @vue-expect-error the server HTML needs to know the selected tab: use v-model or defaultValue -->
  <Tabs />

  <!-- @vue-expect-error v-model and defaultValue together: pick one -->
  <Tabs v-model="tab" default-value="profile" />

  <!-- @vue-expect-error orientation is "horizontal" or "vertical" -->
  <Tabs v-model="tab" orientation="diagonal" />

  <!-- @vue-expect-error activation is "automatic" or "manual" -->
  <Tabs v-model="tab" activation="hover" />

  <!-- @vue-expect-error bind the selected tab with v-model, not a value attribute -->
  <Tabs v-model="tab" value="profile" />

  <!-- @vue-expect-error the tab list needs an accessible name -->
  <TabList />

  <!-- @vue-expect-error the tab list takes one name source, not both -->
  <TabList aria-label="Account" aria-labelledby="account-heading" />

  <!-- @vue-expect-error every tab needs a value to pair it with its panel -->
  <Tab>Profile</Tab>

  <!-- @vue-expect-error a tab takes aria-label or aria-labelledby, not both -->
  <Tab value="profile" aria-label="Profile" aria-labelledby="profile-label" />

  <!-- @vue-expect-error the element owns aria-selected -->
  <Tab value="profile" aria-selected="true">Profile</Tab>

  <!-- @vue-expect-error the tab stays a type="button" -->
  <Tab value="profile" type="submit">Profile</Tab>

  <!-- @vue-expect-error every panel needs the value of its tab -->
  <TabPanel>Profile settings</TabPanel>

  <!-- @vue-expect-error the element owns hidden -->
  <TabPanel value="profile" hidden>Profile settings</TabPanel>
</template>

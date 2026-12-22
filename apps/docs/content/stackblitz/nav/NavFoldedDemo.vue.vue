<script setup lang="ts">
import { ref } from 'vue';

import Nav from '@/components/ui/vue/nav.vue';
import NavItem from '@/components/ui/vue/nav-item.vue';
import NavLinks from '@/components/ui/vue/nav-links.vue';
import NavToggle from '@/components/ui/vue/nav-toggle.vue';

const status = ref('');
</script>

<template>
  <Nav aria-label="Main" @open-change="(open) => (status = open ? 'Menu open.' : 'Menu closed.')">
    <NavToggle />
    <NavLinks>
      <NavItem><a href="/" aria-current="page">Home</a></NavItem>
      <NavItem><a href="/work">Work</a></NavItem>
      <NavItem><a href="/about">About</a></NavItem>
      <NavItem fold><button type="button" @click="status = 'Logged out.'">Log out</button></NavItem>
    </NavLinks>
  </Nav>
  <output>{{ status }}</output>
</template>

<style>
artui-nav > nav > button[command="--toggle"] {
  display: inline-flex;
}
</style>

<script setup lang="ts">
import { ref } from 'vue';

import Nav from '@/components/ui/vue/nav.vue';
import NavItem from '@/components/ui/vue/nav-item.vue';
import NavLinks from '@/components/ui/vue/nav-links.vue';

const sections = [
  { id: 'principles', title: 'Principles' },
  { id: 'pigments', title: 'Pigments' },
  { id: 'brushes', title: 'Brushes' },
];

const current = ref('');
</script>

<template>
  <div class="sticky">
    <Nav aria-label="On this page" spy @current-change="(link) => (current = link?.hash ?? '')">
      <NavLinks>
        <NavItem><a href="#principles">Principles</a></NavItem>
        <NavItem><a href="#pigments">Pigments</a></NavItem>
        <NavItem><a href="#brushes">Brushes</a></NavItem>
      </NavLinks>
    </Nav>
    <output>{{ current ? `Current section: ${current}` : '' }}</output>
  </div>
  <section v-for="section in sections" :id="section.id" :key="section.id">
    <h2>{{ section.title }}</h2>
    <p>Scroll the page: the link to this section becomes current as it crosses the top quarter of the window.</p>
  </section>
</template>

<style>
.sticky {
  position: sticky;
  top: 0;
  background: Canvas;
}

section {
  min-height: 80vh;
  scroll-margin-top: 6rem;
}
</style>

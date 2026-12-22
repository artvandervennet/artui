<script setup lang="ts">
import SkipLink from '@/components/ui/vue/skip-link.vue';
</script>

<template>
  <SkipLink href="#main" label="Skip to main content" />
  <header>
    <nav aria-label="Site">
      <a href="#docs">Docs</a>
      <a href="#getting-started">Getting started</a>
      <a href="#principles">Principles</a>
      <a href="#faq">FAQ</a>
    </nav>
  </header>
  <main id="main">
    <p>The main content starts here.</p>
  </main>
</template>

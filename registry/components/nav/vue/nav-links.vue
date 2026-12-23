<script setup lang="ts">
/**
 * The list of a Nav's links, right after NavToggle: the element the toggle
 * opens while the links are folded. Holds NavItem elements. `class` goes on
 * the `<ul>`.
 */
import { useRequiredInject } from '../../../lib/vue/use-required-inject';
import { NAV_CONTEXT } from './nav.vue';

const { linksId } = useRequiredInject(NAV_CONTEXT, '[artui] <NavLinks> must be rendered inside <Nav>.');
</script>

<template>
  <ul :id="linksId"><slot /></ul>
</template>

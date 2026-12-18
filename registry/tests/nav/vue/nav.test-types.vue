<!--
  Type-only test file, checked by `pnpm typecheck:vue` (vue-tsc). Every line
  marked @vue-expect-error MUST be an error: if vue-tsc stops flagging one,
  the directive is unused and the check fails. Each one differs from a valid
  use above it in one thing only, so the error comes from the rule.
-->
<script setup lang="ts">
import Nav from '../../../components/nav/vue/nav.vue';
import NavItem from '../../../components/nav/vue/nav-item.vue';
import NavLinks from '../../../components/nav/vue/nav-links.vue';
import NavToggle from '../../../components/nav/vue/nav-toggle.vue';

const noop = (): void => {};
</script>

<template>
  <Nav aria-label="Main" spy @open-change="noop" @current-change="noop">
    <NavToggle />
    <NavLinks>
      <NavItem><a href="#about">About</a></NavItem>
      <NavItem fold><button type="button">Log out</button></NavItem>
    </NavLinks>
  </Nav>
  <Nav aria-labelledby="nav-title"><NavLinks /></Nav>
  <Nav aria-label="Main"><NavToggle>Menü</NavToggle><NavLinks /></Nav>
  <Nav aria-label="Main"><NavToggle aria-label="Open the menu" /><NavLinks /></Nav>

  <!-- @vue-expect-error a nav needs a name: aria-label or aria-labelledby -->
  <Nav><NavLinks /></Nav>

  <!-- @vue-expect-error aria-label and aria-labelledby together: keep one -->
  <Nav aria-label="Main" aria-labelledby="nav-title"><NavLinks /></Nav>

  <!-- @vue-expect-error an empty name says nothing -->
  <Nav aria-label=""><NavLinks /></Nav>

  <!-- @vue-expect-error "Navigation" repeats the role screen readers already announce -->
  <Nav aria-label="Navigation"><NavLinks /></Nav>

  <Nav aria-label="Main">
    <!-- @vue-expect-error aria-label and aria-labelledby together on the toggle -->
    <NavToggle aria-label="Open the menu" aria-labelledby="menu-label" />
    <!-- @vue-expect-error the toggle owns its command -->
    <NavToggle command="show-modal" />
    <!-- @vue-expect-error the toggle owns type -->
    <NavToggle type="submit" />
    <NavLinks />
  </Nav>
</template>

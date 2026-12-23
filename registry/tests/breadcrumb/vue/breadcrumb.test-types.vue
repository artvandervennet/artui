<!--
  Type-only test file, checked by `pnpm typecheck:vue` (vue-tsc). Every line
  marked @vue-expect-error MUST be an error: if vue-tsc stops flagging one,
  the directive is unused and the check fails. Each one differs from a valid
  use above it in one thing only, so the error comes from the rule.
-->
<script setup lang="ts">
import Breadcrumb from '../../../components/breadcrumb/vue/breadcrumb.vue';
import BreadcrumbItem from '../../../components/breadcrumb/vue/breadcrumb-item.vue';
</script>

<template>
  <Breadcrumb aria-label="Breadcrumb" collapse class="trail">
    <BreadcrumbItem href="/" label="Home" class="home" />
    <BreadcrumbItem href="/guides" label="Guides" current />
  </Breadcrumb>
  <Breadcrumb aria-labelledby="trail-title"><BreadcrumbItem href="/" label="Home" /></Breadcrumb>

  <!-- @vue-expect-error a trail needs a name: aria-label or aria-labelledby -->
  <Breadcrumb><BreadcrumbItem href="/" label="Home" /></Breadcrumb>

  <!-- @vue-expect-error aria-label and aria-labelledby together: keep one -->
  <Breadcrumb aria-label="Breadcrumb" aria-labelledby="trail-title"><BreadcrumbItem href="/" label="Home" /></Breadcrumb>

  <!-- @vue-expect-error an empty name says nothing -->
  <Breadcrumb aria-label=""><BreadcrumbItem href="/" label="Home" /></Breadcrumb>

  <!-- @vue-expect-error "Navigation" repeats the role screen readers already announce -->
  <Breadcrumb aria-label="Navigation"><BreadcrumbItem href="/" label="Home" /></Breadcrumb>

  <Breadcrumb aria-label="Breadcrumb">
    <!-- @vue-expect-error every step is a link: href is required -->
    <BreadcrumbItem label="Home" />
    <!-- @vue-expect-error a link needs text -->
    <BreadcrumbItem href="/guides" />
    <!-- @vue-expect-error an empty label says nothing -->
    <BreadcrumbItem href="/guides" label="" />
    <!-- @vue-expect-error current sets aria-current -->
    <BreadcrumbItem href="/guides" label="Guides" aria-current="page" />
  </Breadcrumb>
</template>

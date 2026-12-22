<script setup lang="ts">
import Breadcrumb from '@/components/ui/vue/breadcrumb.vue';
import BreadcrumbItem from '@/components/ui/vue/breadcrumb-item.vue';
</script>

<template>
  <Breadcrumb aria-label="Breadcrumb">
    <BreadcrumbItem href="/" label="Home" />
    <BreadcrumbItem href="/docs" label="Docs" />
    <BreadcrumbItem href="/docs/components/breadcrumb" label="Breadcrumb" current />
  </Breadcrumb>
</template>

<style>
artui-breadcrumb {
  --artui-breadcrumb-separator: "›";
}
</style>

<!--
  Type-only test file, checked by `pnpm typecheck:vue` (vue-tsc). Every line
  marked @vue-expect-error MUST be an error: if vue-tsc stops flagging one,
  the directive is unused and the check fails. Each one differs from a valid
  use above it in one thing only, so the error comes from the rule.
-->
<script setup lang="ts">
import { ref } from 'vue';

import Pagination from '../../../components/pagination/vue/pagination.vue';

const page = ref(4);
const getHref = (target: number): string => `?page=${target}`;
const translated: string = 'Pagina {page}';
</script>

<template>
  <Pagination aria-label="Pagination" :page="4" :page-count="12" :get-href="getHref" />
  <Pagination aria-labelledby="pages-title" :page="4" :page-count="12" :get-href="getHref" />
  <Pagination aria-label="Pagination" :page="page" :page-count="12" results="results" @page-change="page = $event" />
  <Pagination
    aria-label="Paginering"
    :page="4"
    :page-count="12"
    :sibling-count="2"
    :boundary-count="0"
    :get-href="getHref"
    previous-label="Vorige"
    next-label="Volgende"
    page-label="Pagina {page}"
    jump-label="Ga naar pagina"
  />
  <Pagination aria-label="Paginering" :page="4" :page-count="12" :get-href="getHref" :page-label="translated" />

  <!-- @vue-expect-error a pagination needs a name: aria-label or aria-labelledby -->
  <Pagination :page="4" :page-count="12" :get-href="getHref" />

  <!-- @vue-expect-error aria-label and aria-labelledby together: keep one -->
  <Pagination aria-label="Pagination" aria-labelledby="pages-title" :page="4" :page-count="12" :get-href="getHref" />

  <!-- @vue-expect-error an empty name says nothing -->
  <Pagination aria-label="" :page="4" :page-count="12" :get-href="getHref" />

  <!-- @vue-expect-error "Navigation" repeats the role screen readers already announce -->
  <Pagination aria-label="Navigation" :page="4" :page-count="12" :get-href="getHref" />

  <!-- @vue-expect-error links or buttons: get-href or @page-change is required -->
  <Pagination aria-label="Pagination" :page="4" :page-count="12" />

  <!-- @vue-expect-error links move focus to the new page themselves: results is for buttons -->
  <Pagination aria-label="Pagination" :page="4" :page-count="12" :get-href="getHref" results="results" />

  <!-- @vue-expect-error page-count is required -->
  <Pagination aria-label="Pagination" :page="4" :get-href="getHref" />

  <!-- @vue-expect-error every page would get the same name without {page} -->
  <Pagination aria-label="Pagination" :page="4" :page-count="12" :get-href="getHref" page-label="Go to page" />

  <!-- @vue-expect-error Previous is an icon: an empty previous-label leaves it without a name -->
  <Pagination aria-label="Pagination" :page="4" :page-count="12" :get-href="getHref" previous-label="" />

  <!-- @vue-expect-error "…" says nothing: an empty jump-label leaves its button without a name -->
  <Pagination aria-label="Pagination" :page="4" :page-count="12" :get-href="getHref" jump-label="" />
</template>

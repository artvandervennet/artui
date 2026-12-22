<script setup lang="ts">
import { ref } from 'vue';

import Pagination from '@/components/ui/vue/pagination.vue';

const PAINTERS = [
  'Bruegel',
  'Van Eyck',
  'Rubens',
  'Memling',
  'Bosch',
  'Ensor',
  'Magritte',
  'Delvaux',
  'Permeke',
  'Van Dyck',
  'Jordaens',
  'Khnopff',
];

const page = ref(1);
</script>

<template>
  <h2 id="results">Painters, page {{ page }} of 4</h2>
  <ul>
    <li v-for="name in PAINTERS.slice((page - 1) * 3, page * 3)" :key="name">{{ name }}</li>
  </ul>
  <Pagination aria-label="Pagination" :page="page" :page-count="4" results="results" @page-change="page = $event" />
</template>

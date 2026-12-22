<script setup lang="ts">
import { ref } from 'vue';

import Card from '@/components/ui/vue/card.vue';
import CardLink from '@/components/ui/vue/card-link.vue';

const message = ref('');

async function copyTitle() {
  await navigator.clipboard.writeText('Solid notes');
  message.value = 'Title copied';
}
</script>

<template>
  <Card>
    <h3><CardLink href="/work/solid-notes">Solid notes</CardLink></h3>
    <p>A notes app that keeps your data in your own pod.</p>
    <p>Made with <a href="https://solidproject.org">the Solid community</a></p>
    <button type="button" @click="copyTitle">Copy title</button>
  </Card>
  <p role="status">{{ message }}</p>
</template>

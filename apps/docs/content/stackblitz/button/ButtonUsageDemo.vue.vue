<script setup lang="ts">
import { ref } from 'vue';

import Button from '@/components/ui/vue/button.vue';

const count = ref(0);

function addToBasket() {
  count.value += 1;
}
</script>

<template>
  <Button label="Add to basket" @click="addToBasket" />
  <p>In basket: {{ count }}</p>
</template>

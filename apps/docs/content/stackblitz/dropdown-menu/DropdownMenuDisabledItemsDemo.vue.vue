<script setup lang="ts">
import { ref } from 'vue';

import DropdownMenu from '@/components/ui/vue/dropdown-menu.vue';
import DropdownMenuContent from '@/components/ui/vue/dropdown-menu-content.vue';
import DropdownMenuItem from '@/components/ui/vue/dropdown-menu-item.vue';
import DropdownMenuTrigger from '@/components/ui/vue/dropdown-menu-trigger.vue';

const result = ref('');

function publish() {
  result.value = 'Published.';
}

function archive() {
  result.value = 'Archived.';
}
</script>

<template>
  <DropdownMenu>
    <DropdownMenuTrigger>Actions</DropdownMenuTrigger>
    <DropdownMenuContent>
      <DropdownMenuItem @select="publish">Publish</DropdownMenuItem>
      <DropdownMenuItem disabled @select="archive">Archive (unavailable)</DropdownMenuItem>
    </DropdownMenuContent>
  </DropdownMenu>
  <output>{{ result }}</output>
</template>

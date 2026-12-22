<script setup lang="ts">
import { ref } from 'vue';

import DropdownMenu from '@/components/ui/vue/dropdown-menu.vue';
import DropdownMenuContent from '@/components/ui/vue/dropdown-menu-content.vue';
import DropdownMenuContextTrigger from '@/components/ui/vue/dropdown-menu-context-trigger.vue';
import DropdownMenuItem from '@/components/ui/vue/dropdown-menu-item.vue';

const result = ref('');

function openFile() {
  result.value = 'report.pdf opened.';
}

function rename() {
  result.value = 'report.pdf renamed.';
}

function remove() {
  result.value = 'report.pdf deleted.';
}
</script>

<template>
  <DropdownMenu>
    <DropdownMenuContextTrigger menu-label="File actions">
      <button type="button" @click="openFile">report.pdf</button>
    </DropdownMenuContextTrigger>
    <DropdownMenuContent>
      <DropdownMenuItem @select="rename">Rename</DropdownMenuItem>
      <DropdownMenuItem @select="remove">Delete</DropdownMenuItem>
    </DropdownMenuContent>
  </DropdownMenu>
  <output>{{ result }}</output>
</template>

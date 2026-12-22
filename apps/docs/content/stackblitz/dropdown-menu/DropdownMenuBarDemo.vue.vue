<script setup lang="ts">
import { ref } from 'vue';

import DropdownMenu from '@/components/ui/vue/dropdown-menu.vue';
import DropdownMenuBar from '@/components/ui/vue/dropdown-menu-bar.vue';
import DropdownMenuContent from '@/components/ui/vue/dropdown-menu-content.vue';
import DropdownMenuItem from '@/components/ui/vue/dropdown-menu-item.vue';
import DropdownMenuTrigger from '@/components/ui/vue/dropdown-menu-trigger.vue';

const result = ref('');

function newDocument() {
  result.value = 'New document.';
}

function save() {
  result.value = 'Saved.';
}

function undo() {
  result.value = 'Undone.';
}

function redo() {
  result.value = 'Redone.';
}
</script>

<template>
  <DropdownMenuBar aria-label="Document">
    <DropdownMenu>
      <DropdownMenuTrigger>File</DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuItem @select="newDocument">New</DropdownMenuItem>
        <DropdownMenuItem @select="save">Save</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
    <DropdownMenu>
      <DropdownMenuTrigger>Edit</DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuItem @select="undo">Undo</DropdownMenuItem>
        <DropdownMenuItem @select="redo">Redo</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  </DropdownMenuBar>
  <output>{{ result }}</output>
</template>

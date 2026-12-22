<script setup lang="ts">
import { ref } from 'vue';

import DropdownMenu from '@/components/ui/vue/dropdown-menu.vue';
import DropdownMenuContent from '@/components/ui/vue/dropdown-menu-content.vue';
import DropdownMenuItem from '@/components/ui/vue/dropdown-menu-item.vue';
import DropdownMenuSub from '@/components/ui/vue/dropdown-menu-sub.vue';
import DropdownMenuSubContent from '@/components/ui/vue/dropdown-menu-sub-content.vue';
import DropdownMenuSubTrigger from '@/components/ui/vue/dropdown-menu-sub-trigger.vue';
import DropdownMenuTrigger from '@/components/ui/vue/dropdown-menu-trigger.vue';

const result = ref('');

function openProfile() {
  result.value = 'Profile opened.';
}

function setTheme(theme: 'light' | 'dark') {
  result.value = `Theme set to ${theme}.`;
}
</script>

<template>
  <DropdownMenu>
    <DropdownMenuTrigger>Account</DropdownMenuTrigger>
    <DropdownMenuContent>
      <DropdownMenuItem @select="openProfile">Profile</DropdownMenuItem>
      <DropdownMenuSub>
        <DropdownMenuSubTrigger>Preferences</DropdownMenuSubTrigger>
        <DropdownMenuSubContent>
          <DropdownMenuItem @select="setTheme('light')">Light theme</DropdownMenuItem>
          <DropdownMenuItem @select="setTheme('dark')">Dark theme</DropdownMenuItem>
        </DropdownMenuSubContent>
      </DropdownMenuSub>
    </DropdownMenuContent>
  </DropdownMenu>
  <output>{{ result }}</output>
</template>

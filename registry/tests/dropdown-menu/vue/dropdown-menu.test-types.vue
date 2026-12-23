<!--
  Type-only test file, checked by `pnpm typecheck:vue` (vue-tsc). Every line
  marked @vue-expect-error MUST be an error: if vue-tsc stops flagging one,
  the directive is unused and the check fails. Each one differs from a valid
  use above it in one thing only, so the error comes from the rule.

  The React types also reject a trigger or sub-trigger without a name, and a
  trigger with both text and aria-label. Both depend on the slot, which
  vue-tsc cannot require or forbid; the element reports them in development.
-->
<script setup lang="ts">
import { ref } from 'vue';

import DropdownMenu from '../../../components/dropdown-menu/vue/dropdown-menu.vue';
import DropdownMenuBar from '../../../components/dropdown-menu/vue/dropdown-menu-bar.vue';
import DropdownMenuContextTrigger from '../../../components/dropdown-menu/vue/dropdown-menu-context-trigger.vue';
import DropdownMenuContent from '../../../components/dropdown-menu/vue/dropdown-menu-content.vue';
import DropdownMenuItem from '../../../components/dropdown-menu/vue/dropdown-menu-item.vue';
import DropdownMenuSeparator from '../../../components/dropdown-menu/vue/dropdown-menu-separator.vue';
import DropdownMenuSub from '../../../components/dropdown-menu/vue/dropdown-menu-sub.vue';
import DropdownMenuSubContent from '../../../components/dropdown-menu/vue/dropdown-menu-sub-content.vue';
import DropdownMenuSubTrigger from '../../../components/dropdown-menu/vue/dropdown-menu-sub-trigger.vue';
import DropdownMenuTrigger from '../../../components/dropdown-menu/vue/dropdown-menu-trigger.vue';

const open = ref(false);
const noop = (): void => {};
</script>

<template>
  <!-- Trigger with visible text, items, a separator and a submenu -->
  <DropdownMenu>
    <DropdownMenuTrigger>Account</DropdownMenuTrigger>
    <DropdownMenuContent class="account-menu">
      <DropdownMenuItem @select="noop">Profile</DropdownMenuItem>
      <DropdownMenuItem disabled @select="noop">Billing</DropdownMenuItem>
      <DropdownMenuSeparator />
      <DropdownMenuSub>
        <DropdownMenuSubTrigger>Preferences</DropdownMenuSubTrigger>
        <DropdownMenuSubContent>
          <DropdownMenuItem @select="noop">Light</DropdownMenuItem>
        </DropdownMenuSubContent>
      </DropdownMenuSub>
    </DropdownMenuContent>
  </DropdownMenu>

  <!-- Controlled with v-model:open, or one-way with :open -->
  <DropdownMenu v-model:open="open">
    <DropdownMenuTrigger>Account</DropdownMenuTrigger>
  </DropdownMenu>
  <DropdownMenu :open="open" @update:open="(value) => (open = value)">
    <DropdownMenuTrigger>Account</DropdownMenuTrigger>
  </DropdownMenu>

  <!-- A context menu, named by menuLabel -->
  <DropdownMenu>
    <DropdownMenuContextTrigger menu-label="File actions"><button type="button">report.pdf</button></DropdownMenuContextTrigger>
  </DropdownMenu>

  <!-- A menubar, named by aria-label or aria-labelledby -->
  <DropdownMenuBar aria-label="Document">
    <DropdownMenu><DropdownMenuTrigger>File</DropdownMenuTrigger></DropdownMenu>
  </DropdownMenuBar>
  <DropdownMenuBar aria-labelledby="document-heading" />

  <!-- Trigger names from aria-label or aria-labelledby -->
  <DropdownMenuTrigger aria-label="User menu" />
  <DropdownMenuTrigger aria-labelledby="external-label" class="icon-trigger" disabled />
  <DropdownMenuSubTrigger aria-label="Preferences" />

  <!-- @vue-expect-error aria-label and aria-labelledby together: mutually exclusive -->
  <DropdownMenuTrigger aria-label="User menu" aria-labelledby="external-label" />

  <!-- @vue-expect-error aria-label and aria-labelledby together on a sub-trigger -->
  <DropdownMenuSubTrigger aria-label="Preferences" aria-labelledby="external-label" />

  <!-- @vue-expect-error the trigger owns type -->
  <DropdownMenuTrigger type="submit">Account</DropdownMenuTrigger>

  <!-- @vue-expect-error the trigger owns aria-expanded -->
  <DropdownMenuTrigger aria-expanded="true">Account</DropdownMenuTrigger>

  <!-- @vue-expect-error the trigger owns the id the menu's aria-labelledby points at -->
  <DropdownMenuTrigger id="account">Account</DropdownMenuTrigger>

  <!-- @vue-expect-error the sub-trigger owns the command -->
  <DropdownMenuSubTrigger command="show-popover">Preferences</DropdownMenuSubTrigger>

  <!-- @vue-expect-error the content owns the id the trigger points at -->
  <DropdownMenuContent id="account-menu"><DropdownMenuItem @select="noop">Profile</DropdownMenuItem></DropdownMenuContent>

  <!-- @vue-expect-error the sub-content owns the id the sub-trigger points at -->
  <DropdownMenuSubContent id="theme-menu"><DropdownMenuItem @select="noop">Light</DropdownMenuItem></DropdownMenuSubContent>

  <!-- @vue-expect-error the item owns type -->
  <DropdownMenuItem type="submit" @select="noop">Profile</DropdownMenuItem>

  <!-- @vue-expect-error a select listener is required on Item -->
  <DropdownMenuItem>Profile</DropdownMenuItem>

  <!-- @vue-expect-error a context menu needs menuLabel -->
  <DropdownMenuContextTrigger><button type="button">report.pdf</button></DropdownMenuContextTrigger>

  <!-- @vue-expect-error a menubar needs a name -->
  <DropdownMenuBar />

  <!-- @vue-expect-error aria-label and aria-labelledby together on a menubar -->
  <DropdownMenuBar aria-label="Document" aria-labelledby="document-heading" />

  <!-- @vue-expect-error the menubar owns its role -->
  <DropdownMenuBar aria-label="Document" role="toolbar" />

  <!-- @vue-expect-error the trigger owns its role -->
  <DropdownMenuTrigger role="menuitem">Account</DropdownMenuTrigger>

  <!-- @vue-expect-error open is a boolean -->
  <DropdownMenu open="true"><DropdownMenuTrigger>Account</DropdownMenuTrigger></DropdownMenu>
</template>

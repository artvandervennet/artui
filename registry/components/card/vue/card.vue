<script lang="ts">
/**
 * Vue layer for `<artui-card>`. It renders the element around the slot, so
 * the content is in the server HTML and its link works before hydration.
 * Mark the link the whole card follows with CardLink. `class` and other
 * attributes go to `<artui-card>`; vue-tsc rejects `role` and `tabindex`,
 * because the card takes no focus and has no role of its own.
 *
 *   <Card>
 *     <h3><CardLink href="/work/solid-notes">Solid notes</CardLink></h3>
 *     <p>A notes app that keeps your data in your own pod.</p>
 *   </Card>
 */
import type { InjectionKey } from 'vue';

export type CardProps = {
  /** The card takes no focus: its link does. */
  tabindex?: never;
  /** The card has no role: its link is the one thing to activate. */
  role?: never;
};

export const CARD_CONTEXT: InjectionKey<true> = Symbol('artui-card');
</script>

<script setup lang="ts">
import { provide } from 'vue';

import '../card-element';

// Declared, so a role or tabindex passed anyway is dropped, not rendered.
defineProps<CardProps>();
provide(CARD_CONTEXT, true);
</script>

<template>
  <component :is="'artui-card'"><slot /></component>
</template>

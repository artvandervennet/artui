<script lang="ts">
/**
 * Vue layer for `<artui-scheme>`: one button that moves the page from the
 * system's colour scheme to light, to dark and back. SchemeChoice is the
 * same switch as three radios in a fieldset.
 *
 *   <Scheme remember @scheme-change="handleScheme" />
 *
 * The markup is the same on the server and in every browser: the element
 * writes the button's name and the host's `data-scheme` once it runs, so a
 * remembered scheme never causes a hydration mismatch. Put `SCHEME_SCRIPT`
 * from `scheme-script.ts` in <head> so the page itself paints in that scheme.
 * `class` and other attributes go to the host.
 */
import type { AccessibleText } from '../../../lib/a11y-types';

/** A sentence for the button's name; `{scheme}` is required, `{next}` optional. */
export type SchemeButtonLabel = `${string}{scheme}${string}`;

export type SchemeProps<A extends string, L extends string, D extends string> = {
  /** Save the choice in localStorage and follow choices made in other tabs. */
  remember?: boolean;
  /** localStorage key. Default "artui-scheme". */
  storageKey?: string;
  /** Attribute on <html> that holds the scheme. Default "data-scheme". */
  attribute?: string;
  /** The button's name. Default "Colour scheme: {scheme}. Switch to {next}." */
  buttonLabel?: SchemeButtonLabel;
  /** Name of the system scheme. Default "System". */
  autoLabel?: AccessibleText<A>;
  /** Default "Light". */
  lightLabel?: AccessibleText<L>;
  /** Default "Dark". */
  darkLabel?: AccessibleText<D>;
};
</script>

<script setup lang="ts" generic="const A extends string, const L extends string, const D extends string">
import { computed } from 'vue';

import { DEFAULT_SCHEME_NAMES } from '../scheme-element';
import { SCHEMES } from '../scheme-script';

import '../scheme-element';

import type { SchemeChangeDetail } from '../scheme-element';
import type { SchemeValue } from '../scheme-script';

const props = defineProps<SchemeProps<A, L, D>>();
const emit = defineEmits<{
  /** Whenever the page's scheme changes, from this switch or any other. */
  'scheme-change': [scheme: SchemeValue];
}>();

const names = computed<Record<SchemeValue, string>>(() => ({
  auto: props.autoLabel ?? DEFAULT_SCHEME_NAMES.auto,
  light: props.lightLabel ?? DEFAULT_SCHEME_NAMES.light,
  dark: props.darkLabel ?? DEFAULT_SCHEME_NAMES.dark,
}));

function handleSchemeChange(event: Event): void {
  emit('scheme-change', (event as CustomEvent<SchemeChangeDetail>).detail.scheme);
}

// NOTE: bound as an object because vue-tsc's strictTemplates rejects data-*
// attributes, and a consumer's vue-tsc checks this file with its own options.
function getWhen(scheme: SchemeValue): Record<string, string> {
  return { 'data-artui-when': scheme };
}
</script>

<template>
  <component
    :is="'artui-scheme'"
    :remember="props.remember ? '' : undefined"
    :storage-key="props.storageKey"
    :attribute="props.attribute"
    :button-label="props.buttonLabel"
    :auto-label="props.autoLabel"
    :light-label="props.lightLabel"
    :dark-label="props.darkLabel"
    @artui-scheme-change="handleSchemeChange"
  >
    <button type="button" class="artui-scheme-button">
      <span class="artui-scheme-indicator" aria-hidden="true"></span>
      <span v-for="scheme in SCHEMES" :key="scheme" class="artui-scheme-name" v-bind="getWhen(scheme)">{{
        names[scheme]
      }}</span>
    </button>
  </component>
</template>

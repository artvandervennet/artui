<script lang="ts">
/**
 * The colour scheme switch as a fieldset of three radios: system, light and
 * dark. Native radios give the keyboard behaviour; `<artui-scheme>` keeps
 * the checked one in step with the page.
 *
 *   <SchemeChoice legend="Colour scheme" remember />
 *
 * No radio is checked in the server HTML: the server cannot know a
 * remembered scheme, so the element checks the right one once it runs and
 * hydration never disagrees. `class` and other attributes go to the host.
 */
import type { AccessibleText } from '../../../lib/a11y-types';

export type SchemeChoiceProps<G extends string, A extends string, L extends string, D extends string> = {
  /** The visible name of the radio group. */
  legend: AccessibleText<G>;
  /** Save the choice in localStorage and follow choices made in other tabs. */
  remember?: boolean;
  /** localStorage key. Default "artui-scheme". */
  storageKey?: string;
  /** Attribute on <html> that holds the scheme. Default "data-scheme". */
  attribute?: string;
  /** Name of the system scheme. Default "System". */
  autoLabel?: AccessibleText<A>;
  /** Default "Light". */
  lightLabel?: AccessibleText<L>;
  /** Default "Dark". */
  darkLabel?: AccessibleText<D>;
};
</script>

<script
  setup
  lang="ts"
  generic="const G extends string, const A extends string, const L extends string, const D extends string"
>
import { computed, useId } from 'vue';

import { DEFAULT_SCHEME_NAMES } from '../scheme-element';
import { SCHEMES } from '../scheme-script';

import '../scheme-element';

import type { SchemeChangeDetail } from '../scheme-element';
import type { SchemeValue } from '../scheme-script';

const props = defineProps<SchemeChoiceProps<G, A, L, D>>();
const emit = defineEmits<{
  /** Whenever the page's scheme changes, from this switch or any other. */
  'scheme-change': [scheme: SchemeValue];
}>();

const name = `${useId()}-scheme`;
const names = computed<Record<SchemeValue, string>>(() => ({
  auto: props.autoLabel ?? DEFAULT_SCHEME_NAMES.auto,
  light: props.lightLabel ?? DEFAULT_SCHEME_NAMES.light,
  dark: props.darkLabel ?? DEFAULT_SCHEME_NAMES.dark,
}));

function handleSchemeChange(event: Event): void {
  emit('scheme-change', (event as CustomEvent<SchemeChangeDetail>).detail.scheme);
}
</script>

<template>
  <component
    :is="'artui-scheme'"
    :remember="props.remember ? '' : undefined"
    :storage-key="props.storageKey"
    :attribute="props.attribute"
    :auto-label="props.autoLabel"
    :light-label="props.lightLabel"
    :dark-label="props.darkLabel"
    @artui-scheme-change="handleSchemeChange"
  >
    <fieldset class="artui-scheme-choice">
      <legend class="artui-scheme-legend">{{ props.legend }}</legend>
      <label v-for="scheme in SCHEMES" :key="scheme" class="artui-scheme-option">
        <input type="radio" :name="name" :value="scheme" />{{ names[scheme] }}
      </label>
    </fieldset>
  </component>
</template>

<!--
  Type-only test file, checked by `pnpm typecheck:vue` (vue-tsc). Every line
  marked @vue-expect-error MUST be an error: if vue-tsc stops flagging one,
  the directive is unused and the check fails. Each one differs from a valid
  use above it in one thing only, so the error comes from the rule.
-->
<script setup lang="ts">
import { ref } from 'vue';

import Accordion from '../../../components/accordion/vue/accordion.vue';
import AccordionHeader from '../../../components/accordion/vue/accordion-header.vue';
import AccordionItem from '../../../components/accordion/vue/accordion-item.vue';
import AccordionPanel from '../../../components/accordion/vue/accordion-panel.vue';
import AccordionTrigger from '../../../components/accordion/vue/accordion-trigger.vue';

const openOne = ref('shipping');
const openMany = ref<string[]>([]);
</script>

<template>
  <!-- Single mode is the default. -->
  <Accordion :heading-level="3">
    <AccordionItem value="shipping">
      <AccordionHeader><AccordionTrigger>Shipping</AccordionTrigger></AccordionHeader>
      <AccordionPanel>Orders ship within two days.</AccordionPanel>
    </AccordionItem>
  </Accordion>

  <!-- Controlled single mode: one value in, one value out. -->
  <Accordion :heading-level="2" type="single" model-value="shipping" @update:model-value="(value: string) => value" />
  <Accordion :heading-level="3" v-model="openOne" />
  <Accordion :heading-level="3" type="single" v-model="openOne" />

  <!-- Multiple mode: a list in, a list out. -->
  <Accordion :heading-level="6" type="multiple" :default-value="['shipping']" @update:model-value="(value: string[]) => value" />
  <Accordion :heading-level="3" type="multiple" v-model="openMany" />

  <!-- A disabled item with classes on every part. -->
  <Accordion :heading-level="3" class="faq">
    <AccordionItem value="returns" disabled class="faq-item">
      <AccordionHeader class="faq-heading"><AccordionTrigger class="faq-trigger">Returns</AccordionTrigger></AccordionHeader>
      <AccordionPanel class="faq-panel">Return within 30 days.</AccordionPanel>
    </AccordionItem>
  </Accordion>

  <!-- A trigger named by aria-label or aria-labelledby instead of text. -->
  <AccordionTrigger aria-label="Shipping" />
  <AccordionTrigger aria-labelledby="shipping-label" />

  <!-- @vue-expect-error headingLevel is required: only the page knows its outline -->
  <Accordion />

  <!-- @vue-expect-error h1 is the page title, not an accordion item -->
  <Accordion :heading-level="1" />

  <!-- @vue-expect-error there is no h7 -->
  <Accordion :heading-level="7" />

  <!-- @vue-expect-error type is "single" or "multiple" -->
  <Accordion :heading-level="3" type="many" />

  <!-- @vue-expect-error single mode takes one value, not a list -->
  <Accordion :heading-level="3" :model-value="['shipping']" />

  <!-- @vue-expect-error multiple mode takes a list, not one value -->
  <Accordion :heading-level="3" type="multiple" model-value="shipping" />

  <!-- @vue-expect-error single mode reports one value, not a list -->
  <Accordion :heading-level="3" @update:model-value="(value: string[]) => value" />

  <!-- @vue-expect-error multiple mode reports a list, not one value -->
  <Accordion :heading-level="3" type="multiple" @update:model-value="(value: string) => value" />

  <!-- @vue-expect-error single mode binds one value, not a list -->
  <Accordion :heading-level="3" v-model="openMany" />

  <!-- @vue-expect-error multiple mode binds a list, not one value -->
  <Accordion :heading-level="3" type="multiple" v-model="openOne" />

  <!-- @vue-expect-error bind the open items with v-model, not a value attribute -->
  <Accordion :heading-level="3" value="shipping" />

  <!-- @vue-expect-error every item needs a value -->
  <AccordionItem />

  <!-- @vue-expect-error a trigger takes one name source, not aria-label and aria-labelledby -->
  <AccordionTrigger aria-label="Shipping" aria-labelledby="shipping-label" />

  <!-- @vue-expect-error the trigger owns type -->
  <AccordionTrigger type="submit">Shipping</AccordionTrigger>

  <!-- @vue-expect-error the trigger owns aria-expanded -->
  <AccordionTrigger aria-expanded="true">Shipping</AccordionTrigger>

  <!-- @vue-expect-error the trigger owns the command -->
  <AccordionTrigger command="--toggle">Shipping</AccordionTrigger>

  <!-- @vue-expect-error a disabled item stays focusable: disable the item, not the button -->
  <AccordionTrigger disabled>Shipping</AccordionTrigger>
</template>

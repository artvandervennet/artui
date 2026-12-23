import type { ComponentMeta } from '../../lib/meta-types';

export const meta: ComponentMeta = {
  name: 'Card',
  description:
    'The <artui-card> custom element makes a whole card follow its one main link: the link in its heading, or the link marked data-card-link. It works in CSS alone, before and without script: the link\'s ::after covers the card, so a press anywhere is a press on the real link, with its context menu, modifier keys, middle click and URL preview, and every other link, button and form control in the card is lifted above it and keeps its own presses. Keyboard and screen reader users meet the one link; the card takes no focus and has no role. Text under the overlay cannot be selected. In React and Vue a link without an href or a name, and a vague aria-label such as "Read more", are compile errors; in development the element reports a missing or ambiguous link, a box that stops the overlay, a covered shadow-root control and a card inside a card, link or button, and warns about a vague link name.',
  status: 'beta',
  files: ['card-element.ts', 'card.css'],
  frameworks: {
    react: { files: ['react/card.tsx'], registryDependencies: ['lib/use-required-context.ts'] },
    vue: { files: ['vue/card-link.vue', 'vue/card.vue'], registryDependencies: ['lib/vue/use-required-inject.ts'] },
  },
  registryDependencies: [
    'lib/a11y-types.ts',
    'lib/accessible-name.ts',
    'lib/artui-element.ts',
    'lib/dev-report.css',
    'lib/dev-report.ts',
    'lib/dom.ts',
    'lib/wcag.ts',
  ],
  props: [
    {
      name: 'children',
      type: 'ReactNode',
      required: true,
      description: 'The card content, with one Card.Link or one link in a heading.',
    },
    {
      name: 'className',
      type: 'string',
      required: false,
      description: 'Class on <artui-card>; other attributes go there too, except role and tabIndex.',
    },
    {
      name: 'Card.Link.href',
      type: 'string',
      required: true,
      description: 'Where the link, and so the whole card, leads.',
    },
    {
      name: 'Card.Link.children',
      type: 'CardLinkText',
      required: false,
      oneOf: 'name',
      description: 'The link text; the element warns about vague text such as "Read more".',
    },
    {
      name: 'Card.Link.aria-label',
      type: 'CardLinkText',
      required: false,
      oneOf: 'name',
      description: 'Name for a link without text; not empty, a placeholder or vague.',
    },
    {
      name: 'Card.Link.aria-labelledby',
      type: 'string',
      required: false,
      oneOf: 'name',
      description: 'Id of the element that names the link, such as the card heading.',
    },
  ],
  parts: [
    { key: 'Card', react: 'Card', vue: 'Card' },
    {
      key: 'Card.Link',
      react: 'Card.Link',
      vue: 'CardLink',
      in: ['Card'],
      description: 'The <a href data-card-link> the whole card follows; other <a> attributes go on it, except tabIndex and role.',
    },
  ],
  element: {
    tag: 'artui-card',
    attributes: [],
    markup: [
      {
        element: '<a href>',
        placement: 'in a heading, or anywhere with data-card-link',
        required: true,
        needs: ['href'],
        needsOneOf: ['text', 'aria-label', 'aria-labelledby'],
        description: 'The one link the card follows; data-card-link marks it and wins over a heading link.',
      },
      {
        element: '[data-card-lift]',
        placement: 'any depth',
        required: false,
        description: 'Lifts an element above the overlay, such as text to select; presses on it no longer follow the link.',
      },
    ],
  },
  accessibility: [
    {
      wcag: '2.1.1',
      description:
        'Keyboard users reach the card through its one real link; the card itself takes no focus and adds no Tab stop. Focus on that link rings the whole card.',
    },
    {
      wcag: '2.4.4',
      description:
        'The link stands for the whole card, so its name should say where it goes on its own. Text around it may satisfy 2.4.4; the stricter 2.4.9 fails for a name such as "Read more". A vague aria-label is a type error in React and Vue, and the element warns about a vague link name in development.',
    },
    {
      wcag: '2.5.8',
      description:
        'Links and buttons inside the card are lifted above the link\'s overlay and keep their own presses. The card surrounds them, so they cannot rely on spacing: make every control that is not a link inside a sentence at least 24 by 24 CSS pixels. The element does not measure them.',
    },
    {
      wcag: '4.1.2',
      description:
        'The card adds no role. A link without a name, and a card placed inside a link or button, are reported in development.',
    },
  ],
  examples: [
    {
      name: 'Project card',
      description: 'The link in the heading becomes the target of the whole card; the author link stays its own link.',
      code: `<Card>
  <h3><Card.Link href="/work/solid-notes">Solid notes</Card.Link></h3>
  <p>A notes app that keeps your data in your own pod.</p>
  <p>Made with <a href="https://example.com/art">Art</a></p>
</Card>`,
    },
    {
      name: 'Vue',
      description:
        'Import Card from card.vue and CardLink from card-link.vue, the Vue layer files the CLI writes. The slot names the link; vue-tsc rejects a missing href, a vague aria-label and role or tabindex. No isCustomElement setting is needed.',
      code: `<script setup lang="ts">
import Card from '@/components/ui/vue/card.vue';
import CardLink from '@/components/ui/vue/card-link.vue';
</script>

<template>
  <Card>
    <h3><CardLink href="/work/solid-notes">Solid notes</CardLink></h3>
    <p>A notes app that keeps your data in your own pod.</p>
  </Card>
</template>`,
    },
    {
      name: 'Plain HTML',
      description:
        'Wrap the card content in <artui-card> and load card.css; import card-element.ts once in your bundle for the development checks. The same markup works in Svelte and Angular templates. The element has no attributes and fires no events; mark the link with data-card-link when it is not in the heading, and give a custom element with controls in its shadow root data-card-lift.',
      code: `<artui-card>
  <article>
    <h3>Solid notes</h3>
    <p>A notes app that keeps your data in your own pod.</p>
    <a href="/work/solid-notes" data-card-link>Read more<span class="visually-hidden"> about Solid notes</span></a>
  </article>
</artui-card>`,
    },
  ],
  donts: [
    {
      code: `<Card>
  <h3>Solid notes</h3>
  <Card.Link href="/work/solid-notes">Read more</Card.Link>
</Card>`,
      reason:
        '"Read more" does not say where the link goes, and a screen reader list of links reads it with nothing around it. Put the link in the heading, or name the subject: "Read more about Solid notes". The element warns about it in development; as an aria-label it is a type error.',
    },
    {
      code: `<a href="/work/solid-notes">
  <artui-card>…<a href="/credits">Credits</a></artui-card>
</a>`,
      reason:
        'A link around the card swallows every control inside it. Let the card follow its own link instead. The element reports a card inside a link or button.',
    },
    {
      code: `<artui-card>
  <h3><a href="/a">Solid notes</a> and <a href="/b">Pod tools</a></h3>
</artui-card>`,
      reason:
        'Two heading links and none marked: the card cannot tell which one a click means. Mark one with data-card-link. The element reports it in development.',
    },
  ],
};

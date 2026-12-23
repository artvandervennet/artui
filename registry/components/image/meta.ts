import type { ComponentMeta } from '../../lib/meta-types';

export const meta: ComponentMeta = {
  name: 'Image',
  description:
    'The <artui-image> custom element wraps one <img>, loads it lazily by default and requires meaningful alt text or the `decorative` attribute. In React and Vue a missing or placeholder alt is a type error; in development the element reports it in every framework.',
  status: 'stable',
  files: ['image-element.ts'],
  frameworks: { react: { files: ['react/image.tsx'] }, vue: { files: ['vue/image.vue'] } },
  registryDependencies: ['lib/artui-element.ts', 'lib/dev-report.css', 'lib/dev-report.ts', 'lib/dom.ts', 'lib/wcag.ts'],
  props: [
    {
      name: 'alt',
      type: 'SafeAlt',
      required: false,
      oneOf: 'text',
      description: 'What the image communicates; empty or placeholder text is a type error.',
    },
    {
      name: 'decorative',
      type: 'true',
      required: false,
      oneOf: 'text',
      description: 'Marks the image decorative: alt="" and role="presentation".',
    },
    {
      name: 'src',
      type: 'string',
      required: false,
      description: 'Image URL; every other <img> attribute also goes to the <img>.',
    },
    {
      name: 'loading',
      type: '"lazy" | "eager"',
      required: false,
      defaultValue: '"lazy"',
      description: 'Use "eager" for images visible on first paint.',
    },
  ],
  element: {
    tag: 'artui-image',
    attributes: [
      {
        name: 'decorative',
        type: 'boolean',
        required: false,
        description: 'Marks the image decorative; the <img> then gets alt="" and role="presentation".',
      },
    ],
    markup: [
      {
        element: '<img>',
        placement: 'inside, exactly one',
        required: true,
        needs: ['src'],
        needsOneOf: ['alt', 'decorative on the host'],
        description: 'The image; the element makes it lazy unless it has loading.',
      },
    ],
  },
  accessibility: [
    {
      wcag: '1.1.1',
      description:
        'Every image needs meaningful alt text or decorative. React and Vue reject a missing, empty or placeholder alt at compile time.',
    },
    {
      wcag: '4.1.2',
      description:
        'A decorative image gets alt="" and role="presentation", so assistive technology skips it.',
    },
  ],
  examples: [
    {
      name: 'Meaningful image',
      description: 'Standard case: describe what the image shows. The same markup works in a Vue template.',
      code: `<Image src="/team.jpg" alt="The engineering team in the Ghent office, May 2026" />`,
    },
    {
      name: 'Decorative image',
      description: 'Background photo that adds no information; opt out explicitly.',
      code: `<Image src="/hero-pattern.svg" decorative />`,
    },
    {
      name: 'Vue',
      description:
        'Import Image from image.vue, the Vue layer file the CLI writes. It takes the same props as the React component; other attributes, such as width and class, go to the <img>. vue-tsc rejects a missing, empty or placeholder alt and alt combined with decorative. No isCustomElement setting is needed.',
      code: `<script setup lang="ts">
import Image from '@/components/ui/vue/image.vue';
</script>

<template>
  <Image src="/team.jpg" alt="The engineering team in the Ghent office, May 2026" width="800" height="450" />
  <Image src="/hero-pattern.svg" decorative />
</template>`,
    },
    {
      name: 'Plain HTML',
      description:
        'Wrap one <img> in <artui-image> and import image-element.ts once in your bundle. The same markup works in Svelte and Angular templates. The only host attribute is `decorative`; the element fires no events. Write `loading` and, on a decorative image, `alt=""` in the markup: the element adds them only after its script runs.',
      code: `<artui-image>
  <img src="/team.jpg" alt="The engineering team in the Ghent office, May 2026" width="800" height="450" loading="lazy">
</artui-image>

<artui-image decorative>
  <img src="/hero-pattern.svg" alt="" loading="lazy">
</artui-image>`,
    },
  ],
  donts: [
    {
      code: `<Image src="/team.jpg" alt="image" />`,
      reason:
        '"image" tells a screen reader nothing the user could not already infer from the role. Use real description text, or mark the image `decorative`. A type error in React and Vue; in HTML, Svelte and Angular the element reports it in development.',
    },
    {
      code: `<Image src="/team.jpg" alt="" />`,
      reason:
        'An empty alt without `decorative` is ambiguous: was it left empty on purpose or forgotten? Pass `decorative` to make the intent explicit. A type error in React and Vue; the element reports it in development.',
    },
    {
      code: `<artui-image decorative>
  <img src="/team.jpg" alt="The engineering team">
</artui-image>`,
      reason:
        'Alt text and `decorative` contradict each other. The element keeps the alt text and reports the conflict in development. Remove one of them.',
    },
  ],
};

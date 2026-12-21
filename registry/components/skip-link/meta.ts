import type { ComponentMeta } from "../../lib/meta-types";

export const meta: ComponentMeta = {
  name: "SkipLink",
  description:
    "The <artui-skip-link> custom element wraps one in-page link, the first thing in <body>, that lets keyboard users skip the header. Its CSS hides the link until it has focus, then shows it at the top of the viewport. Without script it is a plain in-page link; the script makes focus land on the target, which browsers only do for an element that can take focus, by giving it tabindex=\"-1\" for the move. In React and Vue an href that is not a fragment and a missing text are compile errors, and so is a vague label in Vue; in development the element reports a target that does not exist and warns when Tab reaches something else first.",
  status: "beta",
  files: ["skip-link-element.ts", "skip-link.css"],
  frameworks: {
    react: { files: ["react/skip-link.tsx"] },
    vue: { files: ["vue/skip-link.vue"] },
  },
  registryDependencies: [
    "lib/a11y-types.ts",
    "lib/accessible-name.ts",
    "lib/artui-element.ts",
    "lib/dev-report.css",
    "lib/dev-report.ts",
    "lib/dom.ts",
    "lib/wcag.ts",
  ],
  props: [
    {
      name: "href",
      type: "`#${string}`",
      required: true,
      description: "# and the id of the element where the main content starts.",
    },
    {
      name: "children",
      type: "AccessibleText",
      required: true,
      description: "Where the link leads, such as \"Skip to main content\"; not \"Skip\".",
      vue: "label",
    },
    {
      name: "className",
      type: "string",
      required: false,
      description: "Class on the <a>.",
      vue: "class",
    },
  ],
  element: {
    tag: "artui-skip-link",
    attributes: [],
    markup: [
      {
        element: "<a href=\"#…\">",
        placement: "direct child",
        required: true,
        needs: ["text"],
        description: "One link to the id where the main content starts; its text says where it leads. Put the host first in <body>.",
      },
    ],
  },
  accessibility: [
    {
      wcag: "2.4.1",
      description:
        "The first thing Tab reaches skips the blocks repeated on every page. The element reports a target that does not exist and a vague text, and warns when Tab reaches something before the link.",
    },
    {
      wcag: "2.4.3",
      description:
        "Following the link moves focus to the target, also when the target cannot take focus itself: it gets tabindex=\"-1\" until focus leaves it. The next Tab goes on from there in every browser.",
    },
    {
      wcag: "2.4.7",
      description: "Focused, the link shows at the top of the viewport with the focus ring, in light, dark and forced colours.",
    },
    {
      wcag: "2.5.8",
      description: "The shown link is at least 44px tall.",
    },
    {
      wcag: "4.1.2",
      description: "React and Vue require an href that is a fragment and a text. Vue's label, and React's children passed as a prop, reject an empty or vague text such as \"Skip\"; the element reports it in development.",
    },
  ],
  examples: [
    {
      name: "Skip to main content",
      description: "Render it first in the page; the target is the element where the main content starts.",
      code: `<SkipLink href="#main">Skip to main content</SkipLink>
<header>…</header>
<main id="main">…</main>`,
    },
    {
      name: "Vue",
      description:
        "Import SkipLink from skip-link.vue. The text is its label. vue-tsc rejects an href that is not a fragment and an empty or vague label.",
      code: `<script setup lang="ts">
import SkipLink from '@/components/ui/vue/skip-link.vue';
</script>

<template>
  <SkipLink href="#main" label="Skip to main content" />
</template>`,
    },
    {
      name: "Plain HTML",
      description:
        "Write the link yourself, first in <body>, and import skip-link-element.ts once. The same markup works in Svelte and Angular templates.",
      code: `<body>
  <artui-skip-link><a href="#main">Skip to main content</a></artui-skip-link>
  <header>…</header>
  <main id="main">…</main>
</body>`,
    },
  ],
  related: ["Breadcrumb", "Nav"],
  donts: [
    {
      code: `<header>
  <a href="/">Logo</a>
  <SkipLink href="#main">Skip to main content</SkipLink>
</header>`,
      reason:
        "The logo comes first, so a keyboard user tabs through it before they can skip. Put the skip link first in <body>; the element warns in development.",
    },
    {
      code: `<SkipLink href="#main">Skip</SkipLink>`,
      reason: "Skip to where? Name the place. A compile error with the label prop in Vue; the element reports it everywhere.",
    },
  ],
};

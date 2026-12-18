import type { ComponentMeta } from "../../lib/meta-types";

export const meta: ComponentMeta = {
  name: "Share",
  description:
    "The <artui-share> custom element makes the <button> inside it share a link: it opens the browser's share sheet where there is one, copies the link where there is none, and shows a read-only field with the link selected where the clipboard refuses. The host's data-state (share, copy, copied, manual) drives the button's words per state, \"Link copied\" is also said in a polite status message, and artui-share reports how the link went out. In React and Vue a button without a name is a compile error; in development the element reports a missing button, a nameless button, a missing wording and a url that is not a web address in every framework.",
  status: "beta",
  files: ["share-element.ts", "share.css"],
  frameworks: {
    react: { files: ["react/share.tsx"], registryDependencies: ["lib/class-name.ts", "lib/use-element-event.ts"] },
    vue: { files: ["vue/share.vue"] },
  },
  registryDependencies: [
    "lib/a11y-types.ts",
    "lib/accessible-name.ts",
    "lib/artui-element.ts",
    "lib/dev-report.css",
    "lib/dev-report.ts",
    "lib/dom.ts",
    "lib/live-region.ts",
    "lib/shadow.ts",
    "lib/visually-hidden.ts",
    "lib/wcag.ts",
  ],
  props: [
    {
      name: "url",
      type: "string",
      required: false,
      defaultValue: "canonical URL, else location.href",
      description: "Address to share; a path is on this site. Must be http(s).",
    },
    {
      name: "text",
      type: "string",
      required: false,
      description: "Words that go with the link; the link follows them on a line of its own.",
    },
    {
      name: "shareTitle",
      type: "string",
      required: false,
      description: "Subject for apps that have one, such as mail (attribute share-title).",
    },
    {
      name: "copyOnly",
      type: "boolean",
      required: false,
      defaultValue: "false",
      description: "Always copy, also where there is a share sheet (attribute copy-only).",
    },
    {
      name: "children",
      type: "AccessibleText",
      required: false,
      description: "Button text that never changes; exactly one of children, wordings, aria-label or aria-labelledby.",
    },
    {
      name: "wordings",
      type: "{ share?: AccessibleText; copy: AccessibleText; copied: AccessibleText }",
      required: false,
      description: "Button words per state; copy also shows in the manual state and where a wording is missing.",
    },
    {
      name: "wordingIcons",
      type: "{ share?: ReactNode; copy?: ReactNode; copied?: ReactNode }",
      required: false,
      description: "Decorative icon inside one wording each, such as a check in copied (Vue: share-icon, copy-icon, copied-icon slots).",
    },
    {
      name: "aria-label",
      type: "AccessibleText",
      required: false,
      description: "Name of an icon button; needs icon.",
    },
    {
      name: "aria-labelledby",
      type: "string",
      required: false,
      description: "Id of the element that names an icon button; needs icon.",
    },
    {
      name: "icon",
      type: "ReactNode",
      required: false,
      description: "Decorative icon inside the button, hidden from screen readers (Vue: the icon slot).",
    },
    {
      name: "copiedLabel",
      type: "AccessibleText",
      required: false,
      defaultValue: '"Link copied"',
      description: "Status message after copying (attribute copied-label).",
    },
    {
      name: "manualLabel",
      type: "AccessibleText",
      required: false,
      defaultValue: '"Copy this link"',
      description: "Label of the field to copy by hand (attribute manual-label).",
    },
    {
      name: "onShare",
      type: "(detail: { via: 'sheet' | 'clipboard' | 'manual'; url: string }) => void",
      required: false,
      description: "Runs after the link went out (Vue: @share; element: artui-share event).",
    },
    {
      name: "onClick",
      type: "(event: MouseEvent) => void",
      required: false,
      description: "Native click on the button; runs before the element acts, so preventDefault() stops the press.",
    },
    {
      name: "className",
      type: "string",
      required: false,
      description: "Class on the button; other button attributes go there too.",
    },
    {
      name: "ref",
      type: "Ref<ArtuiShareElement>",
      required: false,
      description: "The element, for share() and copy() (Vue: the component exposes both).",
    },
  ],
  accessibility: [
    {
      wcag: "4.1.3",
      description:
        "After copying, a polite role=\"status\" region outside the button says \"Link copied\"; a repeated message gets a no-break space so VoiceOver says it again.",
    },
    {
      wcag: "4.1.2",
      description:
        "The share control is a native <button>. React and Vue require exactly one name source; the element reports a missing button, a nameless one, and wordings without a \"copy\" wording or with empty text.",
    },
    {
      wcag: "2.4.3",
      description:
        "Where the clipboard refuses, focus moves to a labelled read-only field with the link selected, so the user hears what to do next.",
    },
    {
      wcag: "1.4.1",
      description:
        "The state shows in words (the wordings), not only in colour; hidden wordings use visibility, so they drop out of the button's name.",
    },
    {
      wcag: "2.5.8",
      description: "The default style gives the button and the field at least 44×44px.",
    },
  ],
  examples: [
    {
      name: "Words per state",
      description:
        "The button says what it will do: Share where there is a share sheet, Copy link where there is none, Copied for three seconds after copying.",
      code: `<Share
  url="/lists/kerst"
  text="Here is my wishlist."
  wordings={{ share: 'Share', copy: 'Copy link', copied: 'Copied' }}
  onShare={({ via }) => track('share', via)}
/>`,
    },
    {
      name: "Copy only",
      description: "Always copy the link, also on phones, for a link people paste somewhere else, such as a feed URL.",
      code: `<Share url="/feeds/kerst.xml" copyOnly wordings={{ copy: 'Copy feed link', copied: 'Copied' }} />`,
    },
    {
      name: "Icon button",
      description: "An icon-only button named by aria-label. The status message still says \"Link copied\".",
      code: `<Share url="/lists/kerst" aria-label="Share the list" icon={<ShareIcon />} />`,
    },
    {
      name: "Vue",
      description:
        "Import Share from share.vue, the Vue layer file the CLI writes; it imports the element. Listen with @share. The component exposes share() and copy().",
      code: `<script setup lang="ts">
import Share from '@/components/ui/vue/share.vue';
</script>

<template>
  <Share
    url="/lists/kerst"
    text="Here is my wishlist."
    :wordings="{ share: 'Share', copy: 'Copy link', copied: 'Copied' }"
    @share="({ via }) => track('share', via)"
  />
</template>`,
    },
    {
      name: "Plain HTML",
      description:
        "Write the button yourself and import share-element.ts once in your bundle. The same markup works in Svelte and Angular templates. Until the element is defined the share is hidden with visibility, so it never shows a button that does nothing.",
      code: `<artui-share url="/lists/kerst" text="Here is my wishlist.">
  <button type="button">
    <span>
      <span data-artui-wording="share">Share</span>
      <span data-artui-wording="copy">Copy link</span>
      <span data-artui-wording="copied">Copied</span>
    </span>
  </button>
</artui-share>`,
    },
  ],
  related: ["Toast", "Dialog"],
  donts: [
    {
      code: `<Share url="/lists/kerst" aria-label="Share the list" />`,
      reason: "An aria-label button without an icon shows nothing. A compile error in React; pass icon.",
    },
    {
      code: `<artui-share>
  <button type="button"><svg aria-hidden="true">…</svg></button>
</artui-share>`,
      reason: "A share button without a name. Give it text or aria-label. In development the element reports it (WCAG 4.1.2).",
    },
    {
      code: `<artui-share>
  <button type="button">
    <span data-artui-wording="share">Share</span>
    <span data-artui-wording="copied">Copied</span>
  </button>
</artui-share>`,
      reason:
        "Wordings without a \"copy\" wording: where there is no share sheet the button shows nothing and has no name. In development the element reports it.",
    },
    {
      code: `<artui-share url="javascript:copyList()">…</artui-share>`,
      reason: "url must be a web address (http, https or a path). In development the element reports it, and the button shares nothing.",
    },
  ],
};

import type { ComponentMeta } from "../../lib/meta-types";

export const meta: ComponentMeta = {
  name: "Toast",
  description:
    "Toast notifications shown through a framework-neutral `toast` API and rendered by the page's one <artui-toaster> element in a top-layer popover. Info and success toasts are announced politely, warning and error toasts assertively. A toast that goes by itself shows the time it has left as a shrinking bar. Timers pause on hover, on focus and while the page is hidden, and do not run when the user prefers reduced motion. Alt+T moves focus to the newest toast. An empty or placeholder title or action label is a compile error in TypeScript, Vue templates included; in development the toaster reports it on any page. React's ToastProvider and Vue's Toaster render the toaster for you.",
  status: "stable",
  files: ["toast-element.ts", "toast-item.ts", "toast-rules.ts", "toast-styles.ts", "toast-timers.ts", "toast-types.ts", "toast.css"],
  frameworks: {
    react: { files: ["react/toast.tsx"], registryDependencies: ["lib/use-required-context.ts"] },
    vue: { files: ["vue/toaster.vue"] },
  },
  registryDependencies: ["lib/a11y-types.ts", "lib/accessible-name.ts", "lib/artui-element.ts", "lib/dev-report.css", "lib/dev-report.ts", "lib/dom.ts", "lib/live-region.ts", "lib/shadow.ts", "lib/visually-hidden.ts", "lib/wcag.ts"],
  props: [
    {
      name: "children",
      type: "ReactNode",
      required: true,
      description: "Your app, rendered before the page's <artui-toaster>.",
      only: "react",
    },
    {
      name: "position",
      type: '"top-left" | "top-center" | "top-right" | "bottom-left" | "bottom-center" | "bottom-right"',
      required: false,
      description: "Where the stack sits; without it, at the top on the inline-end side.",
    },
    {
      name: "maxVisible",
      type: "number",
      required: false,
      description: "Most toasts shown at once; a new one over the limit dismisses the oldest.",
    },
    {
      name: "defaultDuration",
      type: "number | null",
      required: false,
      defaultValue: "10000",
      description: "Milliseconds before a toast without a duration goes; null keeps it.",
    },
    {
      name: "toast.show",
      type: "(options: ToastOptions) => ToastHandle",
      required: false,
      description: "Shows a toast.",
    },
    {
      name: "toast.success",
      type: "(title: AccessibleText, options?: ToastShortcutOptions) => ToastHandle",
      required: false,
      description: "show() with type \"success\"; options take the other fields.",
    },
    {
      name: "toast.error",
      type: "(title: AccessibleText, options?: ToastShortcutOptions) => ToastHandle",
      required: false,
      description: "show() with type \"error\".",
    },
    {
      name: "toast.warning",
      type: "(title: AccessibleText, options?: ToastShortcutOptions) => ToastHandle",
      required: false,
      description: "show() with type \"warning\".",
    },
    {
      name: "toast.info",
      type: "(title: AccessibleText, options?: ToastShortcutOptions) => ToastHandle",
      required: false,
      description: "show() with type \"info\".",
    },
    {
      name: "ToastOptions.title",
      type: "AccessibleText",
      required: true,
      description: "The message; not empty or a placeholder word.",
    },
    {
      name: "ToastOptions.description",
      type: "string",
      required: false,
      description: "Secondary text under the title.",
    },
    {
      name: "ToastOptions.type",
      type: '"info" | "success" | "warning" | "error"',
      required: false,
      defaultValue: '"info"',
      description: "Severity; warning and error are announced assertively.",
    },
    {
      name: "ToastOptions.duration",
      type: "number | null",
      required: false,
      description: "Milliseconds before it goes, at least 10000 with an action; null keeps it.",
    },
    {
      name: "ToastOptions.action",
      type: "ToastAction",
      required: false,
      description: "A button that runs onAction and dismisses the toast.",
    },
    {
      name: "ToastAction.label",
      type: "AccessibleText",
      required: true,
      description: "Button text; not empty or a placeholder word.",
    },
    {
      name: "ToastAction.onAction",
      type: "() => void",
      required: true,
      description: "Runs when the button is pressed.",
    },
    {
      name: "ToastHandle.id",
      type: "string",
      required: false,
      description: "Identifier of the toast.",
    },
    {
      name: "ToastHandle.dismiss",
      type: "() => void",
      required: false,
      description: "Dismisses the toast.",
    },
    {
      name: "ToastHandle.done",
      type: "Promise<void>",
      required: false,
      description: "Resolves once the toast is removed, for any reason.",
    },
  ],
  parts: [
    {
      key: "Toast",
      react: "ToastProvider",
      vue: "Toaster",
      description: "Renders the page's one <artui-toaster>. Put it once, at the root.",
    },
    {
      key: "toast",
      react: "toast",
      vue: "toast",
      kind: "object",
      isShared: true,
      description: "Shows toasts from any script; import it from toast-element. In React, useToast() returns it inside a ToastProvider.",
    },
    {
      key: "ToastOptions",
      react: "ToastOptions",
      vue: "ToastOptions",
      in: ["toast.show()"],
      kind: "object",
      isShared: true,
    },
    {
      key: "ToastAction",
      react: "ToastAction",
      vue: "ToastAction",
      in: ["ToastOptions.action"],
      kind: "object",
      isShared: true,
    },
    {
      key: "ToastHandle",
      react: "ToastHandle",
      vue: "ToastHandle",
      kind: "object",
      isShared: true,
      description: "What every toast method returns.",
    },
  ],
  element: {
    tag: "artui-toaster",
    attributes: [
      {
        name: "position",
        type: '"top-left" | "top-center" | "top-right" | "bottom-left" | "bottom-center" | "bottom-right"',
        required: false,
        description: "Where the stack sits; without it, at the top on the inline-end side.",
      },
      {
        name: "max-visible",
        type: "whole number, 1 or more",
        required: false,
        description: "Most toasts shown at once; a new one over the limit dismisses the oldest.",
      },
      {
        name: "default-duration",
        type: 'milliseconds | "none"',
        required: false,
        defaultValue: "10000",
        description: "Time before a toast without a duration goes; \"none\" keeps it.",
      },
    ],
    markup: [],
  },
  accessibility: [
    {
      wcag: "4.1.3",
      description:
        "Info and success are announced politely (role=\"status\"), warning and error assertively (role=\"alert\"). Both live regions exist before the first toast. The announcement is the title, the description, then \"Actions available\" when there is an action.",
    },
    {
      wcag: "2.2.1",
      description:
        "Timers pause on hover, on focus and while the page is hidden. Under reduced motion they do not run. The bar that shows the time left stands still while its timer is paused, and is hidden from assistive technology and under reduced motion. A toast with an action stays at least 10000 ms.",
    },
    {
      wcag: "2.1.1",
      description:
        "Esc dismisses the focused toast and Alt+T focuses the newest one. Action and close are real <button> elements.",
    },
    {
      wcag: "2.4.3",
      description:
        "Showing a toast never moves focus. When a focused toast goes away, focus moves to the next toast's close button, or back to where it was when the toast was shown.",
    },
    {
      wcag: "4.1.2",
      description:
        "The stack is a region named \"Notifications\" and the close button is named \"Dismiss notification\".",
    },
    {
      wcag: "1.4.1",
      description:
        "Each title starts with a visually hidden type prefix, such as \"Error:\", so the type never depends on colour and icon alone.",
    },
    {
      wcag: "2.4.7",
      description:
        "Focus rings on the action and close buttons use outline, so they stay visible in forced colours.",
    },
  ],
  examples: [
    {
      name: "Basic",
      description: "Show an informational toast. The toast API comes from toast-element.ts and is the same in every framework.",
      code: `import { toast } from '@/components/ui/toast-element';

toast.info('Profile saved.');`,
    },
    {
      name: "Error with action",
      description: "Persistent error toast with a retry action.",
      code: `toast.error('Upload failed.', {
  duration: null,
  action: { label: 'Retry', onAction: retryUpload },
});`,
    },
    {
      name: "Custom duration",
      description: "Override the default auto-dismiss duration.",
      code: `toast.show({ title: 'Copied!', type: 'success', duration: 2000 });`,
    },
    {
      name: "React",
      description:
        "Render one ToastProvider at the root of the app; it renders the page's <artui-toaster>. Show toasts with toast from toast-element.ts, or with useToast(), which returns the same object and throws outside the provider.",
      code: `import { ToastProvider } from '@/components/ui/react/toast';
import { toast } from '@/components/ui/toast-element';

export function App() {
  return (
    <ToastProvider position="bottom-right" maxVisible={3}>
      <button type="button" onClick={() => toast.success('Profile saved.')}>
        Save profile
      </button>
    </ToastProvider>
  );
}`,
    },
    {
      name: "Vue",
      description:
        "Import Toaster from toaster.vue, the Vue layer file the CLI writes, and render it once next to your root view; toaster.vue imports the element. Show toasts with toast from toast-element.ts. vue-tsc rejects a position outside the six values and a max-visible or default-duration that is not a number. No isCustomElement setting is needed.",
      code: `<script setup lang="ts">
import Toaster from '@/components/ui/vue/toaster.vue';
import { toast } from '@/components/ui/toast-element';
</script>

<template>
  <button type="button" @click="toast.success('Profile saved.')">Save profile</button>
  <Toaster position="bottom-right" :max-visible="3" />
</template>`,
    },
    {
      name: "Plain HTML",
      description:
        "Put one <artui-toaster> in the page, once, at the root, and call the toast API from a module your bundler builds; importing toast-element.ts registers the element. The same toaster markup works in Svelte and Angular templates. Host attributes: position (top-left, top-center, top-right, bottom-left, bottom-center, bottom-right), max-visible (a whole number of 1 or more) and default-duration (milliseconds, or \"none\"). The toaster takes no content and fires no events. Its live regions are in the page before the first toast; without a toaster, the first toast adds one to <body>.",
      code: `<artui-toaster position="bottom-right" max-visible="3" default-duration="8000"></artui-toaster>
<button type="button" id="save-profile">Save profile</button>

<script type="module">
  import { toast } from '@/components/ui/toast-element';

  document.getElementById('save-profile').addEventListener('click', () => {
    toast.success('Profile saved.');
  });
</script>`,
    },
  ],
  related: ["Dialog"],
  donts: [
    {
      code: `toast.show({ title: "" })`,
      reason:
        "An empty title is not an accessible name. A compile error in any TypeScript file, because AccessibleText rejects it. In development the toaster also reports a title that arrives empty at runtime.",
    },
    {
      code: `toast.error("Deleted.", { duration: 3000 })`,
      reason:
        "An error toast without an action that disappears after 3000 ms fails WCAG 2.2.1. The toaster reports it in development but keeps the 3000 ms. Use duration: null, or 10000 ms or more.",
    },
    {
      code: `<artui-toaster></artui-toaster>
<artui-toaster position="bottom-left"></artui-toaster>`,
      reason:
        "Only the first <artui-toaster> on a page shows toasts. The second one is ignored and reported in development. In React, mount one ToastProvider; in Vue, one Toaster.",
    },
  ],
};

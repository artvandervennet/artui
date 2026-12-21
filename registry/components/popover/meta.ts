import type { ComponentMeta } from "../../lib/meta-types";

export const meta: ComponentMeta = {
  name: "Popover",
  description:
    "The <artui-popover> custom element enhances a native popover that a <button popovertarget> or <button commandfor command=\"toggle-popover\"> opens, so it opens, light-dismisses and closes on Escape before any script runs. The element anchors the panel to the button that opened it with CSS anchor positioning, keeps aria-expanded on the triggers in step, moves focus into a panel with controls, closes it when focus leaves, and returns focus where Safari loses it. The panel is plain content, a named group, or a small non-modal dialog. In React and Vue a group or dialog without a name is a compile error; in development the element reports a missing trigger or panel, a trigger that is not a button or has no name, menu content and broken nesting in every framework.",
  status: "beta",
  files: ["popover-element.ts", "popover.css"],
  frameworks: {
    react: { files: ["react/popover.tsx"], registryDependencies: ["lib/class-name.ts", "lib/use-element-event.ts"] },
    vue: { files: ["vue/popover.vue", "vue/popover-trigger.vue"] },
  },
  registryDependencies: [
    "lib/a11y-types.ts",
    "lib/accessible-name.ts",
    "lib/artui-element.ts",
    "lib/dev-report.css",
    "lib/dev-report.ts",
    "lib/dom.ts",
    "lib/dom-types.ts",
    "lib/wcag.ts",
  ],
  props: [
    {
      name: "children",
      type: "ReactNode",
      required: true,
      description: "Content of the panel.",
    },
    {
      name: "id",
      type: "string",
      required: false,
      description: "Id of the panel; pass it to PopoverTrigger's controls.",
    },
    {
      name: "role",
      type: "\"group\" | \"dialog\"",
      required: false,
      description:
        "Left out: plain content. group: a named group. dialog: a <dialog popover> that takes focus and gets a close button.",
    },
    {
      name: "aria-label",
      type: "AccessibleText",
      required: false,
      description: "Name of a group or dialog; exactly one of aria-label or aria-labelledby with role.",
    },
    {
      name: "aria-labelledby",
      type: "string",
      required: false,
      description: "Id of the element that names a group or dialog.",
    },
    {
      name: "closeLabel",
      type: "AccessibleText",
      required: false,
      defaultValue: "\"Close\"",
      description: "Name of the close button of a dialog.",
    },
    {
      name: "open",
      type: "boolean",
      required: false,
      description: "Opens or closes it; left out, the popover owns its state (Vue: v-model:open).",
    },
    {
      name: "onOpenChange",
      type: "(open: boolean) => void",
      required: false,
      description: "Runs when the user opens or closes it, also by Escape and a click elsewhere.",
    },
    {
      name: "placement",
      type: "\"bottom-start\" | \"bottom\" | \"bottom-end\" | \"top-start\" | \"top\" | \"top-end\" | \"start\" | \"end\"",
      required: false,
      defaultValue: "\"bottom-start\"",
      description: "Side of the trigger it opens on; it flips when there is no room.",
    },
    {
      name: "offset",
      type: "number",
      required: false,
      defaultValue: "4",
      description: "Gap to the trigger in CSS pixels.",
    },
    {
      name: "className",
      type: "string",
      required: false,
      description: "Class on the panel.",
    },
    {
      name: "PopoverTrigger.controls",
      type: "string",
      required: true,
      description: "Id of the Popover it opens; written as commandfor and aria-controls.",
    },
    {
      name: "PopoverTrigger.children",
      type: "AccessibleText",
      required: false,
      description: "Button text; exactly one of children, aria-label or aria-labelledby.",
    },
    {
      name: "PopoverTrigger.aria-label",
      type: "AccessibleText",
      required: false,
      description: "Name without visible text; excludes children and aria-labelledby.",
    },
    {
      name: "PopoverTrigger.aria-labelledby",
      type: "string",
      required: false,
      description: "Id of the element that names it; excludes children and aria-label.",
    },
  ],
  accessibility: [
    {
      wcag: "1.3.1",
      description:
        "Focus stays on the trigger of a text-only panel, so a screen reader reads on into it; the element advises putting the panel right after its trigger.",
    },
    {
      wcag: "2.1.1",
      description:
        "Native buttons open and close the panel with Enter and Space, Escape closes it, and Tab moves from the trigger into the panel and back out after the trigger. The element reports a panel no button opens and a manual popover nothing closes.",
    },
    {
      wcag: "2.4.3",
      description:
        "On open, focus goes to autofocus, else the first control, else, in a dialog, the panel. On close it returns to the trigger, also where Safari never focused it.",
    },
    {
      wcag: "2.4.11",
      description: "The panel closes when focus moves outside it, so it never covers what has focus.",
    },
    {
      wcag: "4.1.2",
      description:
        "Triggers carry aria-expanded, in step with the popover's toggle event; aria-haspopup=\"dialog\" only for a dialog panel. A group or dialog needs a name, a compile error in React and Vue.",
    },
  ],
  examples: [
    {
      name: "Plain content",
      description:
        "PopoverTrigger renders a <button commandfor command=\"toggle-popover\">, so the browser opens the panel on press, even before hydration. Focus stays on the trigger of a text panel.",
      code: `<PopoverTrigger controls="delivery">Delivery</PopoverTrigger>
<Popover id="delivery">
  <p>Delivered on Tuesday between 9 and 12.</p>
</Popover>`,
    },
    {
      name: "Small form in a dialog",
      description:
        "role=\"dialog\" renders a <dialog popover> with a close button; focus moves to its first field. Controlled with open and onOpenChange.",
      code: `const [open, setOpen] = useState(false);
<PopoverTrigger controls="gift-note">Add a gift</PopoverTrigger>
<Popover id="gift-note" role="dialog" aria-label="Add a gift" open={open} onOpenChange={setOpen}>
  <label>What <input name="title" /></label>
  <button type="button" onClick={() => setOpen(false)}>Save</button>
</Popover>`,
    },
    {
      name: "Group of controls",
      description: "role=\"group\" names a set of related controls. Focus moves to the first one.",
      code: `<PopoverTrigger controls="amount">Amount: 2</PopoverTrigger>
<Popover id="amount" role="group" aria-label="Amount" placement="bottom-end">
  <button type="button" aria-label="One less">−</button>
  <button type="button" aria-label="One more">+</button>
</Popover>`,
    },
    {
      name: "Vue",
      description:
        "Import Popover from popover.vue and PopoverTrigger from popover-trigger.vue. Bind the state with v-model:open, or leave it out. vue-tsc rejects a group or dialog without a name, or with two.",
      code: `<script setup lang="ts">
import { ref } from 'vue';

import Popover from '@/components/ui/vue/popover.vue';
import PopoverTrigger from '@/components/ui/vue/popover-trigger.vue';

const open = ref(false);
</script>

<template>
  <PopoverTrigger controls="gift-note">Add a gift</PopoverTrigger>
  <Popover id="gift-note" v-model:open="open" role="dialog" aria-label="Add a gift">
    <label>What <input name="title"></label>
    <button type="button" @click="open = false">Save</button>
  </Popover>
</template>`,
    },
    {
      name: "Plain HTML",
      description:
        "Write the button and the panel yourself and import popover-element.ts once in your bundle. The same markup works in Svelte and Angular. Host attributes: open (\"true\" or \"false\"), placement and offset. The host fires artui-open-change ({ open }) when the user opens or closes it; the panel fires the native toggle.",
      code: `<button type="button" popovertarget="delivery">Delivery</button>
<artui-popover placement="bottom-start" offset="8">
  <div id="delivery" popover>
    <p>Delivered on Tuesday between 9 and 12.</p>
  </div>
</artui-popover>`,
    },
  ],
  related: ["DropdownMenu", "Dialog"],
  donts: [
    {
      code: `<Popover id="move" role="group">
  <button type="button">Move up</button>
</Popover>`,
      reason:
        "A group without a name. A compile error in React and Vue: pass aria-label or aria-labelledby. In HTML, Svelte and Angular the element reports it in development.",
    },
    {
      code: `<artui-popover>
  <div id="actions" popover role="menu">
    <button type="button" role="menuitem">Rename</button>
  </div>
</artui-popover>`,
      reason:
        "A menu of actions. Use DropdownMenu, which gives menus their arrow keys, typeahead and roles. In development the element points there.",
    },
    {
      code: `<a href="#help" popovertarget="help">Help</a>`,
      reason:
        "popovertarget and commandfor work only on a <button>. In development the element reports any other trigger.",
    },
    {
      code: `<div id="tip" popover="hint">Copies the link</div>`,
      reason:
        "A tooltip. Popover does not offer hover tooltips: interestfor, which opens a hint on hover and focus, is missing in Firefox and Safari, and popover=\"hint\" in browsers at artui's floor. Give the control a visible label, or open the text with a button.",
    },
  ],
};

import type { ComponentMeta } from "../../lib/meta-types";

export const meta: ComponentMeta = {
  name: "Toggle",
  description:
    "The <artui-toggle> custom element turns the <button type=\"button\"> inside it into a toggle button: the host's pressed attribute is the state, the element keeps aria-pressed on the button in step, and a press flips it unless the app cancels the press or controls the state. A count after the button, such as a like count, describes the button and is announced once when the press changed it, never when other people did. While the app saves, pending marks the button aria-busy and ignores presses; when pending ends with the state from before the press, the element announces a rollback message. <artui-toggle-group> names a set of toggles and keeps one pressed at most with type=\"single\". In React and Vue a toggle without a name, an icon toggle without aria-label and a group without a name are compile errors; in development the element reports a name that changes with the state, a name that says the state and a count inside the button in every framework.",
  status: "beta",
  files: ["toggle-element.ts", "toggle-group-element.ts", "toggle.css"],
  frameworks: {
    react: {
      files: ["react/toggle.tsx"],
      registryDependencies: ["lib/class-name.ts", "lib/use-element-event.ts", "lib/use-required-context.ts"],
    },
    vue: {
      files: ["vue/toggle.vue", "vue/toggle-group.vue", "vue/toggle-group-item.vue"],
      registryDependencies: ["lib/vue/use-required-inject.ts"],
    },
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
      name: "children",
      type: "AccessibleText",
      required: false,
      oneOf: "name",
      description: "The button's text and name.",
      vue: "label",
    },
    {
      name: "aria-label",
      type: "AccessibleText",
      required: false,
      oneOf: "name",
      description: "Name of an icon toggle.",
    },
    {
      name: "aria-labelledby",
      type: "string",
      required: false,
      oneOf: "name",
      description: "Id of the element that names an icon toggle.",
    },
    {
      name: "icon",
      type: "ReactNode",
      required: true,
      when: "without text",
      description: "Decorative icon, hidden from screen readers.",
      only: "react",
    },
    {
      name: "icon slot",
      type: "slot",
      required: false,
      description: "Decorative icon, hidden from screen readers; give one when the toggle has no text.",
      only: "vue",
    },
    {
      name: "pressedIcon",
      type: "ReactNode",
      required: false,
      description: "Shown instead of icon while pressed, such as a filled heart.",
      vue: "pressed-icon slot",
      vueType: "slot",
    },
    {
      name: "pressed",
      type: "boolean",
      required: false,
      description: "The state, controlled; needs onPressedChange.",
      vue: "v-model:pressed",
    },
    {
      name: "defaultPressed",
      type: "boolean",
      required: false,
      defaultValue: "false",
      description: "The first state of an uncontrolled toggle.",
      only: "react",
    },
    {
      name: "onPressedChange",
      type: "(pressed: boolean) => void",
      required: false,
      description: "Runs on a press with the state it asks for; keep pressed as it is to refuse.",
      vue: "@update:pressed",
    },
    {
      name: "count",
      type: "number | string",
      required: false,
      description: "A number after the button that describes it, such as the likes.",
    },
    {
      name: "countLabel",
      type: "AccessibleText",
      required: false,
      description: "Words read after the count, not shown: \"likes\" makes \"12 likes\".",
    },
    {
      name: "pending",
      type: "boolean",
      required: false,
      defaultValue: "false",
      description: "The app saves the last press: aria-busy, presses ignored.",
    },
    {
      name: "rollbackMessage",
      type: "AccessibleText",
      required: false,
      defaultValue: "\"Change not saved\"",
      description: "Announced when pending ends with the state from before the press.",
    },
    {
      name: "className",
      type: "string",
      required: false,
      description: "Class on the <button>; other button attributes go there too.",
    },
    {
      name: "ToggleGroup.type",
      type: "\"single\" | \"multiple\"",
      required: true,
      description: "One toggle pressed at most, or any number.",
    },
    {
      name: "ToggleGroup.children",
      type: "ReactNode",
      required: true,
      description: "The ToggleGroupItems, and anything else.",
    },
    {
      name: "ToggleGroup.aria-label",
      type: "AccessibleText",
      required: false,
      oneOf: "name",
      description: "Name of the group.",
    },
    {
      name: "ToggleGroup.aria-labelledby",
      type: "string",
      required: false,
      oneOf: "name",
      description: "Id of the element that names the group.",
    },
    {
      name: "ToggleGroup.value",
      type: "string | null | string[]",
      required: false,
      description: "The pressed values, controlled; string or null when single, an array when multiple.",
      vue: "v-model",
    },
    {
      name: "ToggleGroup.defaultValue",
      type: "string | null | string[]",
      required: false,
      description: "The first value of an uncontrolled group.",
      only: "react",
    },
    {
      name: "ToggleGroup.onValueChange",
      type: "(value: string | null | string[]) => void",
      required: false,
      description: "Runs with the new value after a press.",
      vue: "@update:model-value",
    },
    {
      name: "ToggleGroup.className",
      type: "string",
      required: false,
      description: "Class on <artui-toggle-group>.",
    },
    {
      name: "ToggleGroupItem.value",
      type: "string",
      required: true,
      description: "What the group's value holds while this toggle is pressed.",
    },
    {
      name: "ToggleGroupItem.children",
      type: "AccessibleText",
      required: false,
      oneOf: "name",
      description: "The button's text and name.",
      vue: "label",
    },
    {
      name: "ToggleGroupItem.aria-label",
      type: "AccessibleText",
      required: false,
      oneOf: "name",
      description: "Name of an icon toggle.",
    },
    {
      name: "ToggleGroupItem.aria-labelledby",
      type: "string",
      required: false,
      oneOf: "name",
      description: "Id of the element that names an icon toggle.",
    },
    {
      name: "ToggleGroupItem.icon",
      type: "ReactNode",
      required: true,
      when: "without text",
      description: "Decorative icon, hidden from screen readers.",
      only: "react",
    },
    {
      name: "ToggleGroupItem.icon slot",
      type: "slot",
      required: false,
      description: "Decorative icon, hidden from screen readers; give one when the toggle has no text.",
      only: "vue",
    },
    {
      name: "ToggleGroupItem.pressedIcon",
      type: "ReactNode",
      required: false,
      description: "Shown instead of icon while pressed.",
      vue: "pressed-icon slot",
      vueType: "slot",
    },
    {
      name: "ToggleGroupItem.count",
      type: "number | string",
      required: false,
      description: "A number after the button that describes it.",
    },
    {
      name: "ToggleGroupItem.countLabel",
      type: "AccessibleText",
      required: false,
      description: "Words read after the count, not shown.",
    },
    {
      name: "ToggleGroupItem.pending",
      type: "boolean",
      required: false,
      defaultValue: "false",
      description: "The app saves the last press: aria-busy, presses ignored.",
    },
    {
      name: "ToggleGroupItem.rollbackMessage",
      type: "AccessibleText",
      required: false,
      defaultValue: "\"Change not saved\"",
      description: "Announced when pending ends with the state from before the press.",
    },
    {
      name: "ToggleGroupItem.className",
      type: "string",
      required: false,
      description: "Class on the <button>.",
    },
  ],
  parts: [
    { key: "Toggle", react: "Toggle", vue: "Toggle" },
    {
      key: "ToggleGroup",
      react: "ToggleGroup",
      vue: "ToggleGroup",
      description: "A named group of toggles; the group holds which are pressed.",
    },
    { key: "ToggleGroupItem", react: "ToggleGroupItem", vue: "ToggleGroupItem", in: ["ToggleGroup"] },
  ],
  element: {
    tag: "artui-toggle",
    attributes: [
      {
        name: "pressed",
        type: "boolean",
        required: false,
        description: "The state; pressed=\"false\" counts as released. Also a property.",
      },
      {
        name: "controlled",
        type: "boolean",
        required: false,
        description: "The app sets pressed itself; a press only fires artui-pressed-change.",
      },
      {
        name: "pending",
        type: "boolean",
        required: false,
        description: "The app saves the last press: aria-busy, presses ignored. Also a property.",
      },
      {
        name: "rollback-message",
        type: "string",
        required: false,
        defaultValue: "\"Change not saved\"",
        description: "Announced when pending ends with the state from before the press.",
      },
      {
        name: "value",
        type: "string",
        required: false,
        when: "in a group",
        description: "What the group reports while this toggle is pressed; required in a group.",
      },
    ],
    markup: [
      {
        element: "<button>",
        placement: "any depth, one",
        required: true,
        needsOneOf: ["text", "aria-label", "aria-labelledby"],
        description: "The toggle; the element sets type, aria-pressed and aria-busy.",
      },
      {
        element: "[data-artui-count]",
        placement: "after the <button>",
        required: false,
        description: "The count; it describes the button.",
      },
      {
        element: "[data-artui-icon]",
        placement: "in the <button>",
        required: false,
        description: "An icon; \"unpressed\" and \"pressed\" show one per state.",
      },
      {
        element: "<artui-toggle-group>",
        placement: "around the toggles",
        required: false,
        needsOneOf: ["aria-label", "aria-labelledby"],
        description: "A group: type=\"single\" or \"multiple\" (default); controlled leaves every toggle to the app.",
      },
    ],
  },
  accessibility: [
    {
      wcag: "4.1.2",
      description:
        "The button says its state with aria-pressed, and its name stays the same in both states. In development the element reports a name that changes after a press, a name that ends in a state word such as \"on\", and a toggle without a name.",
    },
    {
      wcag: "2.5.3",
      description: "Visible text and aria-label never sit on one button, so speech users can say what they see.",
    },
    {
      wcag: "4.1.3",
      description:
        "A count the press changed is announced once in a polite status message; counts other people changed are not. A failed save announces the rollback message.",
    },
    {
      wcag: "1.3.1",
      description: "A count is tied to the button with aria-describedby. A toggle group is role=\"group\" with a required name.",
    },
    {
      wcag: "2.5.8",
      description: "The default style gives the button at least 24×24px, and 44×44px on touch screens.",
    },
    {
      wcag: "2.1.1",
      description:
        "A native button: Tab reaches it, Enter and Space press it. While pending it stays focusable and ignores presses, so focus is never lost.",
    },
  ],
  examples: [
    {
      name: "Like with a count",
      description:
        "An icon toggle named Like, with a filled heart while pressed and the count after it. The count is the button's description and is announced when the press changes it.",
      code: `<Toggle
  aria-label="Like"
  icon={<HeartIcon />}
  pressedIcon={<HeartSolidIcon />}
  pressed={liked}
  onPressedChange={setLiked}
  count={likes}
  countLabel="likes"
/>`,
    },
    {
      name: "Saving with a rollback",
      description:
        "Set the new state at once, mark it pending while it saves, and set it back on failure: the element announces the rollback message.",
      code: `async function like(pressed: boolean) {
  setLiked(pressed);
  setSaving(true);
  try {
    await save(pressed);
  } catch {
    setLiked(!pressed);
  } finally {
    setSaving(false);
  }
}

<Toggle pressed={liked} onPressedChange={like} pending={saving} rollbackMessage="Like not saved">Like</Toggle>`,
    },
    {
      name: "Group",
      description: "One alignment at a time. The group needs a name; each toggle keeps its own tab stop.",
      code: `<ToggleGroup type="single" aria-label="Text alignment" value={align} onValueChange={setAlign}>
  <ToggleGroupItem value="left">Left</ToggleGroupItem>
  <ToggleGroupItem value="center">Center</ToggleGroupItem>
  <ToggleGroupItem value="right">Right</ToggleGroupItem>
</ToggleGroup>`,
    },
    {
      name: "Vue",
      description:
        "Import Toggle from toggle.vue; bind the state with v-model:pressed. The icon and pressed-icon slots are decorative.",
      code: `<script setup lang="ts">
import Toggle from '@/components/ui/vue/toggle.vue';
</script>

<template>
  <Toggle v-model:pressed="liked" aria-label="Like" :count="likes" count-label="likes" :pending="saving">
    <template #icon><HeartIcon /></template>
    <template #pressed-icon><HeartSolidIcon /></template>
  </Toggle>
</template>`,
    },
    {
      name: "Plain HTML",
      description:
        "Write the button yourself and import toggle-element.ts once in your bundle; listen for artui-pressed-change. The same markup works in Svelte and Angular templates. Until the element is defined the button is hidden with visibility, so it never shows a toggle that does nothing.",
      code: `<artui-toggle>
  <button type="button">Like</button>
  <span data-artui-count>12 <span class="artui-toggle-count-label">likes</span></span>
</artui-toggle>`,
    },
  ],
  related: ["Switch", "OptionGroup"],
  donts: [
    {
      code: `<Toggle pressed={liked} onPressedChange={setLiked}>{liked ? 'Liked' : 'Like'}</Toggle>`,
      reason:
        "The name changes with the state, so screen readers hear \"Liked, pressed\" and speech users lose the word they said. Keep \"Like\"; aria-pressed says the rest. In development the element reports it (WCAG 4.1.2).",
    },
    {
      code: `<artui-toggle>
  <button type="button">♥ Like <span data-artui-count>12</span></button>
</artui-toggle>`,
      reason: "A count inside the button changes its name with every like. Put the count after the button.",
    },
    {
      code: `<form>
  <artui-toggle><button type="button" name="newsletter">Newsletter</button></artui-toggle>
</form>`,
      reason: "A toggle sends nothing with a form. Use a checkbox, or a switch for a setting that applies at once. In development the element warns.",
    },
  ],
};

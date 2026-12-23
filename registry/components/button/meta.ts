import type { ComponentMeta } from "../../lib/meta-types";

export const meta: ComponentMeta = {
  name: "Button",
  description:
    "The <artui-button> custom element wraps one native <button> and rules out the common mistakes: it adds type=\"button\" when type is left out, so a button in a form never submits by accident, and hides the icons inside from screen readers. aria-pressed on the button, or pressed on the host, makes it a toggle button: the host's pressed attribute is the state, the element keeps aria-pressed in step, and a press flips it unless the app cancels the press or controls the state. A toggle button's count, such as a like count, describes the button and is announced once when the press changed it, never when other people did. pending keeps the button focusable and its size and ignores every press: a plain button says aria-disabled, shows a spinner that slows down under reduced motion and says pendingLabel once when the author sets one; a toggle button says aria-busy, keeps showing its state, and announces a rollback message when pending ends with the state from before the press. <artui-button-group> names a set of toggle buttons and keeps one pressed at most with type=\"single\". In React and Vue a button without a name, an aria-label next to text, a placeholder name such as \"icon\", a toggle-only prop such as count on a plain button and pressed without onPressedChange are compile errors; in development the element reports a missing name, a link or role=\"button\" in place of the button, a control inside it, and on a toggle button a name that changes with the state, a name that says the state and a count inside the button, in every framework.",
  status: "beta",
  files: ["button-element.ts", "button-group-element.ts", "button.css"],
  frameworks: {
    react: {
      files: ["react/button.tsx"],
      registryDependencies: ["lib/class-name.ts", "lib/use-element-event.ts", "lib/use-required-context.ts"],
    },
    vue: {
      files: ["vue/button.vue", "vue/button-group.vue", "vue/button-group-item.vue"],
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
      type: "ButtonText",
      required: false,
      oneOf: "name",
      description: "The button's text and name.",
      vue: "label",
    },
    {
      name: "aria-label",
      type: "ButtonText",
      required: false,
      oneOf: "name",
      description: "Name of an icon button.",
    },
    {
      name: "aria-labelledby",
      type: "string",
      required: false,
      oneOf: "name",
      description: "Id of the element that names an icon button.",
    },
    {
      name: "icon",
      type: "ReactNode",
      required: true,
      when: "without text",
      description: "Decorative icon before the text, hidden from screen readers.",
      only: "react",
    },
    {
      name: "icon slot",
      type: "slot",
      required: false,
      description: "Decorative icon before the text, hidden from screen readers; give one when the button has no label.",
      only: "vue",
    },
    {
      name: "type",
      type: "\"button\" | \"submit\" | \"reset\"",
      required: false,
      defaultValue: "\"button\"",
      when: "plain",
      description: "What a press does in a form; by default nothing. A toggle button is always \"button\".",
    },
    {
      name: "pending",
      type: "boolean",
      required: false,
      defaultValue: "false",
      description: "The app is busy with the last press: presses are ignored, focus stays. A plain button shows a spinner; a toggle button says aria-busy and keeps its state.",
    },
    {
      name: "pendingLabel",
      type: "AccessibleText",
      required: false,
      when: "plain",
      description: "Said once when pending begins; without it nothing is said.",
    },
    {
      name: "disabled",
      type: "boolean",
      required: false,
      defaultValue: "false",
      description: "Native disabled: the button leaves the tab order.",
    },
    {
      name: "focusableWhenDisabled",
      type: "boolean",
      required: false,
      defaultValue: "false",
      description: "With disabled: aria-disabled instead, so the button stays reachable and can say why.",
    },
    {
      name: "pressed",
      type: "boolean",
      required: false,
      when: "toggle",
      description: "Makes it a toggle button: the state, controlled; needs onPressedChange. In Vue, :pressed without v-model is the first state.",
      vue: "v-model:pressed",
    },
    {
      name: "defaultPressed",
      type: "boolean",
      required: false,
      when: "toggle",
      description: "Makes it a toggle button that keeps its own state, starting with this one.",
      only: "react",
    },
    {
      name: "onPressedChange",
      type: "(pressed: boolean) => void",
      required: false,
      when: "toggle",
      description: "Runs on a press with the state it asks for; keep pressed as it is to refuse.",
      vue: "@update:pressed",
    },
    {
      name: "pressedIcon",
      type: "ReactNode",
      required: false,
      when: "toggle",
      description: "Shown instead of icon while pressed, such as a filled heart.",
      vue: "pressed-icon slot",
      vueType: "slot",
    },
    {
      name: "count",
      type: "number | string",
      required: false,
      when: "toggle",
      description: "A number after the button that describes it, such as the likes.",
    },
    {
      name: "countLabel",
      type: "AccessibleText",
      required: false,
      when: "toggle",
      description: "Words read after the count, not shown: \"likes\" makes \"12 likes\".",
    },
    {
      name: "rollbackMessage",
      type: "AccessibleText",
      required: false,
      defaultValue: "\"Change not saved\"",
      when: "toggle",
      description: "Announced when pending ends with the state from before the press.",
    },
    {
      name: "className",
      type: "string",
      required: false,
      description: "Class on the <button>; other button attributes go there too.",
      vue: "class",
    },
    {
      name: "ButtonGroup.type",
      type: "\"single\" | \"multiple\"",
      required: true,
      description: "One button pressed at most, or any number.",
    },
    {
      name: "ButtonGroup.aria-label",
      type: "AccessibleText",
      required: false,
      oneOf: "name",
      description: "Name of the group.",
    },
    {
      name: "ButtonGroup.aria-labelledby",
      type: "string",
      required: false,
      oneOf: "name",
      description: "Id of the element that names the group.",
    },
    {
      name: "ButtonGroup.value",
      type: "string | null | string[]",
      required: false,
      description: "The pressed values, controlled; string or null when single, an array when multiple.",
      vue: "v-model",
    },
    {
      name: "ButtonGroup.defaultValue",
      type: "string | null | string[]",
      required: false,
      description: "The first value of an uncontrolled group.",
      only: "react",
    },
    {
      name: "ButtonGroup.onValueChange",
      type: "(value: string | null | string[]) => void",
      required: false,
      description: "Runs with the new value after a press.",
      vue: "@update:model-value",
    },
    {
      name: "ButtonGroup.className",
      type: "string",
      required: false,
      description: "Class on <artui-button-group>.",
      vue: "class",
    },
    {
      name: "ButtonGroupItem.value",
      type: "string",
      required: true,
      description: "What the group's value holds while this button is pressed. Takes Button's other props, except the state and type.",
    },
  ],
  parts: [
    { key: "Button", react: "Button", vue: "Button" },
    {
      key: "ButtonGroup",
      react: "ButtonGroup",
      vue: "ButtonGroup",
      description: "A named group of toggle buttons; the group holds which are pressed.",
    },
    {
      key: "ButtonGroupItem",
      react: "ButtonGroup.Item",
      vue: "ButtonGroupItem",
      in: ["ButtonGroup"],
      description: "A toggle button in the group.",
    },
  ],
  element: {
    tag: "artui-button",
    attributes: [
      {
        name: "pending",
        type: "boolean",
        required: false,
        description: "The app is busy: presses ignored; a spinner and aria-disabled, or aria-busy on a toggle button. Also a property.",
      },
      {
        name: "pending-label",
        type: "string",
        required: false,
        when: "plain",
        description: "Said once when pending begins; without it nothing is said.",
      },
      {
        name: "pressed",
        type: "boolean",
        required: false,
        when: "toggle",
        description: "The state of a toggle button; pressed=\"false\" counts as released. Also a property.",
      },
      {
        name: "controlled",
        type: "boolean",
        required: false,
        when: "toggle",
        description: "The app sets pressed itself; a press only fires artui-pressed-change.",
      },
      {
        name: "rollback-message",
        type: "string",
        required: false,
        defaultValue: "\"Change not saved\"",
        when: "toggle",
        description: "Announced when pending ends with the state from before the press.",
      },
      {
        name: "value",
        type: "string",
        required: false,
        when: "in a group",
        description: "What the group reports while this button is pressed; required in a group.",
      },
    ],
    markup: [
      {
        element: "<button>",
        placement: "direct child, the only one",
        required: true,
        needsOneOf: ["text", "aria-label", "aria-labelledby"],
        description: "The button. The element adds type=\"button\" when type is left out.",
      },
      {
        element: "aria-pressed=\"false\"",
        placement: "on the <button>",
        required: false,
        when: "toggle",
        description: "Makes it a toggle button, also before the script runs; \"true\" when it starts pressed.",
      },
      {
        element: "aria-disabled=\"true\"",
        placement: "on the <button>",
        required: false,
        description: "Disabled but focusable: the element ignores every press.",
      },
      {
        element: "<svg>, [data-artui-icon]",
        placement: "in the <button>",
        required: false,
        description: "An icon; the element hides it from screen readers. On a toggle button \"unpressed\" and \"pressed\" show one per state.",
      },
      {
        element: "[data-artui-count]",
        placement: "after the <button>",
        required: false,
        when: "toggle",
        description: "The count; it describes the button.",
      },
      {
        element: "<artui-button-group>",
        placement: "around toggle buttons",
        required: false,
        needsOneOf: ["aria-label", "aria-labelledby"],
        description: "A group: type=\"single\" or \"multiple\" (default); controlled leaves every button to the app.",
      },
    ],
  },
  accessibility: [
    {
      wcag: "4.1.2",
      description:
        "A native <button> with a name from its text, aria-label or aria-labelledby, never two. Icons inside are hidden. A toggle button says its state with aria-pressed and keeps one name in both states. In development the element reports a missing or placeholder name, a link or role=\"button\" in place of the button, a control inside it, and on a toggle button a name that changes after a press or ends in a state word such as \"on\".",
    },
    {
      wcag: "2.5.3",
      description: "Visible text and aria-label never sit on one button, so speech users can say what they see.",
    },
    {
      wcag: "4.1.3",
      description:
        "Polite status messages, without moving focus: a plain button's pending label once when pending begins (without one nothing is said), a toggle button's count once when the press changed it (never when other people did), and the rollback message when a save failed.",
    },
    {
      wcag: "1.3.1",
      description: "A count is tied to its button with aria-describedby. A button group is role=\"group\" with a required name.",
    },
    {
      wcag: "2.1.1",
      description:
        "Tab reaches it and Enter and Space press it. While pending or focusable-when-disabled it stays in the tab order and ignores presses, so focus is never lost. Every button in a group is its own tab stop.",
    },
    {
      wcag: "2.4.7",
      description: "A 2px focus ring in the accent colour, offset from the edge; CanvasText in forced colours.",
    },
    {
      wcag: "2.5.8",
      description: "The default style gives every button, toggle buttons included, at least 44×44px.",
    },
    {
      wcag: "2.3.3",
      description: "Under reduced motion the spinner turns four times slower instead of stopping, so it still says work goes on.",
    },
  ],
  examples: [
    {
      name: "Icon button",
      description: "An icon and no text: aria-label names it; leaving the name out is a compile error.",
      code: `<Button aria-label="Delete list" icon={<TrashIcon />} onClick={remove} />`,
    },
    {
      name: "Pending",
      description: "While the app saves, the button keeps focus and its size, ignores presses and says \"Saving draft\" once.",
      code: `<Button type="submit" pending={isSaving} pendingLabel="Saving draft">Save</Button>`,
    },
    {
      name: "Disabled but focusable",
      description: "The button stays in the tab order and describes why it cannot be pressed.",
      code: `<Button disabled focusableWhenDisabled aria-describedby="publish-why">Publish</Button>
<p id="publish-why">Add a title first.</p>`,
    },
    {
      name: "Toggle button with a count",
      description:
        "pressed and onPressedChange make it a toggle button. Named Like, with a filled heart while pressed and the count after it. The count describes the button and is announced when the press changes it.",
      code: `<Button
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

<Button pressed={liked} onPressedChange={like} pending={saving} rollbackMessage="Like not saved">Like</Button>`,
    },
    {
      name: "Button group",
      description: "One alignment at a time. The group needs a name; each button keeps its own tab stop.",
      code: `<ButtonGroup type="single" aria-label="Text alignment" value={align} onValueChange={setAlign}>
  <ButtonGroup.Item value="left">Left</ButtonGroup.Item>
  <ButtonGroup.Item value="center">Center</ButtonGroup.Item>
  <ButtonGroup.Item value="right">Right</ButtonGroup.Item>
</ButtonGroup>`,
    },
    {
      name: "Vue",
      description:
        "Import Button from button.vue; the label prop is the text and the icon slot is decorative. v-model:pressed makes it a toggle button.",
      code: `<script setup lang="ts">
import Button from '@/components/ui/vue/button.vue';
</script>

<template>
  <Button label="Save" type="submit" :pending="saving" />
  <Button v-model:pressed="liked" label="Like" :count="likes" count-label="likes" />
</template>`,
    },
    {
      name: "Plain HTML",
      description:
        "Write the button yourself and import button-element.ts once in your bundle; aria-pressed makes it a toggle button, and artui-pressed-change reports each press. The same markup works in Svelte and Angular templates.",
      code: `<artui-button>
  <button type="button">Save</button>
</artui-button>

<artui-button>
  <button type="button" aria-pressed="false">Like</button>
  <span data-artui-count>12 <span class="artui-button-count-label">likes</span></span>
</artui-button>`,
    },
  ],
  related: ["Switch", "OptionGroup", "Tooltip", "Share"],
  donts: [
    {
      code: `<Button aria-label="Delete" icon={<TrashIcon />}>Delete</Button>`,
      reason: "aria-label replaces the visible text for screen readers. Keep one name. A compile error in React and Vue.",
    },
    {
      code: `<artui-button>
  <a href="/lists/new">New list</a>
</artui-button>`,
      reason:
        "A link that looks like a button is styling: style the <a> and leave <artui-button> out. In development the element reports it.",
    },
    {
      code: `<Button pressed={liked} onPressedChange={setLiked}>{liked ? 'Liked' : 'Like'}</Button>`,
      reason:
        "The name changes with the state, so screen readers hear \"Liked, pressed\" and speech users lose the word they said. Keep \"Like\"; aria-pressed says the rest. In development the element reports it (WCAG 4.1.2).",
    },
    {
      code: `<artui-button>
  <button type="button" aria-pressed="false">♥ Like <span data-artui-count>12</span></button>
</artui-button>`,
      reason: "A count inside the button changes its name with every like. Put the count after the button.",
    },
    {
      code: `<form>
  <artui-button><button type="button" aria-pressed="false" name="newsletter">Newsletter</button></artui-button>
</form>`,
      reason: "A toggle button sends nothing with a form. Use a checkbox, or a switch for a setting that applies at once. In development the element warns.",
    },
  ],
};

import type { ComponentMeta } from "../../lib/meta-types";

export const meta: ComponentMeta = {
  name: "Dialog",
  description:
    "The <artui-dialog> custom element enhances a native <dialog> that buttons open with commandfor and command=\"show-modal\", so triggers and the close button work before any script runs. The browser handles the focus trap, top layer and Escape. The element names the dialog after its heading and description, closes it on a backdrop press, moves focus to the content on open and back to the trigger on close, and keeps aria-expanded on the triggers in step. With alert it is an alert dialog: role=\"alertdialog\", a required description, no close button, no backdrop dismiss, and focus on the cancel button. With drawer it is a panel from the bottom edge on a narrow screen and a centred dialog on a wide one. In React and Vue a missing title, or an alert without description or cancel label, is a compile error; in development the element reports a missing title, close button, content, description or cancel button in every framework.",
  status: "stable",
  files: ["dialog-element.ts", "dialog.css"],
  frameworks: {
    react: { files: ["react/dialog.tsx"], registryDependencies: ["lib/class-name.ts", "lib/use-element-event.ts"] },
    vue: { files: ["vue/dialog-trigger.vue", "vue/dialog.vue"] },
  },
  registryDependencies: ["lib/a11y-types.ts", "lib/accessible-name.ts", "lib/artui-element.ts", "lib/dev-report.css", "lib/dev-report.ts", "lib/dom.ts", "lib/dom-types.ts", "lib/light-dismiss.ts", "lib/wcag.ts"],
  props: [
    {
      name: "alert",
      type: "boolean",
      required: false,
      defaultValue: "false",
      description: "Makes it an alert dialog: role=\"alertdialog\", no close button, no backdrop dismiss.",
    },
    {
      name: "open",
      type: "boolean",
      required: true,
      description: "Whether the dialog is open; a change calls showModal() or close().",
    },
    {
      name: "onClose",
      type: "() => void",
      required: true,
      description: "Runs after any close; set open to false here.",
    },
    {
      name: "children",
      type: "ReactNode",
      required: true,
      description: "The body; needs a control besides the close button. With alert, your actions; the cancel button follows them.",
    },
    {
      name: "title",
      type: "AccessibleText",
      required: false,
      oneOf: "name",
      description: "Visible heading that names the dialog.",
    },
    {
      name: "aria-labelledby",
      type: "string",
      required: false,
      oneOf: "name",
      description: "Id of the element that names the dialog.",
    },
    {
      name: "description",
      type: "AccessibleText",
      required: false,
      description: "Text under the title, read when the dialog opens; required with alert.",
    },
    {
      name: "cancelLabel",
      type: "AccessibleText",
      required: true,
      when: "alert only",
      description: "Text of the cancel button the dialog renders; focus starts on it.",
    },
    {
      name: "initialFocusRef",
      type: "RefObject<HTMLElement | null>",
      required: false,
      description: "Element to focus on open; else the first control.",
      when: "without alert",
      only: "react",
    },
    {
      name: "returnFocusRef",
      type: "RefObject<HTMLElement | null>",
      required: false,
      description: "Element to focus after close; else the element that opened it.",
      vueType: "HTMLElement | null",
    },
    {
      name: "closeOnBackdropClick",
      type: "boolean",
      required: false,
      defaultValue: "true",
      when: "without alert",
      description: "Whether a backdrop press closes it; Escape always does.",
    },
    {
      name: "drawer",
      type: "boolean",
      required: false,
      defaultValue: "false",
      description: "On a screen up to 40rem wide, a panel from the bottom edge; centred on a wider one.",
    },
    {
      name: "id",
      type: "string",
      required: false,
      description: "Id of the <dialog>; pass it to DialogTrigger's controls.",
    },
    {
      name: "className",
      type: "string",
      required: false,
      description: "Class on the <dialog>.",
    },
    {
      name: "DialogTrigger.controls",
      type: "string",
      required: true,
      description: "Id of the dialog it opens.",
    },
    {
      name: "DialogTrigger.open",
      type: "boolean",
      required: true,
      description: "The dialog's open state, written as aria-expanded.",
    },
    {
      name: "DialogTrigger.children",
      type: "AccessibleText",
      required: false,
      oneOf: "name",
      description: "Button text.",
    },
    {
      name: "DialogTrigger.aria-label",
      type: "AccessibleText",
      required: false,
      oneOf: "name",
      description: "Name without visible text.",
    },
    {
      name: "DialogTrigger.aria-labelledby",
      type: "string",
      required: false,
      oneOf: "name",
      description: "Id of the element that names the button.",
    },
  ],
  parts: [
    { key: "Dialog", react: "Dialog", vue: "Dialog" },
    {
      key: "DialogTrigger",
      react: "DialogTrigger",
      vue: "DialogTrigger",
      in: ["anywhere"],
      description: "A <button> that opens the dialog. It sets type, command, commandfor and the aria-* state itself; other button attributes pass through.",
    },
  ],
  element: {
    tag: "artui-dialog",
    attributes: [
      {
        name: "open",
        type: "boolean",
        required: false,
        description: "Opens the dialog, even open=\"false\"; remove it on close.",
      },
      {
        name: "alert",
        type: "boolean",
        required: false,
        description: "Makes it an alert dialog: role=\"alertdialog\", no backdrop dismiss, focus on [data-artui-cancel].",
      },
      {
        name: "close-on-backdrop",
        type: "\"false\"",
        required: false,
        when: "without alert",
        description: "\"false\" keeps the dialog open on a backdrop press.",
      },
      {
        name: "drawer",
        type: "boolean",
        required: false,
        description: "On a screen up to 40rem wide, a panel from the bottom edge; centred on a wider one.",
      },
    ],
    markup: [
      {
        element: "<dialog>",
        placement: "direct child",
        required: true,
        needs: ["id"],
        needsOneOf: ["a heading", "aria-labelledby"],
        description: "The dialog; the first <h1> to <h6> or role=\"heading\" names it.",
      },
      {
        element: "<button command=\"close\">",
        placement: "in <dialog>",
        required: true,
        needs: ["commandfor"],
        when: "without alert",
        description: "The close button, pointing at the dialog's id; a <form method=\"dialog\"> button also counts.",
      },
      {
        element: "[data-artui-description]",
        placement: "in <dialog>",
        required: false,
        description: "The description, for aria-describedby; required with alert.",
      },
      {
        element: "<button data-artui-cancel>",
        placement: "in <dialog>",
        required: true,
        when: "alert only",
        description: "The least destructive action, such as Cancel; focus starts on it.",
      },
      {
        element: "<button command=\"show-modal\">",
        placement: "anywhere",
        required: false,
        needs: ["commandfor"],
        description: "A trigger; gets aria-haspopup and aria-expanded, and focus returns to it.",
      },
    ],
  },
  accessibility: [
    {
      wcag: "1.3.1",
      description:
        "The title is a real heading and the description an element marked data-artui-description; the element points aria-labelledby and aria-describedby at them.",
    },
    {
      wcag: "2.1.1",
      description:
        "Every dialog needs a close button, and Dialog renders one; an alert dialog has its cancel button instead. The element reports a dialog without one.",
    },
    {
      wcag: "2.1.2",
      description:
        "showModal() keeps focus inside and makes the rest of the page inert. Escape always closes it.",
    },
    {
      wcag: "2.4.3",
      description:
        "On open, focus goes to autofocus, else the first control after the close button. On close it returns to the element focused before, also where Safari never focused the trigger.",
    },
    {
      wcag: "2.4.7",
      description:
        "The close button shows an outline on keyboard focus, so it stays visible in forced colours.",
    },
    {
      wcag: "4.1.2",
      description:
        "The native <dialog> has the dialog role, or alertdialog with alert; artui adds no aria-modal. React and Vue require exactly one of title or aria-labelledby.",
    },
    {
      wcag: "4.1.2",
      description:
        "Triggers get aria-haspopup=\"dialog\" and an aria-expanded that follows the open state; DialogTrigger also sets aria-controls.",
    },
    {
      wcag: "4.1.2",
      description:
        "With alert, the <dialog> gets role=\"alertdialog\" and aria-describedby points at the description, which React and Vue require.",
    },
    {
      wcag: "2.4.3",
      description:
        "With alert, focus starts on the cancel button, so Enter never confirms by accident. A backdrop press does nothing; Escape answers Cancel.",
    },
  ],
  examples: [
    {
      name: "With DialogTrigger",
      description:
        "DialogTrigger renders a <button commandfor command=\"show-modal\">, so the browser opens the dialog on click, even before hydration. It sets aria-haspopup, aria-expanded and aria-controls, and focus returns to it on close. Call event.preventDefault() in onClick to stop it opening.",
      code: `const [open, setOpen] = useState(false);
<DialogTrigger
  controls="confirm-dialog"
  open={open}
  onClick={() => setOpen(true)}
>
  Delete item
</DialogTrigger>
<Dialog
  id="confirm-dialog"
  open={open}
  onClose={() => setOpen(false)}
  title="Confirm deletion"
>
  <p>This action cannot be undone.</p>
  <button onClick={() => setOpen(false)}>Cancel</button>
  <button onClick={handleConfirm}>Delete</button>
</Dialog>`,
    },
    {
      name: "Basic with title",
      description:
        "Controlled dialog with a visible heading, opened by setting open. A plain button like this one works only after hydration and gets no aria-expanded; DialogTrigger has neither limit.",
      code: `const [open, setOpen] = useState(false);
<button onClick={() => setOpen(true)}>Open dialog</button>
<Dialog open={open} onClose={() => setOpen(false)} title="Confirm deletion">
  <p>This action cannot be undone.</p>
  <button onClick={() => setOpen(false)}>Cancel</button>
  <button onClick={handleConfirm}>Delete</button>
</Dialog>`,
    },
    {
      name: "With description",
      description: "Supplementary description wired via aria-describedby.",
      code: `<Dialog
  open={open}
  onClose={() => setOpen(false)}
  title="Delete account"
  description="Your data will be permanently removed after 30 days."
>
  <button onClick={() => setOpen(false)}>Cancel</button>
  <button onClick={handleDelete}>Delete</button>
</Dialog>`,
    },
    {
      name: "With initialFocusRef",
      description: "Focus lands on a specific element instead of the first focusable one.",
      code: `const cancelRef = useRef<HTMLButtonElement>(null);
<Dialog
  open={open}
  onClose={() => setOpen(false)}
  title="Unsaved changes"
  initialFocusRef={cancelRef}
>
  <button ref={cancelRef} onClick={() => setOpen(false)}>Discard changes</button>
  <button onClick={handleSave}>Save</button>
</Dialog>`,
    },
    {
      name: "With aria-labelledby",
      description: "Label sourced from an external element.",
      code: `<h2 id="dialog-heading">Account settings</h2>
<Dialog open={open} onClose={() => setOpen(false)} aria-labelledby="dialog-heading">
  <p>Manage your account details.</p>
</Dialog>`,
    },
    {
      name: "No backdrop dismiss",
      description: "User must use the close button or Escape to exit.",
      code: `<Dialog
  open={open}
  onClose={() => setOpen(false)}
  title="Required confirmation"
  closeOnBackdropClick={false}
>
  <p>Please confirm before continuing.</p>
  <button onClick={() => setOpen(false)}>OK</button>
</Dialog>`,
    },
    {
      name: "Confirm a destructive action",
      description:
        "alert makes it an alert dialog: role=\"alertdialog\", no close button and no backdrop dismiss. description and cancelLabel are required. The dialog renders the cancel button after your actions and focuses it on open; it closes the dialog, as Escape does.",
      code: `<Dialog
  alert
  id="delete-project"
  open={open}
  onClose={() => setOpen(false)}
  title="Delete project?"
  description="The project and its 24 files are deleted for good."
  cancelLabel="Keep project"
>
  <button onClick={handleDelete}>Delete project</button>
</Dialog>`,
    },
    {
      name: "Vue",
      description:
        "Import Dialog from dialog.vue and DialogTrigger from dialog-trigger.vue, the Vue layer files the CLI writes; dialog.vue imports the element. Bind open with :open and set it back to false in @close. vue-tsc rejects a Dialog without title or aria-labelledby, with both, or without @close. No isCustomElement setting is needed.",
      code: `<script setup lang="ts">
import { ref } from 'vue';

import Dialog from '@/components/ui/vue/dialog.vue';
import DialogTrigger from '@/components/ui/vue/dialog-trigger.vue';

const emit = defineEmits<{ delete: [] }>();
const open = ref(false);

function handleDelete() {
  emit('delete');
  open.value = false;
}
</script>

<template>
  <DialogTrigger controls="confirm-delete" :open="open" @click="open = true">Delete item</DialogTrigger>
  <Dialog id="confirm-delete" :open="open" title="Confirm deletion" @close="open = false">
    <p>This action cannot be undone.</p>
    <button type="button" @click="open = false">Cancel</button>
    <button type="button" @click="handleDelete">Delete</button>
  </Dialog>
</template>`,
    },
    {
      name: "Plain HTML",
      description:
        "Write the <dialog> and its triggers yourself and import dialog-element.ts once in your bundle. The same markup works in Svelte and Angular templates. Triggers are <button commandfor=\"<dialog id>\" command=\"show-modal\"> anywhere on the page. Host attributes: open (opens and closes the dialog when it changes) and close-on-backdrop=\"false\" (only Escape and buttons close it). Mark the description with data-artui-description. Events are the native close and toggle of the <dialog>; read returnValue on close.",
      code: `<button type="button" commandfor="delete-account" command="show-modal">Delete account</button>

<artui-dialog>
  <dialog id="delete-account">
    <h2>Delete account</h2>
    <p data-artui-description>Your data will be permanently removed after 30 days.</p>
    <button type="button" commandfor="delete-account" command="close" aria-label="Close">×</button>
    <form method="dialog">
      <button value="cancel">Cancel</button>
      <button value="delete">Delete account</button>
    </form>
  </dialog>
</artui-dialog>`,
    },
  ],
  related: ["Datepicker"],
  donts: [
    {
      code: `<Dialog open={open} onClose={() => setOpen(false)}>
  <p>Content</p>
</Dialog>`,
      reason:
        "Missing label source. A compile error in React and Vue: every Dialog must have title or aria-labelledby so screen reader users know what the dialog is about. In HTML, Svelte and Angular the element reports a dialog without a title in development.",
    },
    {
      code: `<Dialog
  open={open}
  onClose={() => setOpen(false)}
  title="Heading"
  aria-labelledby="external-id"
>
  <p>Content</p>
</Dialog>`,
      reason:
        "Two label sources at once. A compile error in React and Vue: pass exactly one of title or aria-labelledby.",
    },
    {
      code: `<Dialog open={open} onClose={() => setOpen(false)} title="Session ending">{false}</Dialog>`,
      reason:
        "An open dialog without content. In development the element reports it (WCAG 1.3.1). A dialog whose only focusable element is the close button is reported too (WCAG 2.1.1).",
    },
    {
      code: `<artui-dialog>
  <dialog id="settings">
    <h2>Settings</h2>
    <label>Display name <input name="display-name"></label>
  </dialog>
</artui-dialog>`,
      reason:
        "No close button. Keyboard and screen reader users then depend on Escape alone. Add <button type=\"button\" commandfor=\"settings\" command=\"close\" aria-label=\"Close\">. In development the element reports it.",
    },
    {
      code: `<button type="button" commandfor="settings" command="show-modal">
  <svg aria-hidden="true" viewBox="0 0 20 20">…</svg>
</button>`,
      reason:
        "A trigger without a name. Give it text, aria-label or aria-labelledby. In development the element reports it.",
    },
  ],
};

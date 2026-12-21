import type { ComponentMeta } from "../../lib/meta-types";

export const meta: ComponentMeta = {
  name: "Combobox",
  description:
    "The <artui-combobox> custom element turns a labelled text <input> and a role=\"listbox\" after it into an editable combobox with list autocomplete (WAI-ARIA 1.2). Focus stays in the input, which keeps its label, name and form; the active option is pointed at with aria-activedescendant, and the listbox is a manual popover anchored under the input. Options come from children, from a <datalist> the element filters (native suggestions until it upgrades), or from the app as the user types, with a loading state. Matching ignores case and accents, the matched text is highlighted without touching the DOM, and result counts are announced politely after typing pauses. Without free-text, text that names no option is invalid; the form submits the accepted option's value. In React and Vue a missing or doubled name, a non-text input type and a results message without {count} are compile errors; in development the element reports a missing input, name, listbox, option text, group name, duplicate values and a short fixed list that should be a select.",
  status: "beta",
  files: ["combobox-element.ts", "combobox.css"],
  frameworks: {
    react: { files: ["react/combobox.tsx"], registryDependencies: ["lib/use-element-event.ts"] },
    vue: { files: ["vue/combobox-group.vue", "vue/combobox-option.vue", "vue/combobox.vue"] },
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
      name: "label",
      type: "AccessibleText",
      required: false,
      description: "Visible label, rendered inside the host above the field; it also names the listbox. Exactly one of label, aria-label or aria-labelledby.",
    },
    {
      name: "aria-label",
      type: "AccessibleText",
      required: false,
      description: "Name without a visible label, for the input and the listbox; excludes label and aria-labelledby.",
    },
    {
      name: "aria-labelledby",
      type: "string",
      required: false,
      description: "Id of the element that names the field and the listbox, such as a <label for> your form layout renders; excludes label and aria-label.",
    },
    {
      name: "value",
      type: "string",
      required: false,
      description: "The value of the accepted option, or the text with freeText. A change sets the field (Vue: v-model).",
    },
    {
      name: "defaultValue",
      type: "string",
      required: false,
      description: "The value the field starts with; the server HTML shows the text of the option it names.",
    },
    {
      name: "onValueChange",
      type: "(value: string) => void",
      required: false,
      description: "Called when the user accepts an option, commits text or clears the field (Vue: update:modelValue).",
    },
    {
      name: "onQueryChange",
      type: "(query: string) => void",
      required: false,
      description: "Called with the text whenever the user changes it, never in the middle of an IME composition. Load options here (Vue: @query-change).",
    },
    {
      name: "filter",
      type: "boolean",
      required: false,
      defaultValue: "false",
      description: "The element hides the options that do not contain the text, ignoring case and accents. Leave it off when the app filters or searches.",
    },
    {
      name: "freeText",
      type: "boolean",
      required: false,
      defaultValue: "false",
      description: "Any text is a value. Without it, text that names no option is invalid and keeps the form from submitting.",
    },
    {
      name: "loading",
      type: "boolean",
      required: false,
      defaultValue: "false",
      description: "Options are loading: the listbox is aria-busy and shows loadingMessage while it is empty. Nothing is announced until loading ends.",
    },
    {
      name: "open",
      type: "boolean",
      required: false,
      description: "Whether the list is open (Vue: v-model:open). The list shows only when it has options or a message.",
    },
    {
      name: "onOpenChange",
      type: "(open: boolean) => void",
      required: false,
      description: "Called when the user opens or closes the list.",
    },
    {
      name: "clearable",
      type: "boolean",
      required: false,
      defaultValue: "false",
      description: "Renders a clear button over the end of the input, out of the tab order (Escape clears from the keyboard).",
    },
    {
      name: "clearLabel",
      type: "AccessibleText",
      required: false,
      defaultValue: "\"Clear\"",
      description: "Name of the clear button.",
    },
    {
      name: "type",
      type: "'text' | 'search' | 'email' | 'url' | 'tel'",
      required: false,
      defaultValue: "\"text\"",
      description: "Input type; only types that edit text.",
    },
    {
      name: "loadingMessage",
      type: "AccessibleText",
      required: false,
      defaultValue: "\"Loading…\"",
      description: "Shown in the empty list while loading.",
    },
    {
      name: "noResultsMessage",
      type: "AccessibleText",
      required: false,
      defaultValue: "\"No results.\"",
      description: "Shown in the list and announced when nothing matches.",
    },
    {
      name: "resultsMessage",
      type: "`${string}{count}${string}`",
      required: false,
      defaultValue: "\"{count} results available.\"",
      description: "Announced when several options match; {count} becomes the number.",
    },
    {
      name: "oneResultMessage",
      type: "AccessibleText",
      required: false,
      defaultValue: "\"1 result available.\"",
      description: "Announced when one option matches.",
    },
    {
      name: "invalidMessage",
      type: "AccessibleText",
      required: false,
      defaultValue: "\"Choose one of the suggestions.\"",
      description: "Validation message for text that names no option, without freeText.",
    },
    {
      name: "Option.value",
      type: "string",
      required: true,
      description: "Combobox.Option (Vue: ComboboxOption): the value submitted and reported when the option is accepted. Unique in the list.",
    },
    {
      name: "Option.children",
      type: "ReactNode",
      required: true,
      description: "What the option shows; its text is the option's accessible name. Vue: the default slot.",
    },
    {
      name: "Option.label",
      type: "AccessibleText",
      required: false,
      description: "The text written to the input when the option is accepted. Required in React when the children are not plain text (a picture, a second line).",
    },
    {
      name: "Option.disabled",
      type: "boolean",
      required: false,
      defaultValue: "false",
      description: "Shown, skipped by the arrow keys and not accepted (aria-disabled).",
    },
    {
      name: "Group.label",
      type: "AccessibleText",
      required: true,
      description: "Combobox.Group (Vue: ComboboxGroup): names the group and shows above its options.",
    },
    {
      name: "Group.children",
      type: "ReactNode",
      required: true,
      description: "The options of the group. Vue: the default slot.",
    },
  ],
  accessibility: [
    {
      wcag: "4.1.2",
      description:
        "The input gets role=combobox, aria-autocomplete=list, aria-expanded and aria-controls; the active option is announced through aria-activedescendant and aria-selected while focus stays in the field. A missing or empty name on the input, the listbox, a group or the clear button is reported in development and is a compile error in React and Vue where the layer can see it.",
    },
    {
      wcag: "2.1.1",
      description:
        "Down and Up open the list and move through the options, Alt+Down opens it without moving, Alt+Up closes it, Enter accepts, Escape closes and then clears, Home, End, Left and Right return to the text. Keys pressed while an input method composes text are left to it.",
    },
    {
      wcag: "4.1.3",
      description:
        "The number of results, or that there are none, is announced politely once typing pauses for half a second, through a live region in the shadow root. Loading is not announced; the listbox is aria-busy instead.",
    },
    {
      wcag: "1.3.1",
      description:
        "Groups are role=group with a name. Every option needs text; a picture-only option needs data-label. The highlight of the matched text uses the Custom Highlight API, so it never splits the option's text or changes its name.",
    },
    {
      wcag: "3.3.1",
      description:
        "Without free-text, text that names no option sets a validation message on the input, so the form does not submit it, and aria-invalid once the text is committed, not on every key.",
    },
    {
      wcag: "2.5.8",
      description: "Options and the clear button are at least 44px high.",
    },
  ],
  examples: [
    {
      name: "A fixed list the element filters",
      description: "Static options, filtered as the user types, ignoring case and accents.",
      code: `<Combobox label="City" name="city" filter>
  <Combobox.Option value="bru">Brussels</Combobox.Option>
  <Combobox.Option value="ant">Antwerp</Combobox.Option>
  <Combobox.Option value="lie">Liège</Combobox.Option>
</Combobox>`,
    },
    {
      name: "Options loaded as the user types",
      description: "The app searches on onQueryChange and renders the results; rich options carry a label for the input.",
      code: `<Combobox label="Person" loading={isLoading} onQueryChange={search} onValueChange={setPersonId}>
  {people.map((person) => (
    <Combobox.Option key={person.id} value={person.id} label={person.name}>
      <img src={person.avatar} alt="" />
      <span>{person.name}</span> <small>{person.email}</small>
    </Combobox.Option>
  ))}
</Combobox>`,
    },
    {
      name: "Plain HTML",
      description:
        "Write the input and the listbox yourself and import combobox-element.ts once in your bundle. The same markup works in Svelte and Angular templates. Host attributes: filter, free-text, loading, open, value and the message strings. Events on the host: artui-query-change { query }, artui-value-change { value, label }, artui-open-change { open }. Accepting an option also fires input and change on the input. On submit the form gets the option's data-value under the input's name.",
      code: `<label for="city">City</label>
<artui-combobox filter>
  <input id="city" name="city" autocomplete="off">
  <div role="listbox" aria-label="Cities" popover="manual">
    <div role="option" data-value="bru">Brussels</div>
    <div role="option" data-value="ant">Antwerp</div>
  </div>
</artui-combobox>`,
    },
  ],
  related: ["select"],
  donts: [
    {
      code: `<Combobox label="Size" filter>
  <Combobox.Option value="s">Small</Combobox.Option>
  <Combobox.Option value="m">Medium</Combobox.Option>
  <Combobox.Option value="l">Large</Combobox.Option>
</Combobox>`,
      reason:
        "Three fixed choices and nothing else allowed is a select: every option shows at once and nobody has to type. In development the element warns below six fixed options.",
    },
    {
      code: `<label>City
  <artui-combobox>…</artui-combobox>
</label>`,
      reason: "The label then wraps every option too, so the input is named after all of them. In development the element reports it.",
    },
  ],
};

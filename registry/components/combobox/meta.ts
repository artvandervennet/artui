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
      oneOf: "name",
      description: "Visible label, rendered as a <label> above the input.",
    },
    {
      name: "aria-label",
      type: "AccessibleText",
      required: false,
      oneOf: "name",
      description: "Name without a visible label.",
    },
    {
      name: "aria-labelledby",
      type: "string",
      required: false,
      oneOf: "name",
      description: "Id of the element that names the input.",
    },
    {
      name: "children",
      type: "ReactNode",
      required: false,
      description: "The options and groups.",
    },
    {
      name: "value",
      type: "string",
      required: false,
      description: "The accepted option's value, or the text with freeText; controlled.",
      vue: "v-model",
    },
    {
      name: "defaultValue",
      type: "string",
      required: false,
      description: "The first value, uncontrolled.",
    },
    {
      name: "onValueChange",
      type: "(value: string) => void",
      required: false,
      description: "Called when the user accepts an option, commits text or clears the field.",
      vue: "@update:model-value",
    },
    {
      name: "onQueryChange",
      type: "(query: string) => void",
      required: false,
      description: "Called with the text as the user types; load options here.",
    },
    {
      name: "open",
      type: "boolean",
      required: false,
      description: "Whether the list is open, controlled.",
      vue: "v-model:open",
    },
    {
      name: "onOpenChange",
      type: "(open: boolean) => void",
      required: false,
      description: "Called when the user opens or closes the list.",
      vue: "@update:open",
    },
    {
      name: "filter",
      type: "boolean",
      required: false,
      defaultValue: "false",
      description: "Hides options that don't contain the text; leave off when you filter yourself.",
    },
    {
      name: "freeText",
      type: "boolean",
      required: false,
      defaultValue: "false",
      description: "Any text is a value; without it, text that names no option is invalid.",
    },
    {
      name: "loading",
      type: "boolean",
      required: false,
      defaultValue: "false",
      description: "Marks the list busy and shows loadingMessage while it is empty.",
    },
    {
      name: "clearable",
      type: "boolean",
      required: false,
      defaultValue: "false",
      description: "Adds a clear button after the input.",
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
      type: "\"text\" | \"search\" | \"email\" | \"url\" | \"tel\"",
      required: false,
      defaultValue: "\"text\"",
      description: "Type of the input.",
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
      description: "Shown and announced when nothing matches.",
    },
    {
      name: "resultsMessage",
      type: "`${string}{count}${string}`",
      required: false,
      defaultValue: "\"{count} results available.\"",
      description: "Announced when several options match; must hold {count}.",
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
      description: "Validation message for text that names no option.",
    },
    {
      name: "...input attributes",
      type: "InputHTMLAttributes",
      required: false,
      defaultValue: "autoComplete=\"off\"",
      description: "Go to the <input>: name, id, disabled, required, className. Not role or list.",
      vue: "other attributes",
    },
    {
      name: "Option.value",
      type: "string",
      required: true,
      description: "Value of the option, submitted with the form; unique.",
    },
    {
      name: "Option.children",
      type: "ReactNode",
      required: false,
      description: "What the option shows; plain text also names it.",
    },
    {
      name: "Option.label",
      type: "AccessibleText",
      required: true,
      when: "content not plain text",
      description: "Name of the option, written to the input.",
    },
    {
      name: "Option.disabled",
      type: "boolean",
      required: false,
      defaultValue: "false",
      description: "Shows the option but skips it.",
    },
    {
      name: "Option.className",
      type: "string",
      required: false,
      description: "Class on the option.",
    },
    {
      name: "Group.label",
      type: "AccessibleText",
      required: true,
      description: "Name of the group, read by screen readers and shown above its options.",
    },
    {
      name: "Group.children",
      type: "ReactNode",
      required: true,
      description: "The options in the group.",
    },
    {
      name: "Group.className",
      type: "string",
      required: false,
      description: "Class on the group.",
    },
  ],
  parts: [
    { key: "Combobox", react: "Combobox", vue: "Combobox" },
    { key: "Group", react: "Combobox.Group", vue: "ComboboxGroup", in: ["Combobox"] },
    { key: "Option", react: "Combobox.Option", vue: "ComboboxOption", in: ["Combobox", "Group"] },
  ],
  element: {
    tag: "artui-combobox",
    attributes: [
      {
        name: "filter",
        type: "boolean",
        required: false,
        description: "Hides options that don't contain the text; always on with a <datalist>.",
      },
      {
        name: "free-text",
        type: "boolean",
        required: false,
        description: "Any text is a value; without it, text that names no option is invalid.",
      },
      {
        name: "loading",
        type: "boolean",
        required: false,
        description: "Marks the list busy and shows loading-message while it is empty.",
      },
      {
        name: "open",
        type: "boolean",
        required: false,
        description: "Opens the list; follows the user's opens and closes.",
      },
      {
        name: "value",
        type: "string",
        required: false,
        description: "Selects the option with that data-value, or with free-text sets the text.",
      },
      {
        name: "results-message",
        type: "string",
        required: false,
        defaultValue: "\"{count} results available.\"",
        description: "Announced when several options match; must hold {count}.",
      },
      {
        name: "one-result-message",
        type: "string",
        required: false,
        defaultValue: "\"1 result available.\"",
        description: "Announced when one option matches.",
      },
      {
        name: "no-results-message",
        type: "string",
        required: false,
        defaultValue: "\"No results.\"",
        description: "Shown and announced when nothing matches.",
      },
      {
        name: "loading-message",
        type: "string",
        required: false,
        defaultValue: "\"Loading…\"",
        description: "Shown in the empty list while loading.",
      },
      {
        name: "invalid-message",
        type: "string",
        required: false,
        defaultValue: "\"Choose one of the suggestions.\"",
        description: "Validation message for text that names no option.",
      },
    ],
    markup: [
      {
        element: "<input>",
        placement: "direct child, first",
        required: true,
        needsOneOf: ["<label for>", "aria-label", "aria-labelledby"],
        description: "The field; type text, search, email, url or tel.",
      },
      {
        element: "<div role=\"listbox\" popover=\"manual\">",
        placement: "direct child, after the input",
        required: true,
        needsOneOf: ["aria-label", "aria-labelledby"],
        description: "Holds the options; a <datalist> can take its place.",
      },
      {
        element: "[role=\"option\"]",
        placement: "in the listbox or a group",
        required: true,
        needsOneOf: ["text", "data-label"],
        description: "One choice; data-value (unique) is submitted, data-label written to the input, aria-disabled=\"true\" skips it.",
      },
      {
        element: "[role=\"group\"]",
        placement: "in the listbox",
        required: false,
        needsOneOf: ["aria-label", "aria-labelledby"],
        description: "A named group of options.",
      },
      {
        element: "<label for>",
        placement: "before <artui-combobox>",
        required: false,
        description: "Visible label; outside the host, so it doesn't name the options too.",
      },
      {
        element: "<button>",
        placement: "direct child, after the input",
        required: false,
        needsOneOf: ["aria-label", "text"],
        description: "Clears the field.",
      },
    ],
  },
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

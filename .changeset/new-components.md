---
'@artui/registry': minor
---

Add nine components, each as a custom element with React and Vue layers.

- `tabs` (`<artui-tabs>`): a tab list of buttons and one panel per tab. Arrow keys follow orientation and writing direction, hidden panels stay findable with find-in-page, and every panel shows without script.
- `switch` (`<artui-switch>`): a native checkbox with `role="switch"`, optional on/off text and a pending state while a change saves.
- `radio-group` (`<artui-radio-group>`): native radios in a fieldset, as a list or as clickable cards, with a required message and a server error.
- `checkbox-group` (`<artui-checkbox-group>`): native checkboxes in a fieldset, with select all, a minimum and a maximum.
- `combobox` (`<artui-combobox>`): a text field with a list of suggestions from children, a `<datalist>` or results the app loads while the user types.
- `popover` (`<artui-popover>`): a panel anchored to the button that opens it, as plain content, a named group or a small non-modal dialog.
- `field` (`<artui-field>`): ties a label, a hint and an error message to one control, shows errors after the user leaves the field or submits, and focuses the first invalid control.
- `toggle` (`<artui-toggle>`, `<artui-toggle-group>`): a pressed or unpressed button with a fixed name, an optional count and a pending state.
- `disclosure` (`<artui-disclosure>`): one show/hide region on `<details>` or on a heading with a button.

In React and Vue a missing name, legend or label is a compile error. In every framework the element reports wrong markup in development.

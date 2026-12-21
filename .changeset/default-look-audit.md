---
'@artui/registry': minor
---

A pass over every component's default look, in light, dark and forced colours. Components already copied into a project change when you run `artui update`.

**All text controls** (a plain control in a field, select, combobox, password, datepicker) share one look: 44px minimum height, `8px 12px` padding, `--artui-radius-sm`, a `--artui-control-border` edge, `--artui-bg` and `--artui-fg`, and a label of weight 500. An invalid control's edge is 2px, so the state does not depend on colour. A read-only input is filled with `--artui-surface-2`.

**Tokens**

- Dark mode applies to `[data-scheme='dark']` on `<html>` only. `<artui-scheme>` carries the same attribute and turned itself dark on a light page.
- `--artui-color-error` has a lighter value in dark mode (`oklch(0.7 0.16 25)`), so error text reaches 4.5:1.

**Field**

- The error message comes before the control: label, hint, error, control. A message written after the control is reported in development (WCAG 1.3.2).
- The control sits 8px below the texts, which stay 4px apart. Texts use line height 1.5 (`--artui-field-line-height`).
- A long error wraps under its first word, not under the "!" mark.
- A disabled field fades only its control. "(optional)" and the counter are muted.
- A plain `<select>` draws its own caret. A rule that sets the `background` shorthand on it removes the caret; set `background-color`.
- `--artui-field-error-color` is no longer declared; unset, it follows `--artui-color-error`.

**Select**: group names are no longer uppercase, the tag ×, clear-all and caret are 24px targets, and a standalone select shows the invalid edge.

**Combobox and password**: any `<label>` inside the host is stacked above the field, with or without the layers' class. Both get a disabled style.

**Datepicker**: disabled days are struck through, today's ring stays while the day has focus, the calendar button has a hover style, and a day is `max(44px, 3em)` so weekday names stay apart at large text.

**Slider**: with two thumbs, the start value sits below the track, so close values no longer overlap.

**Radio-group, checkbox-group and scheme**

- Options side by side are 1.25em apart (`--artui-radio-group-inline-gap`, `--artui-checkbox-group-inline-gap`, `--artui-scheme-choice-gap`).
- Radios are 1.15em, like checkboxes. Hints are small and muted. The legend has weight 500.
- An error has the field's "!" mark, read as "Error:" (`--artui-radio-group-error-label`, `--artui-checkbox-group-error-label`).
- A card's radio lines up with the first line of its title, and hover no longer replaces a checked card's tint.

**Toggle**: a pressed toggle has a 2px accent edge and stays visible in forced colours.

**Accordion, tabs, dropdown-menu and toggle**: a disabled item that stays focusable dims its text, not its whole box, so its focus ring keeps full contrast.

**Tabs**: the panel's space is a margin and its focus ring sits 4px out. A vertical panel starts level with the first tab. Arrow keys scroll a focused tab into view.

**Nav**: the link row keeps 4px of room for focus rings (`--artui-nav-ring-room`), and a focused item in an overflowing row scrolls into view.

**Dialog**: children of the React and Vue body are 12px apart and buttons side by side 8px. A dialog without a title starts its content beside the close button, not under it.

**Popover**: the close button takes 24px of row height, and the panel keeps 4px from the viewport edge.

**Dropdown-menu**: the focused item and an open submenu's trigger use the system highlight in forced colours.

**Toast**: icon, title, action and close line up on the title's line. The focus ring also shows after Alt+T. The action has a border in forced colours.

Hover styles on disclosure, tabs, nav, radio-group, checkbox-group, scheme, combobox, password, popover and share apply only where the device can hover.

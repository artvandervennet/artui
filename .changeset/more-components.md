---
'@artui/registry': minor
---

Add twelve components. Each is a custom element with typed React and Vue layers, compile errors for the mistakes the types can see, and development errors on the page for the rest.

- **Button** (`<artui-button>`): a named button with a pending state and an option to stay focusable while disabled. An icon-only button without a name does not compile. With `pressed` and `onPressedChange` (or `defaultPressed`) in React, `v-model:pressed` in Vue, or `aria-pressed` on the `<button>` in HTML, it is a toggle button with a fixed name, an optional count and a rollback message. `ButtonGroup` (`<artui-button-group type="single|multiple">`) holds toggle buttons of which one or several are pressed.
- **Tooltip** (`<artui-tooltip>`): names or describes one control, on hover and on keyboard focus, never on touch. Escape closes it.
- **Number field** (`<artui-number-field>`): reads and writes numbers in the user's locale and submits a plain number. Arrow keys, Page Up and Page Down step the value; the mouse wheel does not. It goes inside a Field, which holds its label, hint and error.
- **Progress** (`<artui-progress>`) and **Meter** (`<artui-meter>`): the native elements with a required name and value text. Progress announces completion once.
- **Breadcrumb** (`<artui-breadcrumb>`): a named list of links with the current page marked.
- **Skip link** (`<artui-skip-link>`): hidden until it has focus, and moves focus to its target.
- **Pagination** (`<artui-pagination>`): links or buttons, always on one row, with Previous and Next in a fixed place. It shows fewer numbers when the row does not fit.
- **Table** (`<artui-table>`): a native table with a required caption and a scroll region that keyboard users can reach when it overflows. `sortable` makes every column sort: the table sorts numbers, dates and text itself, with `sortValue` (`data-sort-value`) for formatted cells, or hands sorting to the app with `sort` and `onSortChange`. It also has row selection with a select-all checkbox, an empty row, a `busy` state, a sticky header and a sticky first column.
- **File upload** (`<artui-file-upload>`): the native file input with a file list, a drop area and checks on type, size and count. It goes inside a Field, which holds its label, hint and error.
- **Error summary** (`<artui-error-summary>`): lists a form's errors after a failed submit, takes focus, and links to each field.
- **Tree** (`<artui-tree>`): a nested list as a tree view with one Tab stop, the arrow keys, typeahead and `*`. Items can be selected one or several at a time, or be links.

Changes to existing components:

- **Dialog** has an `alert` mode for confirmations: `role="alertdialog"`, focus starts on Cancel, and a click on the backdrop does not close it. In React and Vue it requires a description and a cancel label.
- **Dropdown menu** opens as a context menu from `ContextTrigger` (`[data-artui-context-trigger]`): on a right click at the pointer, or from the context-menu key below the focused element. Shift with a right click keeps the browser menu. `DropdownMenu.Bar` (`<artui-menubar>`) joins several menus into one menubar for application menus: one Tab stop, arrow keys between the menus, and switching on hover while a menu is open.
- **Field** leaves focus to an error summary after a failed submit when the form has one, shows the errors Number field and File upload find, and no longer asks a file input for `autocomplete`.
- **Popover**'s development messages point to Tooltip for hover text.
- `lib/roving-focus.ts` takes `isRtl` and mirrors the left and right arrow keys; Tabs uses it.

Docs: a new Which component? guide compares the components that look alike, and each of those pages links to it.

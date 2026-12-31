# @artui/registry

## 1.3.0

### Minor Changes

- 6b16eb9: Pagination: each "…" is now a button that opens a field for the page to go to. Enter goes to the page typed, a number past the last page goes to the last page, and Escape or leaving the field cancels. The typed page fires `artui-page-change`; between links, React and Vue go to `getHref(page)`, and hand-written markup needs the new `page-href="?page={page}"` attribute, without which the "…" stays text. The new `jumpLabel` prop (`jump-label` attribute) names the button and the field, "Go to page" by default.

  Docs: "Browse components" on the landing page and `/docs/components` open Button, not Accordion.

## 1.2.0

### Minor Changes

- bc8771d: Add `drawer` to Dialog. On a screen up to `40rem` wide the dialog is then a panel that comes up from the bottom edge; on a wider one it stays centred. A press outside it closes it, as with any dialog.
- 72186a3: Show how long a toast stays. A toast that goes by itself has a bar along its bottom edge that shrinks until the toast leaves, and stands still while the timer is paused. Style it with `artui-toaster::part(timer)`; `display: none` there leaves it out. `--artui-toast-max-inline-size` sets how wide a toast can get.

### Patch Changes

- 72186a3: Pause a toast while the pointer is over it in Chrome too. Chrome sent the toaster no hover events, so there the toast went while someone was still reading it.

## 1.1.1

### Patch Changes

- 9f74040: Nav: with `spy`, no link is current while the reader is above the first section. The link of the last section read used to stay marked after scrolling back to the top of the page, into a hero for example. `artui-current-change` fires with `link: null` when that happens.

## 1.1.0

### Minor Changes

- b58b366: `registry.json` describes each component's API in more detail, and the docs' API tab is built from it. A prop can now say which group of props it belongs to when exactly one of them is required (`oneOf`), when it applies (`when`), its name and type in Vue (`vue`, `vueType`) and whether only one layer has it (`only`). A component lists its `parts` (which sub-component goes in which) and its `element`: the tag, its attributes and the markup it looks for.

  Prop descriptions are shorter, and some rows were wrong or missing: the card link's `children` is typed `CardLinkText`, the image's `alt` is `SafeAlt` with `loading` defaulting to `"lazy"`, and `children` is listed for Select and the dropdown-menu items.

- b58b366: Five new components, taking over the behaviour that lived in the Gesso design system:

  - **Nav** (`<artui-nav>`): a navigation landmark of plain links that folds under a Menu toggle on narrow screens. The folded links are inert while closed and close on a link, Escape, an outside click or focus leaving. `data-fold` actions fold into the menu, and `spy` marks the section in view with `aria-current="location"`.
  - **Password** (`<artui-password>`): a native password input with a show/hide button (`aria-pressed`). A mouse press keeps the caret in the field, and the password is hidden again on submit, on disable and on disconnect.
  - **Share** (`<artui-share>`): a button that opens the share sheet, copies the link where there is none and says so, and shows the link to copy by hand where the clipboard refuses.
  - **Scheme** (`<artui-scheme>`): a system, light and dark switch as one button or three radios. It writes `data-scheme` on `<html>`, keeps `<meta name="color-scheme">`, every switch and every tab in step, and ships the head script that applies a remembered scheme before the first paint.
  - **Card** (`<artui-card>`): a card whose whole surface follows its one main link, in plain CSS, while links and buttons inside it keep their own clicks and keyboard users meet one link.

  Each has React and Vue layers that reject a missing accessible name at compile time, and development checks in every framework.

  Also:

  - `artui-tokens.css` follows `data-scheme` next to the `.dark` class.
  - Development warnings: something that works but should be better is logged with `console.warn` and does not turn the element red.
  - A link or button whose only content is an image is named by the image's alt text.

- b58b366: Datepicker: the error message sits above the input, between the label and the field, with the "!" mark the field's errors have (`--artui-dp-error-label` sets what a screen reader says for it). The React and Vue layers render it there; in hand-written markup, move the `[data-artui-error-message]` element before the input. One written after the input is reported in development (WCAG 1.3.2). No space is kept for an empty message any more.

  The invalid edge is a real 2px border. In Firefox the browser's own picker button was painted over part of the inset shadow that drew it.

- b58b366: A pass over every component's default look, in light, dark and forced colours. Components already copied into a project change when you run `artui update`.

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

  **Option-group and scheme**

  - Options side by side are 1.25em apart (`--artui-option-group-inline-gap`, `--artui-scheme-choice-gap`).
  - Radios are 1.15em, like checkboxes. Hints are small and muted. The legend has weight 500.
  - An error has the field's "!" mark, read as "Error:" (`--artui-option-group-error-label`).
  - A card's radio lines up with the first line of its title, and hover no longer replaces a checked card's tint.

  **Toggle button**: a pressed toggle button has a 2px accent edge and stays visible in forced colours.

  **Accordion, tabs, dropdown-menu and toggle buttons**: a disabled item that stays focusable dims its text, not its whole box, so its focus ring keeps full contrast.

  **Tabs**: the panel's space is a margin and its focus ring sits 4px out. A vertical panel starts level with the first tab. Arrow keys scroll a focused tab into view.

  **Nav**: the link row keeps 4px of room for focus rings (`--artui-nav-ring-room`), and a focused item in an overflowing row scrolls into view.

  **Dialog**: children of the React and Vue body are 12px apart and buttons side by side 8px. A dialog without a title starts its content beside the close button, not under it.

  **Popover**: the close button takes 24px of row height, and the panel keeps 4px from the viewport edge.

  **Dropdown-menu**: the focused item and an open submenu's trigger use the system highlight in forced colours.

  **Toast**: icon, title, action and close line up on the title's line. The focus ring also shows after Alt+T. The action has a border in forced colours.

  Hover styles on disclosure, tabs, nav, option-group, scheme, combobox, password, popover and share apply only where the device can hover.

- b58b366: Add twelve components. Each is a custom element with typed React and Vue layers, compile errors for the mistakes the types can see, and development errors on the page for the rest.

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

- b58b366: Add seven components, each as a custom element with React and Vue layers.

  - `tabs` (`<artui-tabs>`): a tab list of buttons and one panel per tab. Arrow keys follow orientation and writing direction, hidden panels stay findable with find-in-page, and every panel shows without script.
  - `switch` (`<artui-switch>`): a native checkbox with `role="switch"`, optional on/off text and a pending state while a change saves.
  - `option-group` (`<artui-option-group>`): native radios in a fieldset, or checkboxes with `multiple`, as a list or as clickable cards. One answer has a required message; several have select all, a minimum and a maximum. Both take a server error.
  - `combobox` (`<artui-combobox>`): a text field with a list of suggestions from children, a `<datalist>` or results the app loads while the user types.
  - `popover` (`<artui-popover>`): a panel anchored to the button that opens it, as plain content, a named group or a small non-modal dialog.
  - `field` (`<artui-field>`): ties a label, a hint and an error message to one control, shows errors after the user leaves the field or submits, and focuses the first invalid control.
  - `disclosure` (`<artui-disclosure>`): one show/hide region on `<details>` or on a heading with a button.

  In React and Vue a missing name, legend or label is a compile error. In every framework the element reports wrong markup in development.

- b58b366: A single `Select` can now be named with `label`, which renders a visible `<label>` inside `<artui-select>`, and it still needs exactly one of `label`, `aria-label` or `aria-labelledby`. A `<label for>` inside `<artui-select>`, hand-written or rendered from the multi-mode `Control` text, now shows above the select or field, and a click on it focuses the control.
- b58b366: The accordion, datepicker, dialog, dropdown menu, select, slider and toast are easier to restyle, and the datepicker's calendar is no longer squeezed.

  - **Datepicker calendar.** Opened from a field near the left edge of the page, or on a phone, the calendar was squeezed to about 30px per day and its close button was cut off. It now keeps its days 44px wide, flips to the side where it fits, and where it fits on neither side it is centred in the full width above or below the field. Down to a 320px-wide screen, the days stay 44px on a touch screen and shrink to about 37px with a mouse.
  - **Two new shared tokens.** `--artui-fg-muted` is the colour of secondary text, which was drawn with opacity before. Several of those texts were below 4.5:1: days of other months (2.3:1), the select placeholder (3.7:1) and the slider bounds (4.4:1). `--artui-control-border` is the edge of a form control: the date input, the select field and the slider rail. Their old edge, `--artui-border`, reached only 1.35:1, so form controls now have a darker edge by default (3.7:1). `--artui-border` stays the colour of dividers and of the edges of dialogs, menus and toasts. If you set `--artui-border` to restyle your inputs, set `--artui-control-border` as well. If you set your own `--artui-fg` and `--artui-bg`, set `--artui-fg-muted` too.
  - **Toast parts.** `artui-toaster::part(toast | icon | title | description | action | close)`, and tokens for its font sizes. Its buttons are at least 24px, and 44px on a touch screen.
  - **Select parts.** In multiple mode an option carries `selected` and `disabled` as part names (`::part(option selected)`), and the caret, group label, tag remove button and clear-all button are parts. The host has `data-open` while the list is open. The single select's chevron follows `--artui-select-caret-color` and shows in forced-colours mode.
  - **Colour tokens instead of the text colour.** `--artui-slider-rail-color`, `--artui-slider-fill-color`, `--artui-slider-thumb-ring-color`, `--artui-slider-thumb-ring-width` and `--artui-dp-hover-bg`.
  - **Font weight tokens** for the accordion headings, the dialog title and the datepicker's month and weekdays.
  - **Dropdown menu.** `--artui-dropdown-content-padding` and `--artui-dropdown-sub-offset` are read on the menu, so a section of the page can set them, in any length unit. A value of `0` now means 0.
  - **Datepicker tokens** are declared on `:root`, like every other component's, so they can be set on any ancestor. New: `--artui-dp-padding`.
  - **Slider value labels** are drawn in the text colour. They were in the accent colour, which reached 3.9:1 as text. `--artui-slider-value-color` sets another one.
  - **The default accent is darker** in light mode: `oklch(0.5 0.13 200)`, from `0.58`. White text on the old accent reached 3.9:1; it is now 5.3:1, and the accent as text is at least 4.5:1 on every default surface. The dark-mode accent is unchanged.
  - Hover colours only apply on devices that can hover, so a tap no longer leaves one behind.
  - The development misuse overlay is a fixed red that a theme can't recolour.

- b58b366: Slider: a thumb pushed past the other no longer stops there. The other thumb takes over the move and the focus, by pointer and by keyboard, so a range can be dragged through itself while the first input always holds the lower value. A disabled thumb still stops the other one.

### Patch Changes

- b58b366: Fixes three problems found when installing a component into a Nuxt 4 project.

  - The accordion, dialog, dropdown menu and select files now type-check on TypeScript 5.9. The types for `CommandEvent` and the `source` option of `showPopover()` arrived in TypeScript's DOM types only after 5.9, so the new `lib/dom-types.ts` declares them. Nothing changes at runtime.
  - `add` now installs the design tokens, `artui-tokens.css`, with the first component. Without them the components had no background or colours. The file goes to the new `paths.styles` in `components.json`, or next to the shared helpers when that is not set, and `add` says to import it once from your global stylesheet. A tokens file you edited is never replaced without asking.
  - `init` now proposes `app/components/ui` and `app/lib/artui` in a Nuxt 4 project, and `src/components/ui` and `src/lib/artui` in a project with a `src/` folder.
  - The tokens file is shared by every component, so `info` and `diff` report it once, on its own line: up to date, changed locally, or newer in the registry. `components.json` now records a hash of the tokens the CLI last wrote, so `update --yes` and `update --overwrite` still take newer tokens but keep a file you changed, and say so. Asked interactively, `update` treats it like any other file.
  - A project that lists `nuxt` but not `vue` is now detected as a Vue project.
  - New `components.json` files no longer contain `style`, which nothing read. Existing files with it keep working.
  - The `$schema` URL in `components.json` now points at a real JSON Schema, so editors can check and complete the file.

- b58b366: The dialog's close button lines up with the title and sits in the corner. It took a 44px row of its own before, which pushed the cross below the title and left a gap under it. The button is still 44px to press.
- b58b366: **Error summary:** a summary that lists an error from the server above an `<artui-field>` no longer reports that no element has the id its link points at. The field gives its control that id a moment after the summary checks its links, which happened with the React and Vue `Field` when the input had no `id` of its own.
- b58b366: Fixes for pages without a CSS reset, for menus on a phone, and for a table and a nav in a frame.

  - **Dropdown menu:** an open menu no longer closes when only the height of the window changes, as it does on a phone when the address bar hides or the keyboard opens. It still closes when the width changes.
  - **Dialog, datepicker calendar, menu, nav links, skip link:** their sizes now count padding and border (`box-sizing: border-box`). Before, a dialog was 50px wider than its maximum and ran off a 360px screen, and nav links and the skip link were 64px and 68px tall, not 44px.
  - **Table:** a sortable table that scrolls inside its box no longer makes the page scroll past its end. Its hidden live region stood after the table, outside the box.
  - **Nav:** `spy` measures the reading area in the nav's own document. Inside a frame it used the window of the page around the frame.
  - **Tokens:** `artui-tokens.css` now sets `color-scheme` with the dark and light palettes, so the page canvas, scrollbars and native controls such as radios and checkboxes match a page that is dark or light through `.dark`, `.light` or `data-scheme`.

- b58b366: Slider: in Firefox a thumb dragged into the other one stopped just past it. Firefox ends its own drag when a script sets the dragged input's value, which the hand-over does. From the first hand-over to the release the pointer now moves the thumb, so a range can be dragged through itself in Firefox as in Chrome and Safari.

## 1.0.0

### Major Changes

- 065eaad: Every component is now a custom element (`<artui-image>`, `<artui-accordion>`, `<artui-dialog>`, `<artui-menu>`, `<artui-select>`, `<artui-slider>`, `<artui-datepicker>`, `<artui-toaster>`), so artui works in plain HTML, server templates and any framework. Each element wraps the browser's own markup where there is one, which keeps the page usable before the script loads.

  React projects keep the same component names and props: each component ships a thin React layer on top of its element, and misuse is still a compile error. Vue projects get a typed Vue layer: one `.vue` file per component part in `components/ui/vue/`, which writes the element markup and turns misuse into `vue-tsc` errors, such as a missing heading level or alt text. It needs Vue 3.5.41 or newer and no `isCustomElement` setting; `vue-tsc` has to run in the build for the errors to stop it. In development every element also checks itself and marks misuse with a red overlay and a console error. Turn that on outside a bundler with `globalThis.ARTUI_DEV = true` or `<meta name="artui-dev">`.

  `<artui-datepicker>` takes a `week-start` attribute (`weekStart` in React, `week-start` in Vue) with a lowercase English day name such as `sunday`, so the calendar week can start on any day; without it the week starts on the locale's first day, which can now also be Saturday.

  Breaking: re-running `artui add` installs the element and its React layer, which now lands in a `react/` folder (`components/ui/react/accordion.tsx`). The old `accordion.tsx` stays where it was, so point your imports at the new file and delete the old one. The rendered DOM changes. The accordion no longer renders `<details>`: each item is a heading with a `<button>` inside, followed by its panel, because screen readers drop a heading inside `<summary>`. Its `--artui-accordion-summary-padding` token is now `--artui-accordion-trigger-padding`. `lib/dev-overlay.tsx` is gone. The elements need Safari 26.2, Chrome or Edge 135, Firefox 144, or newer (the versions that support invoker commands).

  The CLI records a `framework` in `components.json` (detected from `package.json` by `artui init`) and copies only the files for that framework. A config without the field is treated as React.

## 0.9.1

### Patch Changes

- 0b1d157: Make the Datepicker's tests pass in any month. Two of them looked for a day in May 2026 in a calendar that opens on today's month, so they failed from June on. The tests now take 20 May 2026 for today; the component is unchanged.

## 0.9.0

### Minor Changes

- e07167c: Accessibility audit fixes across Datepicker, Dialog, Accordion, and Select.

  **Datepicker**

  - On open, focus now lands on the previous-month button and the current selection is announced via the live region ("15 May 2026 selected" / "No date selected") (WCAG 2.4.3).
  - Arrow-key day navigation moves focus synchronously (no post-render lag), and the focused day now has a distinct `:focus-visible` ring so it is visibly tracked while navigating (WCAG 2.1.1, 2.4.7).
  - Grid cells now report `aria-selected="false"` when unselected instead of omitting the attribute (WCAG 4.1.2).
  - Invalid-date errors are now specific — e.g. "30 February isn't a valid date. Enter a valid date in MM/DD/YYYY format." and "Month must be 1–12. …" — instead of a generic message (WCAG 3.3.1).

  **Dialog**

  - New `DialogTrigger` subcomponent (exported alongside `Dialog`) that wires `aria-haspopup="dialog"`, `aria-expanded` (reflecting open state), and `aria-controls` automatically. `Dialog` gains an optional `id` prop so the trigger's `aria-controls` resolves to the `<dialog>` element. Consumers keep owning the `open` state (WCAG 4.1.2).

  **Accordion**

  - Disabled item headers are removed from the tab order (`tabIndex={-1}`); `aria-disabled` alone left them focusable, which caused screen readers to announce the previously-focused item. Tab now skips disabled headers, matching the existing arrow-key behavior.

  **Select (multi mode)**

  - Tab order corrected: the combobox trigger is now the first tab stop, with chip remove buttons reached afterward (DOM reordered; visual layout preserved via CSS `order`).
  - The trigger now has an `aria-describedby` summary of the current selection ("3 selected: Apple, Banana, Cherry" / "None selected") announced when focus lands on it (WCAG 1.3.1).

### Patch Changes

- 25780fc: refactor code structure for improved readability and maintainability

## 0.8.0

### Minor Changes

- bceb557: fixed some bugs

### Patch Changes

- 489fbc0: fixed order of items

## 0.7.1

### Patch Changes

- bbfb680: fixed css

## 0.7.0

### Minor Changes

- 8061bb6: Add Select component — a dual-mode, native-`<select>`-backed accessible select control.

  **Mode discriminant.** A single `multiple` boolean prop is the TypeScript discriminant between the two modes, giving each a fully separate prop surface at the type level.

  **Single mode** (no `multiple` prop). Renders a real, styled native `<select>` element. No custom panel, no chips — just a semantically correct select that delegates all keyboard navigation and form behaviour to the browser. Accessible name is required at compile time via `AccessibleNameProps` on the root (`aria-label` or `aria-labelledby`). Supports `name`, `disabled`, controlled `value`/`onValueChange` (string), and `defaultValue`. Option children become `<option>` elements; Group children become `<optgroup>` elements.

  **Multi mode** (`multiple={true}`). A hidden `<select multiple>` acts as the form and value source of truth, while a `Select.Control` field provides the interaction layer. The Control renders a single fixed-width bordered field — a presentational `div` — split into a flexible field region (chips inline + label/placeholder, which wraps onto new rows) and a pinned actions region (an optional clear-all `<button>` followed by the open/close trigger `<button>` with its decorative caret `▾`). The field keeps a stable width and only the chips wrap; the clear-all and caret never move. The clear-all button precedes the trigger in tab order. All interactive elements are DOM siblings inside the div, never nested inside a `<button>`, making the HTML valid and compatible with all assistive technology.

  - **Control** (`Select.Control`) — the unified field. `AccessibleNameProps` on Control enforces an accessible name on the trigger at compile time (one of `aria-label`, `aria-labelledby`, or `children` — TypeScript error otherwise). `placeholder` shows inside the trigger when nothing is selected; hidden when chips are present. `removeLabel` customises each chip's remove-button accessible name. `showClearAll`/`clearAllLabel` opt-in to a clear-all button.
  - **Content** (`Select.Content`) — wraps both render passes: native slot (options into the hidden `<select multiple>`) and custom slot (ARIA listbox). The listbox opens as a non-modal floating overlay (`position: fixed`, anchored to the field) so it never reflows the page; it repositions on scroll/resize and stays open while the option list scrolls internally. Guards against empty Content, duplicate Option values, empty/whitespace Option labels at runtime via `withErrorOverlay`.
  - **Option** — reads slot context to render either `<option>` (native) or `role="option"` div (custom). Label registration runs in the native pass only.
  - **Group** (`Select.Group label="…"`) — renders `<optgroup>` in native slot and `role="group"` with a visually-hidden header in the custom slot. Dev overlay fires for empty group labels.

  **Keyboard contract (multi mode).** Arrow Up/Down navigate options (no wrap). Home/End jump to ends. Space/Enter toggle without closing. Escape and Tab close and return focus to trigger. Printable-character typeahead. Backspace on trigger removes last chip. When the last chip is removed (via remove button or Backspace), focus is rescued to the trigger.

  **Announcements.** A visually-hidden `aria-live="polite"` region announces every selection change (e.g. "React added, 2 selected") and clear-all ("All selections cleared").

  **Visual accessibility.** Selection conveyed by checkmark icon (not colour alone). Field focus ring shown only on keyboard focus via `:has(.artui-select-trigger:focus-visible)` — mouse clicks do not show the ring. Individual chip remove and clear-all buttons have `:focus-visible` outlines. `forced-colors` block preserves Windows High Contrast Mode. 44 px minimum touch targets on field, remove buttons, and clear-all. Chip entrance animation gated behind `prefers-reduced-motion: no-preference`.

- 8061bb6: Add Slider component — accessible single-thumb and two-thumb range primitive following the WAI-ARIA APG Slider and Slider (Multi-Thumb) patterns. Per-thumb accessible names enforced at compile time via the `readonly [SliderThumbDescriptor, SliderThumbDescriptor]` tuple; passing empty thumb descriptors is a type error. `aria-valuetext` wired automatically from `formatValue` for non-numeric domains (currencies, weekdays, labels). When a thumb's value crosses the other thumb's via keyboard or pointer drag, focus and value-identity transfer seamlessly to the other thumb so the gesture continues without releasing and re-grabbing. Per-thumb `aria-valuemin` / `aria-valuemax` recompute on every render so each thumb's reported range stays consistent with the current ordering. `aria-disabled` used instead of `disabled` so AT can still inspect the thumb. `prefers-reduced-motion` gates all track-fill and thumb-position transitions. Focus indicators use `outline` (not `box-shadow`) for Windows High Contrast Mode. 44×44 CSS px hit area via `::before` pseudo-element. Five dev-overlay runtime guards: missing thumb names, out-of-range values, range slider without a group label, invalid `step`, and `value`/`thumbs` arity mismatch.

## 0.6.0

### Minor Changes

- 58924d8: Add Toast component — transient-notification primitive built on the native Popover API (`popover="manual"`) so the browser owns top-layer stacking and Toast never fights z-index with modals or other floating UI. Two persistent live regions are mounted by `ToastProvider` before any toast is shown: a `role="status"` polite region for `info`/`success` and a `role="alert"` assertive region for `warning`/`error` — toasts append into the matching region so AT announces without focus moving, satisfying 4.1.3 by construction. Auto-dismiss timer is genuinely 2.2.1-compliant: pauses on `pointerenter`, `focusin`, `document.visibilityState !== 'visible'`, and `prefers-reduced-motion: reduce`; toasts with an `action` clamp to a 10 s minimum; `duration: null` means persistent; close button is always present. No focus theft (2.1.1): Toast never auto-focuses; `Alt+T` moves focus into the newest toast on demand, `F6` uses native landmark cycling, `Esc` dismisses the focused toast with `stopPropagation()` so it doesn't also close an underlying modal. Focus is captured on `show()` and restored on dismiss/action/Esc (2.4.3), unless the user moved on. Type is conveyed via colour, icon, AND a visually-hidden `"Success: " | "Error: " | "Warning: " | "Information: "` prefix in the live-region text (1.4.1); action/close buttons use `outline` not `box-shadow` for Windows High Contrast (2.4.7) and meet 44×44 px (2.5.5). Polyfill fallback: when the Popover API is unsupported, regions fall back to fixed-positioned containers with a high z-index — semantics unchanged. Compile-time enforcement: `title` and `action.label` are generic `AccessibleText<T>` so empty/whitespace/placeholder strings like `""` or `"image"` are rejected at the call site. Four runtime dev-overlay guards: `useToast()` outside provider (throws), multiple `ToastProvider` instances mounted, region missing at fire time, error toast with finite duration < 10 s and no action.

## 0.5.0

### Minor Changes

- cb4f6e5: Add Accordion component — accessible disclosure pattern built on native `<details>` / `<summary>` and improved to close the gaps native leaves open. Foundation gives 1.3.1 trigger↔panel association, 1.3.1 closed-panel-hidden, 2.1.1 Enter/Space toggling, and 4.1.2 state for free. Layered on top: single-expand coordination across siblings (via the native `name=""` attribute plus a `toggle`-event JS fallback for non-supporting webviews), full APG keyboard contract across summaries (Up/Down/Home/End with wrap, skip disabled), and — most importantly — focus moves into `Accordion.Panel` on user-initiated expand so the screen reader actually announces the disclosed content, fixing the "panel text not announced" gap found across every major library (Chakra, PrimeReact, shadcn, MUI). Compile-time accessible-name enforcement on `Accordion.Trigger` via `AccessibleNameProps`; required `headingLevel` prop (no default) forces the consumer to align the accordion with their page outline. Four dev-overlay runtime guards: item-without-trigger, item-without-panel, duplicate-values, empty.

  Improved docs

- cb4f6e5: improved docs

## 0.4.0

### Minor Changes

- 9cf6063: Add DropdownMenu component — accessible dropdown following the WAI-ARIA APG Menu Button pattern with single-level submenus, full keyboard contract (arrows, Home/End, typeahead, Escape, ArrowRight/Left for sub-menus), compile-time accessible name enforcement via AccessibleNameProps, and five dev-overlay runtime guards.

  Fix Dialog NVDA blank-read bug — the Dialog component previously unmounted its native `<dialog>` element while it was still in `showModal()` modal state, causing NVDA's virtual buffer to get stranded with no content to read. The `<dialog>` is now always kept in the DOM; `.close()` is called via a dedicated close-transition effect before any unmount can occur.

## 0.3.0

### Minor Changes

- 0a13d07: refactor(styling): per-component CSS files with modern CSS

  Every component now ships its own `<name>.css` file alongside `<name>.tsx` instead of inlining a `STYLE` template string and injecting it into `<head>` at runtime. The new files use native CSS nesting and logical properties (`margin-block-end`, `inset-inline-end`, `padding-inline`) throughout, and each declares its component-scoped custom properties in a `:root` block at the top. Class names are unchanged — consumers who already styled around `.artui-dialog`, `.artui-dp-*`, etc. keep working without modification.

  Consumers who reinstall via the CLI receive the new `.css` files automatically. Consumers who hand-copied component sources previously will need to copy the new `.css` file and delete the old `injectStyle()`/`STYLE` block.

- 0a13d07: feat(dialog): add accessible Dialog component

  Native `<dialog>` with `showModal()` providing browser-managed focus trap, top-layer rendering, and Escape handling. Discriminated-union props enforce exactly one label source (`title` or `aria-labelledby`) at compile time. Three runtime dev overlays cover empty children (WCAG 1.3.1), unfocusable body content (WCAG 2.1.1), and unresolvable aria-labelledby (WCAG 4.1.2). A hidden sentinel close button guarantees at least one focus stop. Focus is captured on open and restored on close.

## 0.2.1

### Patch Changes

- aba3bfc: Promote Datepicker from beta to stable.

## 0.2.0

### Minor Changes

- c380c97: Registry versioning + docs coupling. The registry now stamps its `package.json` version into `registry.json`, and the docs site publishes an immutable snapshot at `/registry/v<version>/registry.json` alongside the existing `/registry.json` "latest". The CLI accepts an optional `version` field in `components.json` to pin installs to a specific registry release, and validates that the fetched registry's version matches the pin. The docs site shows a registry-version badge and an install banner with the matching `components.json` snippet so docs and CLI always agree.

## 0.1.0

### Minor Changes

- a8cd519: Add Datepicker: accessible date input + calendar popup (issue #3).

  Follows the WAI-ARIA APG Date Picker Dialog pattern. Passes all 9 WCAG criteria that no peer library (Chakra UI, PrimeReact, shadcn/ui, Ant Design, MUI) satisfies simultaneously:

  - 1.3.1 — text input is a first-class entry path; errors wired via `aria-describedby`
  - 2.1.1 — full keyboard navigation including arrow keys, Home/End, PageUp/Down
  - 2.1.2 — no focus trap; Escape always exits; selecting a date also exits
  - 2.4.3 — `role="dialog"` with `aria-labelledby` pointing at the month/year `<h2>`
  - 2.4.7 — `outline`-based focus rings visible in Windows High Contrast Mode
  - 3.3.1 — invalid date errors and external `error` prop both use `aria-describedby`
  - 3.3.2 — compile-time enforcement: exactly one of `label`, `aria-label`, or `aria-labelledby` required
  - 4.1.2 — `aria-selected`, `aria-current="date"`, `aria-haspopup`, `aria-expanded` all wired
  - 4.1.3 — `aria-live="polite"` region announces month changes

  Runtime dev-overlay guards (same `withErrorOverlay` pattern as `Image`):

  - `min > max`
  - `value` outside `[min, max]`
  - `isDateDisabled(value)` returns true for the current value
  - Invalid BCP-47 `locale` prop

  Status: `beta`

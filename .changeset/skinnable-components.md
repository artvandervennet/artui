---
'@artui/registry': minor
---

The accordion, datepicker, dialog, dropdown menu, select, slider and toast are easier to restyle, and the datepicker's calendar is no longer squeezed.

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

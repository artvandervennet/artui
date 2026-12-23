---
'@artui/registry': patch
---

Fixes for pages without a CSS reset, for menus on a phone, and for a table and a nav in a frame.

- **Dropdown menu:** an open menu no longer closes when only the height of the window changes, as it does on a phone when the address bar hides or the keyboard opens. It still closes when the width changes.
- **Dialog, datepicker calendar, menu, nav links, skip link:** their sizes now count padding and border (`box-sizing: border-box`). Before, a dialog was 50px wider than its maximum and ran off a 360px screen, and nav links and the skip link were 64px and 68px tall, not 44px.
- **Table:** a sortable table that scrolls inside its box no longer makes the page scroll past its end. Its hidden live region stood after the table, outside the box.
- **Nav:** `spy` measures the reading area in the nav's own document. Inside a frame it used the window of the page around the frame.
- **Tokens:** `artui-tokens.css` now sets `color-scheme` with the dark and light palettes, so the page canvas, scrollbars and native controls such as radios and checkboxes match a page that is dark or light through `.dark`, `.light` or `data-scheme`.

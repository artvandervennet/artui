---
'@artui/registry': patch
---

Fixes for pages without a CSS reset, and for menus on a phone.

- **Dropdown menu:** an open menu no longer closes when only the height of the window changes, as it does on a phone when the address bar hides or the keyboard opens. It still closes when the width changes.
- **Dialog, datepicker calendar, menu, nav links, skip link:** their sizes now count padding and border (`box-sizing: border-box`). Before, a dialog was 50px wider than its maximum and ran off a 360px screen, and nav links and the skip link were 64px and 68px tall, not 44px.
- **Tokens:** `artui-tokens.css` now sets `color-scheme` with the dark and light palettes, so native radios, checkboxes and scrollbars match a page that is dark through `.dark` or `data-scheme`.

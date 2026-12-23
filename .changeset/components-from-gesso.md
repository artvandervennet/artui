---
'@artui/registry': minor
'@artui/docs': minor
---

Five new components, taking over the behaviour that lived in the Gesso design system:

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

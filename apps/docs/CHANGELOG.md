# @artui/docs

## 0.7.2

### Patch Changes

- 6b16eb9: Pagination: each "…" is now a button that opens a field for the page to go to. Enter goes to the page typed, a number past the last page goes to the last page, and Escape or leaving the field cancels. The typed page fires `artui-page-change`; between links, React and Vue go to `getHref(page)`, and hand-written markup needs the new `page-href="?page={page}"` attribute, without which the "…" stays text. The new `jumpLabel` prop (`jump-label` attribute) names the button and the field, "Go to page" by default.

  Docs: "Browse components" on the landing page and `/docs/components` open Button, not Accordion.

- Updated dependencies [6b16eb9]
  - @artui/registry@1.3.0

## 0.7.1

### Patch Changes

- dd18867: Use Gesso 2.1.1. What changed: https://github.com/artvandervennet/gesso/blob/v2.1.1/CHANGELOG.md

## 0.7.0

### Minor Changes

- bc8771d: Add `drawer` to Dialog. On a screen up to `40rem` wide the dialog is then a panel that comes up from the bottom edge; on a wider one it stays centred. A press outside it closes it, as with any dialog.
- 72186a3: Show how long a toast stays. A toast that goes by itself has a bar along its bottom edge that shrinks until the toast leaves, and stands still while the timer is paused. Style it with `artui-toaster::part(timer)`; `display: none` there leaves it out. `--artui-toast-max-inline-size` sets how wide a toast can get.

### Patch Changes

- 9920dfb: Use Gesso 2.1.0. What changed: https://github.com/artvandervennet/gesso/blob/v2.1.0/CHANGELOG.md
- Updated dependencies [bc8771d]
- Updated dependencies [72186a3]
- Updated dependencies [72186a3]
  - @artui/registry@1.2.0

## 0.6.1

### Patch Changes

- dc186c5: Use Gesso 2.0.0. What changed: https://github.com/artvandervennet/gesso/blob/v2.0.0/CHANGELOG.md
- 9f74040: The landing page's header is Artui's own nav now, painted by Gesso 2: Gesso no longer has custom elements of its own, so its header, buttons, strokes, drips and signature became Artui components and Gesso classes.
- 5fa9c59: The year in the landing page's signature follows the calendar. It was written into the page as 26.
- Updated dependencies [9f74040]
  - @artui/registry@1.1.1

## 0.6.0

### Minor Changes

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

- b58b366: RSS feeds for releases. `/feed.xml` has one item per registry release, and its title names the new and the changed components. Every component has its own feed, such as `/feeds/slider.xml`, with the releases that added it or changed its files; its page links to it as "Follow changes (RSS)".

### Patch Changes

- Updated dependencies [b58b366]
- Updated dependencies [b58b366]
- Updated dependencies [b58b366]
- Updated dependencies [b58b366]
- Updated dependencies [b58b366]
- Updated dependencies [b58b366]
- Updated dependencies [b58b366]
- Updated dependencies [b58b366]
- Updated dependencies [b58b366]
- Updated dependencies [b58b366]
- Updated dependencies [b58b366]
- Updated dependencies [b58b366]
- Updated dependencies [b58b366]
- Updated dependencies [b58b366]
  - @artui/registry@1.1.0

## 0.5.0

### Minor Changes

- 065eaad: The docs cover plain HTML, React, Vue, Svelte and Angular. A framework menu in the top bar picks the one you use, and every example and playground shows its code for that framework.

  Component pages are split into three tabs, Usage, API and Accessibility, and every usage example shows the working component above its code. All pages are much shorter. Browser tab titles read "Select - Artui".

### Patch Changes

- Updated dependencies [065eaad]
  - @artui/registry@1.0.0

## 0.4.7

### Patch Changes

- 9654492: Repaint the docs pages. In the light scheme they stand on Gesso's neutral ground and no longer on the cyan and mint paints; in both schemes the sidebar is a step sunk into the page, in the page's own hue. The landing page is unchanged. The GitHub icon in the sidebar is hidden from assistive technology (its link is named), a prop without a default and the WCAG level in a criterion badge are no longer faded below the contrast minimum, and the sidebar no longer repeats each section's name.

## 0.4.6

### Patch Changes

- ab10a46: Use Gesso 1.10.4. What changed: https://github.com/artvandervennet/gesso/blob/v1.10.4/CHANGELOG.md

## 0.4.5

### Patch Changes

- 87a1182: Use Gesso 1.10.2. What changed: https://github.com/artvandervennet/gesso/blob/v1.10.2/CHANGELOG.md
- 05fb029: Use Gesso 1.10.3. What changed: https://github.com/artvandervennet/gesso/blob/v1.10.3/CHANGELOG.md

## 0.4.4

### Patch Changes

- 140febf: Use Gesso 1.10.1. What changed: https://github.com/artvandervennet/gesso/blob/v1.10.1/CHANGELOG.md

## 0.4.3

### Patch Changes

- Updated dependencies [0b1d157]
  - @artui/registry@0.9.1

## 0.4.2

### Patch Changes

- fd39eee: Rebuild the docs' theme with Gesso 1.10.0, which writes the dark scheme with `light-dark()`. Every colour is the same; a browser without `light-dark()` now stays light. The pages also say in a meta tag that they have both colour schemes, so the canvas, the scrollbars and the form controls are in the visitor's scheme before any CSS has arrived.

## 0.4.1

### Patch Changes

- aebb2e9: Say what doesn't work when a browser has JavaScript off. The pages are sent whole and can be read, but search, the light and dark switch and the live demos need JavaScript, and nothing said so. A noscript line, first on the landing page and on every docs page, now does.

## 0.4.0

### Minor Changes

- 5eed616: add principles and how-to sections for artui components

### Patch Changes

- 25780fc: refactor code structure for improved readability and maintainability
- Updated dependencies [e07167c]
- Updated dependencies [25780fc]
  - @artui/registry@0.9.0

## 0.3.1

### Patch Changes

- 6582ae4: fixed mcp

## 0.3.0

### Minor Changes

- bceb557: fixed some bugs

### Patch Changes

- 6cdfec7: fixed mcp
- Updated dependencies [bceb557]
- Updated dependencies [489fbc0]
  - @artui/registry@0.8.0

## 0.2.3

### Patch Changes

- bbfb680: fixed css
- Updated dependencies [bbfb680]
  - @artui/registry@0.7.1

## 0.2.2

### Patch Changes

- Updated dependencies [8061bb6]
- Updated dependencies [8061bb6]
  - @artui/registry@0.7.0

## 0.2.1

### Patch Changes

- Updated dependencies [58924d8]
  - @artui/registry@0.6.0

## 0.2.0

### Minor Changes

- cb4f6e5: improved docs

### Patch Changes

- Updated dependencies [cb4f6e5]
- Updated dependencies [cb4f6e5]
  - @artui/registry@0.5.0

## 0.1.3

### Patch Changes

- Updated dependencies [9cf6063]
  - @artui/registry@0.4.0

## 0.1.2

### Patch Changes

- Updated dependencies [0a13d07]
- Updated dependencies [0a13d07]
  - @artui/registry@0.3.0

## 0.1.1

### Patch Changes

- aba3bfc: Promote Datepicker from beta to stable.
- Updated dependencies [aba3bfc]
  - @artui/registry@0.2.1

## 0.1.0

### Minor Changes

- e38326c: The MCP server now ships as a hosted HTTP endpoint at
  `https://artui.vandervennet.art/api/mcp` (Streamable HTTP transport via
  `mcp-handler`). One-command install: `claude mcp add --transport http artui
https://artui.vandervennet.art/api/mcp`. No local binary, no config file.

  The `@artui/mcp` npm package (which only provided a stdio binary) is removed
  from the monorepo. The previously published `@artui/mcp@0.0.1` should be
  deprecated on npm separately with `npm deprecate @artui/mcp@0.0.1 "Use the
hosted endpoint at https://artui.vandervennet.art/api/mcp instead."`.

## 0.0.2

### Patch Changes

- c380c97: Registry versioning + docs coupling. The registry now stamps its `package.json` version into `registry.json`, and the docs site publishes an immutable snapshot at `/registry/v<version>/registry.json` alongside the existing `/registry.json` "latest". The CLI accepts an optional `version` field in `components.json` to pin installs to a specific registry release, and validates that the fetched registry's version matches the pin. The docs site shows a registry-version badge and an install banner with the matching `components.json` snippet so docs and CLI always agree.
- Updated dependencies [c380c97]
  - @artui/registry@0.2.0

## 0.0.1

### Patch Changes

- Updated dependencies [a8cd519]
  - @artui/registry@0.1.0

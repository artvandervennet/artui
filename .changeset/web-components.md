---
'@artui/registry': major
'@artui/cli': minor
---

Every component is now a custom element (`<artui-image>`, `<artui-accordion>`, `<artui-dialog>`, `<artui-menu>`, `<artui-select>`, `<artui-slider>`, `<artui-datepicker>`, `<artui-toaster>`), so artui works in plain HTML, server templates and any framework. Each element wraps the browser's own markup where there is one, which keeps the page usable before the script loads.

React projects keep the same component names and props: each component ships a thin React layer on top of its element, and misuse is still a compile error. Vue projects get a typed Vue layer: one `.vue` file per component part in `components/ui/vue/`, which writes the element markup and turns misuse into `vue-tsc` errors, such as a missing heading level or alt text. It needs Vue 3.5.41 or newer and no `isCustomElement` setting; `vue-tsc` has to run in the build for the errors to stop it. In development every element also checks itself and marks misuse with a red overlay and a console error. Turn that on outside a bundler with `globalThis.ARTUI_DEV = true` or `<meta name="artui-dev">`.

`<artui-datepicker>` takes a `week-start` attribute (`weekStart` in React, `week-start` in Vue) with a lowercase English day name such as `sunday`, so the calendar week can start on any day; without it the week starts on the locale's first day, which can now also be Saturday.

Breaking: re-running `artui add` installs the element and its React layer, which now lands in a `react/` folder (`components/ui/react/accordion.tsx`). The old `accordion.tsx` stays where it was, so point your imports at the new file and delete the old one. The rendered DOM changes. The accordion no longer renders `<details>`: each item is a heading with a `<button>` inside, followed by its panel, because screen readers drop a heading inside `<summary>`. Its `--artui-accordion-summary-padding` token is now `--artui-accordion-trigger-padding`. `lib/dev-overlay.tsx` is gone. The elements need Safari 26.2, Chrome or Edge 135, Firefox 144, or newer (the versions that support invoker commands).

The CLI records a `framework` in `components.json` (detected from `package.json` by `artui init`) and copies only the files for that framework. A config without the field is treated as React.

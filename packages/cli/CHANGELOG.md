# @artui/cli

## 0.6.0

### Minor Changes

- b58b366: Fixes three problems found when installing a component into a Nuxt 4 project.

  - The accordion, dialog, dropdown menu and select files now type-check on TypeScript 5.9. The types for `CommandEvent` and the `source` option of `showPopover()` arrived in TypeScript's DOM types only after 5.9, so the new `lib/dom-types.ts` declares them. Nothing changes at runtime.
  - `add` now installs the design tokens, `artui-tokens.css`, with the first component. Without them the components had no background or colours. The file goes to the new `paths.styles` in `components.json`, or next to the shared helpers when that is not set, and `add` says to import it once from your global stylesheet. A tokens file you edited is never replaced without asking.
  - `init` now proposes `app/components/ui` and `app/lib/artui` in a Nuxt 4 project, and `src/components/ui` and `src/lib/artui` in a project with a `src/` folder.
  - The tokens file is shared by every component, so `info` and `diff` report it once, on its own line: up to date, changed locally, or newer in the registry. `components.json` now records a hash of the tokens the CLI last wrote, so `update --yes` and `update --overwrite` still take newer tokens but keep a file you changed, and say so. Asked interactively, `update` treats it like any other file.
  - A project that lists `nuxt` but not `vue` is now detected as a Vue project.
  - New `components.json` files no longer contain `style`, which nothing read. Existing files with it keep working.
  - The `$schema` URL in `components.json` now points at a real JSON Schema, so editors can check and complete the file.

## 0.5.0

### Minor Changes

- 065eaad: `artui init` is a short wizard: it asks your framework (detected from `package.json`), where files go and which components to add, then adds them. `artui` without a command starts it, or shows a menu once the project is set up.

  New commands: `artui update` brings installed components up to date, `artui diff` shows the changes line by line, `artui info` shows what is installed and what differs, and `artui list` shows every component.

  `artui add` takes several components at once, `--all`, `--dry-run`, `--diff` and `--cwd`, and shows a list to pick from when you name none. It no longer replaces a file you changed: it asks first, and `--yes` keeps your version unless you pass `--overwrite`. A mistyped component or command gets a suggestion. `--version` prints the real version.

  Breaking: `artui lint` is removed. It passed arguments that ESLint 8 and 9 both reject, so it could not pass on any project.

  The docs now use `npx @artui/cli@latest`. `npx artui@latest` runs an unrelated package.

- 065eaad: Every component is now a custom element (`<artui-image>`, `<artui-accordion>`, `<artui-dialog>`, `<artui-menu>`, `<artui-select>`, `<artui-slider>`, `<artui-datepicker>`, `<artui-toaster>`), so artui works in plain HTML, server templates and any framework. Each element wraps the browser's own markup where there is one, which keeps the page usable before the script loads.

  React projects keep the same component names and props: each component ships a thin React layer on top of its element, and misuse is still a compile error. Vue projects get a typed Vue layer: one `.vue` file per component part in `components/ui/vue/`, which writes the element markup and turns misuse into `vue-tsc` errors, such as a missing heading level or alt text. It needs Vue 3.5.41 or newer and no `isCustomElement` setting; `vue-tsc` has to run in the build for the errors to stop it. In development every element also checks itself and marks misuse with a red overlay and a console error. Turn that on outside a bundler with `globalThis.ARTUI_DEV = true` or `<meta name="artui-dev">`.

  `<artui-datepicker>` takes a `week-start` attribute (`weekStart` in React, `week-start` in Vue) with a lowercase English day name such as `sunday`, so the calendar week can start on any day; without it the week starts on the locale's first day, which can now also be Saturday.

  Breaking: re-running `artui add` installs the element and its React layer, which now lands in a `react/` folder (`components/ui/react/accordion.tsx`). The old `accordion.tsx` stays where it was, so point your imports at the new file and delete the old one. The rendered DOM changes. The accordion no longer renders `<details>`: each item is a heading with a `<button>` inside, followed by its panel, because screen readers drop a heading inside `<summary>`. Its `--artui-accordion-summary-padding` token is now `--artui-accordion-trigger-padding`. `lib/dev-overlay.tsx` is gone. The elements need Safari 26.2, Chrome or Edge 135, Firefox 144, or newer (the versions that support invoker commands).

  The CLI records a `framework` in `components.json` (detected from `package.json` by `artui init`) and copies only the files for that framework. A config without the field is treated as React.

## 0.4.0

### Minor Changes

- cb4f6e5: Add Accordion component — accessible disclosure pattern built on native `<details>` / `<summary>` and improved to close the gaps native leaves open. Foundation gives 1.3.1 trigger↔panel association, 1.3.1 closed-panel-hidden, 2.1.1 Enter/Space toggling, and 4.1.2 state for free. Layered on top: single-expand coordination across siblings (via the native `name=""` attribute plus a `toggle`-event JS fallback for non-supporting webviews), full APG keyboard contract across summaries (Up/Down/Home/End with wrap, skip disabled), and — most importantly — focus moves into `Accordion.Panel` on user-initiated expand so the screen reader actually announces the disclosed content, fixing the "panel text not announced" gap found across every major library (Chakra, PrimeReact, shadcn, MUI). Compile-time accessible-name enforcement on `Accordion.Trigger` via `AccessibleNameProps`; required `headingLevel` prop (no default) forces the consumer to align the accordion with their page outline. Four dev-overlay runtime guards: item-without-trigger, item-without-panel, duplicate-values, empty.

  Improved docs

## 0.3.0

### Minor Changes

- 9cf6063: Add DropdownMenu component — accessible dropdown following the WAI-ARIA APG Menu Button pattern with single-level submenus, full keyboard contract (arrows, Home/End, typeahead, Escape, ArrowRight/Left for sub-menus), compile-time accessible name enforcement via AccessibleNameProps, and five dev-overlay runtime guards.

  Fix Dialog NVDA blank-read bug — the Dialog component previously unmounted its native `<dialog>` element while it was still in `showModal()` modal state, causing NVDA's virtual buffer to get stranded with no content to read. The `<dialog>` is now always kept in the DOM; `.close()` is called via a dedicated close-transition effect before any unmount can occur.

## 0.2.0

### Minor Changes

- 0a13d07: feat(dialog): add accessible Dialog component

  Native `<dialog>` with `showModal()` providing browser-managed focus trap, top-layer rendering, and Escape handling. Discriminated-union props enforce exactly one label source (`title` or `aria-labelledby`) at compile time. Three runtime dev overlays cover empty children (WCAG 1.3.1), unfocusable body content (WCAG 2.1.1), and unresolvable aria-labelledby (WCAG 4.1.2). A hidden sentinel close button guarantees at least one focus stop. Focus is captured on open and restored on close.

## 0.1.0

### Minor Changes

- c380c97: Registry versioning + docs coupling. The registry now stamps its `package.json` version into `registry.json`, and the docs site publishes an immutable snapshot at `/registry/v<version>/registry.json` alongside the existing `/registry.json` "latest". The CLI accepts an optional `version` field in `components.json` to pin installs to a specific registry release, and validates that the fetched registry's version matches the pin. The docs site shows a registry-version badge and an install banner with the matching `components.json` snippet so docs and CLI always agree.

## 0.0.2

### Patch Changes

- ba7c1fb: Point default registry URL at `artui.vandervennet.art` (was the unowned `artui.dev` placeholder). Fresh `artui init` now writes a `components.json` whose `registry` resolves.

## 0.0.1

### Patch Changes

- 28b6cda: fix the init command

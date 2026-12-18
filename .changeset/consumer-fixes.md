---
'@artui/registry': patch
'@artui/cli': minor
---

Fixes three problems found when installing a component into a Nuxt 4 project.

- The accordion, dialog, dropdown menu and select files now type-check on TypeScript 5.9. The types for `CommandEvent` and the `source` option of `showPopover()` arrived in TypeScript's DOM types only after 5.9, so the new `lib/dom-types.ts` declares them. Nothing changes at runtime.
- `add` now installs the design tokens, `artui-tokens.css`, with the first component. Without them the components had no background or colours. The file goes to the new `paths.styles` in `components.json`, or next to the shared helpers when that is not set, and `add` says to import it once from your global stylesheet. A tokens file you edited is never replaced without asking.
- `init` now proposes `app/components/ui` and `app/lib/artui` in a Nuxt 4 project, and `src/components/ui` and `src/lib/artui` in a project with a `src/` folder.
- The tokens file is shared by every component, so `info` and `diff` report it once, on its own line: up to date, changed locally, or newer in the registry. `components.json` now records a hash of the tokens the CLI last wrote, so `update --yes` and `update --overwrite` still take newer tokens but keep a file you changed, and say so. Asked interactively, `update` treats it like any other file.
- A project that lists `nuxt` but not `vue` is now detected as a Vue project.
- New `components.json` files no longer contain `style`, which nothing read. Existing files with it keep working.
- The `$schema` URL in `components.json` now points at a real JSON Schema, so editors can check and complete the file.

# Artui

[![CI](https://github.com/artvandervennet/artui/actions/workflows/ci.yml/badge.svg)](https://github.com/artvandervennet/artui/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)

Accessibility-first UI components, built as custom elements that work in plain
HTML, server templates and any framework. React and Vue projects also get a
typed layer, where missing alt text or a missing heading level is a TypeScript
error and the build won't pass.

## Why

The [WebAIM Million 2026](https://webaim.org/projects/million/) report found
WCAG violations on 95.9% of the top one million homepages. Same six categories
every year: contrast, alt text, form labels, empty links, empty buttons, missing
language. The tooling keeps missing them.

Artui moves that catch to earlier in the pipeline:

- **Compile time, in React and Vue:** missing alt text, placeholder alt values
  and a missing heading level are TypeScript errors. In React an unlabelled
  button is one too. The code doesn't build.
- **Development, everywhere:** each element checks its own markup. Misuse
  turns the element red and logs the WCAG criterion to the console.
- **AI assistants:** an MCP server gives Claude Code, Cursor, and Copilot
  the component docs, so generated code starts from the right API.

Each element wraps the browser's own markup where there is one (`<img>`,
`<dialog>`, popover, `<select>`, `<input type="range">`, `<input type="date">`),
so the page works before the script loads. The accordion is built from headings
with a `<button>` inside; before the script loads, its panels stay readable.

## Install

In your existing project:

```bash
npx @artui/cli@latest init
npx @artui/cli@latest add accordion
```

Or install the CLI globally if you plan to use it across multiple projects:

```bash
npm install -g @artui/cli
artui init
artui add accordion
```

The CLI copies component source into your project. You own the files and can
edit them freely. `init` detects your framework from `package.json` and
records it in `components.json`. Every project gets the element files;
React projects also get the React layer, and Vue projects the Vue layer (Vue
3.5.41 or newer). In Vue the checks come from `vue-tsc`, so run it in your
build.

The element files are TypeScript and import their CSS, so your project needs
a build step that handles both, such as Vite. The elements need Safari 26.2,
Chrome or Edge 135, Firefox 144, or newer.

### Development checks

The checks report in a bundler's development build (`process.env.NODE_ENV`
is not `"production"`). Turn them on anywhere else with
`globalThis.ARTUI_DEV = true` or `<meta name="artui-dev">`. In production
builds they mark and log nothing.

## MCP server

```bash
claude mcp add --transport http artui https://artui.vandervennet.art/api/mcp
```

Then ask your assistant: _"how do I add an accessible image with Artui?"_

## Packages

| Package                      | What it is                              |
| ---------------------------- | --------------------------------------- |
| [`@artui/cli`](packages/cli) | `artui init`, `add`, `update`, `diff`, `list`, `info` |

## Developing

```bash
git clone https://github.com/artvandervennet/artui && cd artui
pnpm install
pnpm --filter @artui/registry build   # generates registry.json from meta.ts files
pnpm dev                               # docs site at http://localhost:3000
```

```bash
pnpm test       # vitest
pnpm typecheck  # tsc --noEmit across the workspace, vue-tsc for the Vue layer
pnpm lint       # biome check
```

To add a component or report an accessibility bug, see [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE) © Art Van der Vennet

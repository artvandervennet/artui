---
'@artui/registry': minor
---

`registry.json` describes each component's API in more detail, and the docs' API tab is built from it. A prop can now say which group of props it belongs to when exactly one of them is required (`oneOf`), when it applies (`when`), its name and type in Vue (`vue`, `vueType`) and whether only one layer has it (`only`). A component lists its `parts` (which sub-component goes in which) and its `element`: the tag, its attributes and the markup it looks for.

Prop descriptions are shorter, and some rows were wrong or missing: the card link's `children` is typed `CardLinkText`, the image's `alt` is `SafeAlt` with `loading` defaulting to `"lazy"`, and `children` is listed for Select and the dropdown-menu items.

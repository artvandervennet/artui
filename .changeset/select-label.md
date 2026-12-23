---
'@artui/registry': minor
---

A single `Select` can now be named with `label`, which renders a visible `<label>` inside `<artui-select>`, and it still needs exactly one of `label`, `aria-label` or `aria-labelledby`. A `<label for>` inside `<artui-select>`, hand-written or rendered from the multi-mode `Control` text, now shows above the select or field, and a click on it focuses the control.

---
"@artui/docs": patch
---

Rebuild the docs' theme with Gesso 1.10.0, which writes the dark scheme with `light-dark()`. Every colour is the same; a browser without `light-dark()` now stays light. The pages also say in a meta tag that they have both colour schemes, so the canvas, the scrollbars and the form controls are in the visitor's scheme before any CSS has arrived.

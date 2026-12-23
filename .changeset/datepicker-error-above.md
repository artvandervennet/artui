---
'@artui/registry': minor
---

Datepicker: the error message sits above the input, between the label and the field, with the "!" mark the field's errors have (`--artui-dp-error-label` sets what a screen reader says for it). The React and Vue layers render it there; in hand-written markup, move the `[data-artui-error-message]` element before the input. One written after the input is reported in development (WCAG 1.3.2). No space is kept for an empty message any more.

The invalid edge is a real 2px border. In Firefox the browser's own picker button was painted over part of the inset shadow that drew it.

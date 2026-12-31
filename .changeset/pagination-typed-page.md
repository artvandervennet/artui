---
"@artui/registry": minor
"@artui/docs": patch
---

Pagination: each "…" is now a button that opens a field for the page to go to. Enter goes to the page typed, a number past the last page goes to the last page, and Escape or leaving the field cancels. The typed page fires `artui-page-change`; between links, React and Vue go to `getHref(page)`, and hand-written markup needs the new `page-href="?page={page}"` attribute, without which the "…" stays text. The new `jumpLabel` prop (`jump-label` attribute) names the button and the field, "Go to page" by default.

Docs: "Browse components" on the landing page and `/docs/components` open Button, not Accordion.

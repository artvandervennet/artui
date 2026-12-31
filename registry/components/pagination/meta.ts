import type { ComponentMeta } from "../../lib/meta-types";

export const meta: ComponentMeta = {
  name: "Pagination",
  description:
    "The <artui-pagination> custom element enhances a named <nav> holding Previous, a <ul> of the page numbers with gaps, and Next. With links (the default) every page is a URL that works without script; with <button type=\"button\">s the list updates in place, the element fires artui-page-change with the page, and with results=\"<id>\" it moves focus to that element once the app has changed it. The current page has aria-current=\"page\". Previous and Next are chevron icons drawn in CSS and named by aria-label (\"Previous page\", \"Next page\"). They sit outside the list, at the two ends, and never move: at an end a link gives way to an empty span that keeps its place, every page shows as many items, and every slot is as wide (data-digits). The row never wraps: when it does not fit, the element sets data-fit=\"compact\" (the pages around the current one give way to \"…\") or data-fit=\"minimal\" (the current page alone). The element names each number \"Page 4\" (page-label). Each \"…\" is a button named \"Go to page\" (jump-label): a press puts a digits-only field in its slot, Enter goes to the page typed, a number past the last page goes to the last page, and Escape or leaving the field cancels. A typed page fires artui-page-change like a pressed button; between links React and Vue go to getHref(page), and hand-written markup needs page-href=\"?page={page}\" on the element, without which the \"…\" stays text. React and Vue work out the pages from page, pageCount, siblingCount and boundaryCount; a missing or role-named name, both or neither of getHref and onPageChange, and a label pattern without {page} are compile errors. In development the element reports a missing current page, mixed links and buttons, a link without href or marked disabled, a page outside 1..page-count and other broken markup in every framework.",
  status: "beta",
  files: ["pagination-element.ts", "pagination-pages.ts", "pagination.css"],
  frameworks: {
    react: { files: ["react/pagination.tsx"], registryDependencies: ["lib/use-element-event.ts"] },
    vue: { files: ["vue/pagination.vue"] },
  },
  registryDependencies: [
    "lib/a11y-types.ts",
    "lib/accessible-name.ts",
    "lib/artui-element.ts",
    "lib/dev-report.css",
    "lib/dev-report.ts",
    "lib/dom.ts",
    "lib/wcag.ts",
  ],
  props: [
    {
      name: "aria-label",
      type: "AccessibleText",
      required: false,
      oneOf: "name",
      description: "Name of the navigation landmark; not \"Navigation\".",
    },
    {
      name: "aria-labelledby",
      type: "string",
      required: false,
      oneOf: "name",
      description: "Id of the element that names the landmark.",
    },
    {
      name: "page",
      type: "number",
      required: true,
      description: "The page shown, from 1.",
    },
    {
      name: "pageCount",
      type: "number",
      required: true,
      description: "How many pages there are.",
    },
    {
      name: "getHref",
      type: "(page: number) => string",
      required: false,
      oneOf: "mode",
      description: "The URL of a page. Renders links. A page typed after pressing \"…\" goes to its URL.",
    },
    {
      name: "onPageChange",
      type: "(page: number) => void",
      required: false,
      oneOf: "mode",
      vue: "@page-change",
      description: "Runs with the page pressed, or typed after pressing \"…\". Renders buttons.",
    },
    {
      name: "results",
      type: "string",
      required: false,
      when: "buttons only",
      description: "Id of the element focused once the results change.",
    },
    {
      name: "siblingCount",
      type: "number",
      required: false,
      defaultValue: "1",
      description: "Pages shown on each side of the current one.",
    },
    {
      name: "boundaryCount",
      type: "number",
      required: false,
      defaultValue: "1",
      description: "Pages shown at the start and at the end.",
    },
    {
      name: "previousLabel",
      type: "AccessibleText",
      required: false,
      defaultValue: "\"Previous page\"",
      description: "Name of the Previous icon, as its aria-label.",
    },
    {
      name: "nextLabel",
      type: "AccessibleText",
      required: false,
      defaultValue: "\"Next page\"",
      description: "Name of the Next icon, as its aria-label.",
    },
    {
      name: "pageLabel",
      type: "string",
      required: false,
      defaultValue: "\"Page {page}\"",
      description: "Name of each page; must hold {page}.",
    },
    {
      name: "jumpLabel",
      type: "AccessibleText",
      required: false,
      defaultValue: "\"Go to page\"",
      description: "Name of each \"…\" button and of the field it opens.",
    },
    {
      name: "className",
      type: "string",
      required: false,
      vue: "class",
      description: "Class on <artui-pagination>.",
    },
  ],
  element: {
    tag: "artui-pagination",
    attributes: [
      {
        name: "page-label",
        type: "string",
        required: false,
        defaultValue: "\"Page {page}\"",
        description: "Name the element gives each page that has none; must hold {page}.",
      },
      {
        name: "jump-label",
        type: "string",
        required: false,
        defaultValue: "\"Go to page\"",
        description: "Name the element gives each \"…\" button that has none, and the field it opens.",
      },
      {
        name: "page-href",
        type: "string",
        required: false,
        when: "links only",
        description: "The URL of any page, with {page} for its number, such as \"?page={page}\". With it, each \"…\" between links becomes a button, and a typed page goes to that URL.",
      },
      {
        name: "page-count",
        type: "number",
        required: false,
        description: "How many pages there are. Without it, the highest page in the list.",
      },
      {
        name: "results",
        type: "string",
        required: false,
        when: "buttons only",
        description: "Id of the element focused once the results change.",
      },
    ],
    markup: [
      {
        element: "<nav>",
        placement: "direct child",
        required: true,
        needsOneOf: ["aria-label", "aria-labelledby"],
        description: "The landmark; its name is not \"Navigation\".",
      },
      {
        element: "<a href> or <button type=\"button\">",
        placement: "in the <nav>, before and after the <ul>",
        required: true,
        needs: ["aria-label"],
        description: "Previous and Next, with no text: the CSS draws a chevron. Links carry rel=\"prev\" or rel=\"next\"; at the ends a button gets aria-disabled=\"true\", and a link gives way to <span aria-hidden=\"true\"></span>.",
      },
      {
        element: "<ul>",
        placement: "direct child of the <nav>",
        required: true,
        description: "The page numbers and gaps; each in an <li>.",
      },
      {
        element: "<a href>",
        placement: "in an <li>",
        required: true,
        when: "links",
        needs: ["href", "text"],
        description: "A page; its text is the number.",
      },
      {
        element: "<button type=\"button\">",
        placement: "in an <li>",
        required: true,
        when: "buttons",
        needs: ["type=\"button\"", "text"],
        description: "A page; its text is the number.",
      },
      {
        element: "aria-current=\"page\"",
        placement: "on one page number",
        required: true,
        description: "The page shown.",
      },
      {
        element: "<li>…</li>",
        placement: "in the <ul>",
        required: false,
        description: "A gap for pages left out. The element moves the \"…\" into a <button type=\"button\" data-jump> that opens a field for the page to go to: always between buttons, between links only with page-href. React and Vue render that button.",
      },
    ],
  },
  accessibility: [
    {
      wcag: "1.3.1",
      description:
        "A named <nav> landmark around a <ul>, so screen readers say how many items there are. The current page has aria-current=\"page\", which screen readers say as \"current page\". The element reports a list that is not a <ul>, no current page or several.",
    },
    {
      wcag: "1.4.1",
      description: "The current page has a border and bold text, not only a colour.",
    },
    {
      wcag: "2.1.1",
      description:
        "Plain links or buttons in the Tab order; Enter follows a link, Enter and Space press a button. Each \"…\" is a button too: in its field Enter goes to the page typed and Escape closes it. The element reports a link without href.",
    },
    {
      wcag: "2.4.3",
      description:
        "With buttons, Previous and Next stay at the ends, marked aria-disabled, so pressing Next onto the last page leaves focus where it was; with results, focus moves to the new results once they are in, as a new page would start at the top. After a typed page, focus moves to that page once the list shows it as current; Escape returns focus to the \"…\".",
    },
    {
      wcag: "2.4.7",
      description: "Every link, button and the field for a typed page shows the focus ring on keyboard focus.",
    },
    {
      wcag: "2.5.3",
      description: "Each page is named \"Page 4\", which holds the 4 shown. The element reports a name without the number.",
    },
    {
      wcag: "2.5.8",
      description: "Links, buttons and the field for a typed page are at least 44px wide and tall.",
    },
    {
      wcag: "3.3.2",
      description:
        "The field for a typed page is named like its button, \"Go to page\", and its placeholder shows the range, such as 1–12. It takes digits only, and a number past the last page goes to the last page, so there is no error to explain.",
    },
    {
      wcag: "4.1.2",
      description:
        "The landmark needs a name: React and Vue require aria-label or aria-labelledby and reject an empty name and \"Navigation\". Previous and Next are icons named by aria-label; the element reports one without a name. Each \"…\" button is named \"Go to page\"; the element reports one with an empty aria-label. A link is never marked disabled: at the ends an empty span takes its place, which screen readers skip. The element warns about two navs with the same name.",
    },
  ],
  examples: [
    {
      name: "Links",
      description:
        "Each page is a URL: it works without script, can be bookmarked and shared. On the first page an empty span holds Previous's place, and on the last Next's, so the arrows never move.",
      code: `<Pagination aria-label="Pagination" page={4} pageCount={12} getHref={(page) => \`?page=\${page}\`} />`,
    },
    {
      name: "Buttons",
      description:
        "The list updates in place. onPageChange runs with the page pressed; results is the id of the element focused once the new results are in.",
      code: `<h2 id="results">Results, page {page}</h2>
…
<Pagination aria-label="Pagination" page={page} pageCount={12} onPageChange={setPage} results="results" />`,
    },
    {
      name: "Vue",
      description:
        "Import Pagination from pagination.vue. vue-tsc rejects a Pagination without aria-label or aria-labelledby, and one with neither get-href nor @page-change.",
      code: `<script setup lang="ts">
import Pagination from '@/components/ui/vue/pagination.vue';
</script>

<template>
  <Pagination aria-label="Pagination" :page="4" :page-count="12" :get-href="(page) => \`?page=\${page}\`" />
</template>`,
    },
    {
      name: "Plain HTML",
      description:
        "Write the <nav> yourself and import pagination-element.ts once. page-href makes each \"…\" a button that goes to a typed page. The same markup works in Svelte and Angular templates.",
      code: `<artui-pagination page-count="12" page-href="?page={page}">
  <nav aria-label="Pagination">
    <a href="?page=3" rel="prev" aria-label="Previous page"></a>
    <ul>
      <li><a href="?page=1" aria-label="Page 1">1</a></li>
      <li>…</li>
      <li><a href="?page=3" aria-label="Page 3">3</a></li>
      <li><a href="?page=4" aria-label="Page 4" aria-current="page">4</a></li>
      <li><a href="?page=5" aria-label="Page 5">5</a></li>
      <li>…</li>
      <li><a href="?page=12" aria-label="Page 12">12</a></li>
    </ul>
    <a href="?page=5" rel="next" aria-label="Next page"></a>
  </nav>
</artui-pagination>`,
    },
  ],
  related: ["Nav"],
  donts: [
    {
      code: `<a aria-disabled="true" aria-label="Previous page"></a>`,
      reason:
        "A link cannot be disabled: it still takes focus and leads nowhere. Put an empty <span aria-hidden=\"true\"> in Previous's place on the first page, and in Next's on the last; the element reports it.",
    },
    {
      code: `<a href="?page=5" rel="next"></a>`,
      reason:
        "The chevron says nothing to a screen reader: the link is announced as \"link\" alone. Write aria-label=\"Next page\"; the element reports it.",
    },
    {
      code: `<li><a href="?page=4">4</a></li>`,
      reason:
        "Without script, a bare \"4\" is the whole name. Write aria-label=\"Page 4\" in the server HTML; the element adds it when missing.",
    },
  ],
};

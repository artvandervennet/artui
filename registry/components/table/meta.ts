import type { ComponentMeta } from "../../lib/meta-types";

export const meta: ComponentMeta = {
  name: "Table",
  description:
    "The <artui-table> custom element wraps one native <table>, which stays readable without script. It adds a missing scope where the header cell's place settles it, and while the table is wider than its container it makes the host a focusable role=\"region\" named after the caption, so keyboard users can scroll it. A header cell holding a <button> is sortable: a press asks for ascending, or descending when the column is sorted ascending, fires artui-sort-change from the <th>, and the new order is announced once through a polite live region. With sort-rows the element sets aria-sort and moves the body rows itself; otherwise the app does. In React and Vue a table without a name, a caption next to aria-labelledby, an empty header, sortDirection without sortable and a sortable column without onSortChange are compile errors; in development the element reports missing headers, layout tables and other broken markup in every framework.",
  status: "beta",
  files: ["table-element.ts", "table.css"],
  frameworks: {
    react: { files: ["react/table.tsx"], registryDependencies: ["lib/use-element-event.ts", "lib/use-required-context.ts"] },
    vue: {
      files: [
        "vue/table.vue",
        "vue/table-head.vue",
        "vue/table-body.vue",
        "vue/table-row.vue",
        "vue/table-column-header.vue",
        "vue/table-row-header.vue",
        "vue/table-cell.vue",
      ],
      registryDependencies: ["lib/vue/use-required-inject.ts"],
    },
  },
  registryDependencies: [
    "lib/a11y-types.ts",
    "lib/accessible-name.ts",
    "lib/artui-element.ts",
    "lib/dev-report.css",
    "lib/dev-report.ts",
    "lib/dom.ts",
    "lib/live-region.ts",
    "lib/shadow.ts",
    "lib/visually-hidden.ts",
    "lib/wcag.ts",
  ],
  props: [
    {
      name: "children",
      type: "ReactNode",
      required: true,
      description: "One Head, then one or more Body.",
      vue: "default slot",
    },
    {
      name: "caption",
      type: "AccessibleText | ReactElement",
      required: false,
      oneOf: "name",
      description: "The table's name, rendered as its <caption>.",
      vueType: "AccessibleText",
    },
    {
      name: "aria-labelledby",
      type: "string",
      required: false,
      oneOf: "name",
      description: "Id of the visible heading that names the table.",
    },
    {
      name: "hideCaption",
      type: "boolean",
      required: false,
      defaultValue: "false",
      when: "with caption",
      description: "Hides the caption from sight; screen readers still read it.",
    },
    {
      name: "stickyHeader",
      type: "boolean",
      required: false,
      defaultValue: "false",
      description: "Keeps the header row in view; the table scrolls within --artui-table-max-block-size.",
    },
    {
      name: "ascendingMessage",
      type: "SortPattern",
      required: false,
      defaultValue: '"Sorted by {column}, ascending"',
      description: "Announced after a sort, with {column} for the column's name.",
    },
    {
      name: "descendingMessage",
      type: "SortPattern",
      required: false,
      defaultValue: '"Sorted by {column}, descending"',
      description: "Announced after a sort, with {column} for the column's name.",
    },
    {
      name: "sortableDescription",
      type: "AccessibleText",
      required: false,
      defaultValue: '"Sortable"',
      description: "What screen readers add to each sort button, as aria-description.",
    },
    {
      name: "className",
      type: "string",
      required: false,
      description: "Class on the <table>; other props go there too.",
      vue: "class",
    },
    {
      name: "Head.children",
      type: "ReactNode",
      required: true,
      description: "The header row.",
      vue: "default slot",
    },
    {
      name: "Body.children",
      type: "ReactNode",
      required: true,
      description: "The rows.",
      vue: "default slot",
    },
    {
      name: "Row.children",
      type: "ReactNode",
      required: true,
      description: "The cells: a RowHeader first, then Cells.",
      vue: "default slot",
    },
    {
      name: "ColumnHeader.children",
      type: "ReactNode",
      required: true,
      description: "The column's name; never empty, wrap it in <span data-visually-hidden> to hide it.",
      vue: "default slot",
    },
    {
      name: "ColumnHeader.numeric",
      type: "boolean",
      required: false,
      defaultValue: "false",
      description: "Aligns the header to the end, over the column's numbers.",
    },
    {
      name: "ColumnHeader.sortable",
      type: "boolean",
      required: false,
      defaultValue: "false",
      description: "Renders the name as a sort button.",
    },
    {
      name: "ColumnHeader.sortDirection",
      type: '"ascending" | "descending"',
      required: false,
      when: "sortable only",
      description: "The order the rows are in by this column; leave it out on the others.",
    },
    {
      name: "ColumnHeader.onSortChange",
      type: '(direction: "ascending" | "descending") => void',
      required: true,
      when: "sortable only",
      description: "Called with the order the user asks for; sort the rows and pass sortDirection.",
      vue: "@sort-change",
    },
    {
      name: "RowHeader.children",
      type: "ReactNode",
      required: true,
      description: "The row's name.",
      vue: "default slot",
    },
    {
      name: "RowHeader.numeric",
      type: "boolean",
      required: false,
      defaultValue: "false",
      description: "Aligns a number on its last digit.",
    },
    {
      name: "Cell.children",
      type: "ReactNode",
      required: false,
      description: "The value.",
      vue: "default slot",
    },
    {
      name: "Cell.numeric",
      type: "boolean",
      required: false,
      defaultValue: "false",
      description: "Aligns a number on its last digit.",
    },
  ],
  parts: [
    { key: "Table", react: "Table", vue: "Table" },
    { key: "Head", react: "Table.Head", vue: "TableHead", in: ["Table"], description: "The <thead>." },
    { key: "Body", react: "Table.Body", vue: "TableBody", in: ["Table"], description: "A <tbody>." },
    { key: "Row", react: "Table.Row", vue: "TableRow", in: ["Head", "Body"], description: "A <tr>." },
    {
      key: "ColumnHeader",
      react: "Table.ColumnHeader",
      vue: "TableColumnHeader",
      in: ["Row"],
      description: "A <th scope=\"col\">, with a sort button when sortable.",
    },
    { key: "RowHeader", react: "Table.RowHeader", vue: "TableRowHeader", in: ["Row"], description: "A <th scope=\"row\">." },
    { key: "Cell", react: "Table.Cell", vue: "TableCell", in: ["Row"], description: "A <td>." },
  ],
  element: {
    tag: "artui-table",
    attributes: [
      {
        name: "sort-rows",
        type: "boolean",
        required: false,
        defaultValue: "false",
        description: "The element sets aria-sort and moves the body rows itself; without it the app does.",
      },
      {
        name: "sticky-header",
        type: "boolean",
        required: false,
        defaultValue: "false",
        description: "Keeps the header row in view; the table scrolls within --artui-table-max-block-size.",
      },
      {
        name: "ascending-message",
        type: "string",
        required: false,
        defaultValue: '"Sorted by {column}, ascending"',
        description: "Announced after a sort, with {column} for the column's name.",
      },
      {
        name: "descending-message",
        type: "string",
        required: false,
        defaultValue: '"Sorted by {column}, descending"',
        description: "Announced after a sort, with {column} for the column's name.",
      },
      {
        name: "sortable-description",
        type: "string",
        required: false,
        defaultValue: '"Sortable"',
        description: "The aria-description the element gives each sort button that has none.",
      },
    ],
    markup: [
      {
        element: "<table>",
        placement: "direct child",
        required: true,
        description: "The one table it wraps.",
      },
      {
        element: "<caption>",
        placement: "first in <table>",
        required: false,
        needsOneOf: ["text"],
        description: "The table's name; or aria-labelledby on the <table>, never both.",
      },
      {
        element: "<th scope=\"col\">",
        placement: "in <thead>",
        required: true,
        needs: ["text"],
        description: "One per column. The element adds scope when it is missing.",
      },
      {
        element: "<th scope=\"row\">",
        placement: "first in a body row",
        required: false,
        needs: ["text"],
        description: "Names its row. The element adds scope when it is missing.",
      },
      {
        element: "<button type=\"button\">",
        placement: "only child of a <th> in <thead>",
        required: false,
        needs: ["text"],
        description: "Makes the column sortable.",
      },
      {
        element: 'aria-sort="ascending" | "descending"',
        placement: "on the sorted <th>",
        required: false,
        description: "On the one column the rows are sorted by.",
      },
      {
        element: "data-column",
        placement: "on a sortable <th>",
        required: false,
        description: "The column's key in artui-sort-change; its text by default.",
      },
      {
        element: "data-sort-value",
        placement: "on a <td> or <th>",
        required: false,
        when: "sort-rows",
        description: "The value to sort by when the text is formatted, such as 12104 for \"12,104\".",
      },
      {
        element: "data-numeric",
        placement: "on a <th> or <td>",
        required: false,
        description: "Aligns a number on its last digit.",
      },
      {
        element: "data-visually-hidden",
        placement: "on the <caption> or a <span> in a <th>",
        required: false,
        description: "Hides it from sight; screen readers still read it.",
      },
    ],
  },
  accessibility: [
    {
      wcag: "1.3.1",
      description:
        "A native <table>, <caption>, <thead> and <th scope>. The element adds scope where the cell's place settles it, and reports a table without a name, without headers, with an empty header, a <td> in <thead>, a layout role, a nested table or a single column.",
    },
    {
      wcag: "1.4.1",
      description:
        "The sort order is a shape, a triangle up or down, next to the name; unsorted sortable columns show a hollow diamond. Characters, so forced colours keep them.",
    },
    {
      wcag: "2.1.1",
      description:
        "A table wider than its container makes the host a Tab stop, so the arrow keys scroll it. Sort buttons are real buttons: Enter and Space press them.",
    },
    {
      wcag: "2.4.7",
      description: "The scroll region and the sort buttons show var(--artui-focus-ring) on keyboard focus.",
    },
    {
      wcag: "2.5.8",
      description: "Sort buttons fill their header cell and are at least 44px high.",
    },
    {
      wcag: "4.1.2",
      description:
        "aria-sort sits on the sorted <th> only, and each sort button keeps the column's name, with aria-description \"Sortable\". The scroll region takes its name from the caption.",
    },
    {
      wcag: "4.1.3",
      description:
        "A sort is announced once through a polite live region, such as \"Sorted by Moons, ascending\", only after a press, and only once aria-sort changed.",
    },
  ],
  examples: [
    {
      name: "Basic",
      description: "A caption names the table; each column has a header cell.",
      code: `<Table caption="Planets">
  <Table.Head>
    <Table.Row>
      <Table.ColumnHeader>Name</Table.ColumnHeader>
      <Table.ColumnHeader numeric>Moons</Table.ColumnHeader>
    </Table.Row>
  </Table.Head>
  <Table.Body>
    <Table.Row>
      <Table.RowHeader>Mars</Table.RowHeader>
      <Table.Cell numeric>2</Table.Cell>
    </Table.Row>
  </Table.Body>
</Table>`,
    },
    {
      name: "Sortable",
      description:
        "The app holds the sort and sorts its rows; the column it sorts by gets sortDirection, and onSortChange asks for the next order.",
      code: `const [sort, setSort] = useState<{ column: string; direction: SortDirection }>();

<Table.ColumnHeader
  sortable
  sortDirection={sort?.column === 'moons' ? sort.direction : undefined}
  onSortChange={(direction) => setSort({ column: 'moons', direction })}
>
  Moons
</Table.ColumnHeader>`,
    },
    {
      name: "Plain HTML that sorts itself",
      description:
        "With sort-rows the element sorts the body rows by the text, data-sort-value or <time datetime> of the pressed column, as numbers when every value is one.",
      code: `<artui-table sort-rows>
  <table>
    <caption>Planets</caption>
    <thead>
      <tr>
        <th scope="col"><button type="button">Name</button></th>
        <th scope="col" data-numeric><button type="button">Moons</button></th>
      </tr>
    </thead>
    <tbody>
      <tr><th scope="row">Mars</th><td data-numeric>2</td></tr>
      <tr><th scope="row">Jupiter</th><td data-numeric>95</td></tr>
    </tbody>
  </table>
</artui-table>`,
    },
  ],
  related: ["Pagination"],
  donts: [
    {
      code: `<Table aria-labelledby="none-here">…</Table>`,
      reason: "aria-labelledby pointing at an id that does not exist. The element reports it in development (WCAG 4.1.2).",
    },
    {
      code: `<table role="presentation">…</table>`,
      reason: "A table for layout. Screen readers announce rows and columns that mean nothing; use CSS grid. The element reports it.",
    },
    {
      code: `<th onClick={sortByName}>Name</th>`,
      reason:
        "A clickable header cell. Keyboard users cannot reach it and screen readers do not call it a button. Use a sortable ColumnHeader, which renders a <button>.",
    },
  ],
};

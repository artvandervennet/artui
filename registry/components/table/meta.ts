import type { ComponentMeta } from "../../lib/meta-types";

export const meta: ComponentMeta = {
  name: "Table",
  description:
    "The <artui-table> custom element wraps one native <table>, which stays readable without script. One attribute, sortable, makes every column sort: the element puts a button in each header, sorts the rows itself (numbers, ISO dates and text in the page's language, data-sort-value for formatted cells, empty cells last), sets aria-sort and announces the new order once. With manual-sorting, or sort and onSortChange in React and Vue, your app sorts paged or server data instead. A checkbox column gives row selection with a select-all in the mixed state; a data-empty row is the empty state; busy dims the rows while they load; sticky-header and sticky-first-column keep the headers in view. While the table is wider than its container the host is a focusable, named scroll region. In React and Vue a table without a name, a sort or selection the app holds without its handler, a row checkbox without a rowKey and an empty header are compile errors; in development the element reports broken markup in every framework.",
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
        "vue/table-select-all-header.vue",
        "vue/table-select-cell.vue",
        "vue/table-empty.vue",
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
      name: "sortable",
      type: "boolean",
      required: false,
      defaultValue: "false",
      description: "Makes every column sortable; the element sorts the rows it holds.",
    },
    {
      name: "sort",
      type: "TableSort | null",
      required: false,
      description: "The order your app shows the rows in, { column, direction }; null before it sorts. Your app sorts the rows.",
    },
    {
      name: "onSortChange",
      type: "(sort: TableSort) => void",
      required: true,
      when: "with sort",
      description: "Runs with the order the user asks for; without sort, after the table sorted.",
      vue: "@sort-change",
    },
    {
      name: "selectedRows",
      type: "readonly string[]",
      required: false,
      description: "The rowKeys of the selected rows.",
    },
    {
      name: "onSelectionChange",
      type: "(selected: string[]) => void",
      required: true,
      when: "with selectedRows",
      description: "Runs with the rowKeys of the selected rows after each change.",
      vue: "@selection-change",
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
      name: "stickyFirstColumn",
      type: "boolean",
      required: false,
      defaultValue: "false",
      description: "Keeps the first column in view while the table scrolls sideways.",
    },
    {
      name: "busy",
      type: "boolean",
      required: false,
      defaultValue: "false",
      description: "Sets aria-busy while new rows load; the rows dim and keep their place.",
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
      name: "selectAllLabel",
      type: "AccessibleText",
      required: false,
      defaultValue: '"Select all rows"',
      description: "Name of the select-all checkbox.",
    },
    {
      name: "selectRowLabel",
      type: "AccessibleText",
      required: false,
      defaultValue: '"Select"',
      description: "Said before the row header to name a row checkbox, as in \"Select Mars\".",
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
      defaultValue: "the Table's sortable",
      description: "Makes this column sortable, or with false keeps it plain in a sortable Table.",
    },
    {
      name: "ColumnHeader.column",
      type: "string",
      required: false,
      defaultValue: "the header text",
      description: "The column's key in onSortChange and sort; pass it when the header is not plain text.",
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
      name: "RowHeader.sortValue",
      type: "string | number",
      required: false,
      description: "The value to sort by when the text is formatted.",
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
    {
      name: "Cell.sortValue",
      type: "string | number",
      required: false,
      description: "The value to sort by when the text is formatted, such as 1200 for \"€ 1.200\".",
    },
    {
      name: "SelectCell.rowKey",
      type: "string | number",
      required: true,
      description: "The row's key: the value of its checkbox and what selectedRows holds.",
    },
    {
      name: "Empty.children",
      type: "ReactNode",
      required: true,
      description: "What to say while there are no rows, such as \"No planets match\".",
      vue: "default slot",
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
    {
      key: "SelectAllHeader",
      react: "Table.SelectAllHeader",
      vue: "TableSelectAllHeader",
      in: ["Row"],
      description: "The selection column's header, with the select-all checkbox.",
    },
    {
      key: "SelectCell",
      react: "Table.SelectCell",
      vue: "TableSelectCell",
      in: ["Row"],
      description: "A row's checkbox, named \"Select\" and the row header.",
    },
    { key: "RowHeader", react: "Table.RowHeader", vue: "TableRowHeader", in: ["Row"], description: "A <th scope=\"row\">." },
    { key: "Cell", react: "Table.Cell", vue: "TableCell", in: ["Row"], description: "A <td>." },
    {
      key: "Empty",
      react: "Table.Empty",
      vue: "TableEmpty",
      in: ["Body"],
      description: "The row shown while there are none; its cell spans every column.",
    },
  ],
  element: {
    tag: "artui-table",
    attributes: [
      {
        name: "sortable",
        type: "boolean",
        required: false,
        defaultValue: "false",
        description: "Puts a sort button in every column header without data-sortable=\"false\".",
      },
      {
        name: "manual-sorting",
        type: "boolean",
        required: false,
        defaultValue: "false",
        description: "Your app sorts the rows and sets aria-sort; the element only fires artui-sort-change.",
      },
      {
        name: "sticky-header",
        type: "boolean",
        required: false,
        defaultValue: "false",
        description: "Keeps the header row in view; the table scrolls within --artui-table-max-block-size.",
      },
      {
        name: "sticky-first-column",
        type: "boolean",
        required: false,
        defaultValue: "false",
        description: "Keeps the first column in view while the table scrolls sideways.",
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
      {
        name: "select-all-label",
        type: "string",
        required: false,
        defaultValue: '"Select all rows"',
        description: "The name the element gives the select-all checkbox when it has none.",
      },
      {
        name: "select-row-label",
        type: "string",
        required: false,
        defaultValue: '"Select"',
        description: "Said before the row header to name a row checkbox that has no name.",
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
        description: "Makes the column sortable; sortable on the host adds it.",
      },
      {
        element: "data-sortable=\"false\"",
        placement: "on a <th> in <thead>",
        required: false,
        when: "sortable",
        description: "Keeps that column plain.",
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
        when: "required with manual-sorting",
        description: "The column's key in artui-sort-change; its text by default.",
      },
      {
        element: "data-sort-value",
        placement: "on a <td> or <th>",
        required: false,
        description: "The value to sort by when the text is formatted, such as 12104 for \"12,104\".",
      },
      {
        element: "<input type=\"checkbox\">",
        placement: "in a <th> in <thead>",
        required: false,
        description: "Makes its column the selection column and selects or clears every row.",
      },
      {
        element: "<input type=\"checkbox\" value>",
        placement: "in the selection column of each body row",
        required: false,
        needs: ["value"],
        description: "A row's checkbox; its value is the row's key. Wrap it in a <label> to make the cell its target.",
      },
      {
        element: "data-empty",
        placement: "on a <tr> in <tbody> with one <td>",
        required: false,
        description: "The empty state; the element spans its cell across every column.",
      },
      {
        element: "aria-busy=\"true\"",
        placement: "on the <table>",
        required: false,
        description: "While new rows load; the rows dim and keep their place.",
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
        "The sort order is a shape, a triangle up or down, next to the name; unsorted sortable columns show a hollow diamond. Characters, so forced colours keep them. A selected row is tinted and its checkbox is checked.",
    },
    {
      wcag: "2.1.1",
      description:
        "A table wider than its container makes the host a Tab stop, so the arrow keys scroll it. Sort buttons are real buttons and selection uses native checkboxes: Enter or Space press them.",
    },
    {
      wcag: "2.4.7",
      description: "The scroll region, the sort buttons and the checkboxes show var(--artui-focus-ring) on keyboard focus.",
    },
    {
      wcag: "2.5.8",
      description: "Sort buttons fill their header cell and are at least 44px high; the label around each checkbox fills its cell, at least 44px each way.",
    },
    {
      wcag: "4.1.2",
      description:
        "aria-sort sits on the sorted <th> only, and each sort button keeps the column's name, with aria-description \"Sortable\". Row checkboxes are named \"Select\" and their row header, such as \"Select Mars\"; select-all is mixed while some rows are selected. aria-busy marks a loading table. The scroll region takes its name from the caption.",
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
      name: "Every column sortable",
      description:
        "One prop: every column sorts, and the element moves the rows. sortValue gives formatted cells the value to sort by.",
      code: `<Table caption="Planets" sortable>
  <Table.Head>
    <Table.Row>
      <Table.ColumnHeader>Name</Table.ColumnHeader>
      <Table.ColumnHeader numeric>Distance</Table.ColumnHeader>
    </Table.Row>
  </Table.Head>
  <Table.Body>
    {planets.map((planet) => (
      <Table.Row key={planet.name}>
        <Table.RowHeader>{planet.name}</Table.RowHeader>
        <Table.Cell numeric sortValue={planet.distance}>{format(planet.distance)} km</Table.Cell>
      </Table.Row>
    ))}
  </Table.Body>
</Table>`,
    },
    {
      name: "Sorted by your app",
      description: "For paged or server data: pass sort and onSortChange, and load the rows in that order.",
      code: `const [sort, setSort] = useState<TableSort | null>(null);

<Table caption="Planets" sortable sort={sort} onSortChange={setSort}>…</Table>`,
    },
    {
      name: "Row selection",
      description:
        "A SelectAllHeader and a SelectCell per row; each row checkbox is named \"Select\" and its row header.",
      code: `<Table caption="Planets" selectedRows={selected} onSelectionChange={setSelected}>
  <Table.Head>
    <Table.Row>
      <Table.SelectAllHeader />
      <Table.ColumnHeader>Name</Table.ColumnHeader>
    </Table.Row>
  </Table.Head>
  <Table.Body>
    <Table.Row>
      <Table.SelectCell rowKey="mars" />
      <Table.RowHeader>Mars</Table.RowHeader>
    </Table.Row>
  </Table.Body>
</Table>`,
    },
    {
      name: "Plain HTML",
      description: "sortable on the host adds the sort buttons; the same markup works in Svelte and Angular.",
      code: `<artui-table sortable>
  <table>
    <caption>Planets</caption>
    <thead>
      <tr>
        <th scope="col">Name</th>
        <th scope="col" data-numeric>Moons</th>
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
    {
      code: `<button>Edit</button>`,
      reason: "The same name in every row. Name each row action after its row: Edit <span data-visually-hidden>Mars</span>.",
    },
  ],
};

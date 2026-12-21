import type { ReactNode } from 'react';

import { findComponent, loadRegistry } from '@/lib/mcp/registry-loader';

import type {
  ComponentMeta,
  ElementDoc,
  MarkupDoc,
  PartDoc,
  PropDoc,
} from '../../../../registry/lib/meta-types';

type Layer = 'react' | 'vue';

const PARTS_WIDTHS = ['32%', '24%', '44%'];

/**
 * The API tab of a component page, from the component's meta.ts: a table of the parts and what
 * each one needs, then one table per part. React and Vue readers get the layer's props, with
 * Vue's names; HTML, Svelte and Angular readers get the element's attributes and the markup to
 * write. Every variant is in the HTML and CSS shows the one for the chosen framework, as with
 * <Only>.
 *
 *   ## API
 *
 *   <RegistryApi component="Select" />
 *
 *   ### Events
 *
 * It renders the parts' headings itself. They are not in the table of contents, which lists only
 * the page's own headings and so stays the same in every framework; the parts table links to them.
 */
export async function RegistryApi({ component }: { component: string }) {
  const meta = findComponent(await loadRegistry(), component) as unknown as ComponentMeta;
  if (!meta.element) {
    throw new Error(`<RegistryApi component="${component}">: its meta.ts has no element.`);
  }
  checkMeta(meta);

  return (
    <div className="not-prose @container my-6">
      <div data-framework-variant="react">
        <LayerApi meta={meta} layer="react" />
      </div>
      <div data-framework-variant="vue">
        <LayerApi meta={meta} layer="vue" />
      </div>
      <div data-framework-variant="html svelte angular">
        <ElementApi
          element={meta.element}
          shared={getParts(meta)
            .filter((part) => part.isShared)
            .map((part) => ({ part, props: getPartProps(meta, part) }))}
        />
      </div>
    </div>
  );
}

function LayerApi({ meta, layer }: { meta: ComponentMeta; layer: Layer }) {
  const parts = getParts(meta).filter((part) => getPartName(part, layer) !== null);
  const rows = parts.map((part) => ({
    part,
    props: getPartProps(meta, part).filter(
      (prop) => prop.only === undefined || prop.only === layer,
    ),
  }));
  const names = new Map(parts.map((part) => [part.key, getPartName(part, layer) ?? part.key]));

  return (
    <>
      <Table caption="Parts" columns={['Part', 'Goes in', 'You must pass']} widths={PARTS_WIDTHS}>
        <tbody>
          {rows.map(({ part, props }) => (
            <Row key={part.key}>
              <NameCell>
                <a
                  href={`#${getPartId(layer, part)}`}
                  className="underline-offset-2 hover:underline"
                >
                  <PartName part={part} name={names.get(part.key) ?? part.key} />
                </a>
                {part.when ? <Badge>{part.when}</Badge> : null}
              </NameCell>
              <Cell label="Goes in" isLabelShownStacked>
                {part.in ? <PlaceList places={part.in} names={names} /> : null}
              </Cell>
              <Cell label="You must pass" isLabelShownStacked>
                {renderNeeds({ props, layer: part.kind === 'object' ? 'html' : layer })}
              </Cell>
            </Row>
          ))}
        </tbody>
      </Table>
      {rows.map(({ part, props }) => (
        <div key={part.key}>
          <PartHeading id={getPartId(layer, part)} when={part.when}>
            <PartName part={part} name={names.get(part.key) ?? part.key} />
          </PartHeading>
          {part.description ? (
            <Description>
              <Text>{part.description}</Text>
            </Description>
          ) : null}
          <PropTable
            nameLabel={part.kind === 'object' ? 'Field' : 'Prop'}
            props={part.kind === 'object' ? props : props.map((prop) => toLayerProp(prop, layer))}
          />
        </div>
      ))}
    </>
  );
}

function ElementApi({
  element,
  shared,
}: {
  element: ElementDoc;
  shared: { part: PartDoc; props: PropDoc[] }[];
}) {
  const tag = `<${element.tag}>`;
  const markupRows = (items: MarkupDoc[], note?: string) =>
    items.map((markup) => (
      <Row key={markup.element}>
        <NameCell>
          <a href="#api-html-markup" className="underline-offset-2 hover:underline">
            <Code>{markup.element}</Code>
          </a>
          {note ? <span className="sr-only">, {note}</span> : null}
          {markup.when ? <Badge>{markup.when}</Badge> : null}
        </NameCell>
        <Cell label="Goes in" isLabelShownStacked>
          <Text>{markup.placement}</Text>
        </Cell>
        <Cell label="It needs" isLabelShownStacked>
          {renderMarkupNeeds(markup)}
        </Cell>
      </Row>
    ));

  return (
    <>
      <Table caption="Parts" columns={['Element', 'Goes in', 'It needs']} widths={PARTS_WIDTHS}>
        <RowGroup label="Required" span={3} isRequired>
          <Row>
            <NameCell>
              <a href="#api-html-attributes" className="underline-offset-2 hover:underline">
                <Code>{tag}</Code>
              </a>
              <span className="sr-only">, required</span>
            </NameCell>
            <Cell label="Goes in" />
            <Cell label="It needs" isLabelShownStacked>
              {renderNeeds({ props: element.attributes, layer: 'html' })}
            </Cell>
          </Row>
          {markupRows(
            element.markup.filter((markup) => markup.required),
            'required',
          )}
        </RowGroup>
        {element.markup.some((markup) => !markup.required) ? (
          <RowGroup label="Optional" span={3}>
            {markupRows(element.markup.filter((markup) => !markup.required))}
          </RowGroup>
        ) : null}
        {shared.length > 0 ? (
          <RowGroup label="In script" span={3}>
            {shared.map(({ part, props }) => (
              <Row key={part.key}>
                <NameCell>
                  <a
                    href={`#${getPartId('html', part)}`}
                    className="underline-offset-2 hover:underline"
                  >
                    <PartName part={part} name={part.react} />
                  </a>
                </NameCell>
                <Cell label="Goes in" isLabelShownStacked>
                  {part.in ? <Text>{part.in.join(' or ')}</Text> : null}
                </Cell>
                <Cell label="It needs" isLabelShownStacked>
                  {renderNeeds({ props, layer: 'html' })}
                </Cell>
              </Row>
            ))}
          </RowGroup>
        ) : null}
      </Table>
      <div>
        <PartHeading id="api-html-attributes">
          Attributes of <code>{tag}</code>
        </PartHeading>
        {element.attributes.length > 0 ? (
          <PropTable nameLabel="Attribute" props={element.attributes} />
        ) : (
          <Description>None.</Description>
        )}
      </div>
      <div>
        <PartHeading id="api-html-markup">Markup</PartHeading>
        {element.markup.length > 0 ? (
          <MarkupTable tag={tag} markup={element.markup} />
        ) : (
          <Description>None.</Description>
        )}
      </div>
      {shared.map(({ part, props }) => (
        <div key={part.key}>
          <PartHeading id={getPartId('html', part)}>
            <PartName part={part} name={part.react} />
          </PartHeading>
          {part.description ? (
            <Description>
              <Text>{part.description}</Text>
            </Description>
          ) : null}
          <PropTable nameLabel={part.kind === 'object' ? 'Field' : 'Prop'} props={props} />
        </div>
      ))}
    </>
  );
}

/** What a part needs: its required props, then each exactly-one-of group. */
function renderNeeds({ props, layer }: { props: PropDoc[]; layer: Layer | 'html' }): ReactNode {
  const { required, groups } = groupProps(props);
  if (required.length === 0 && groups.length === 0) return null;
  const nameOf = (prop: PropDoc) => (layer === 'vue' ? getVueName(prop) : prop.name);
  const renderRequired = (items: PropDoc[]) =>
    items.length > 0 ? (
      <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
        {items.map((prop) => (
          <span key={prop.name} className="inline-flex items-center gap-1.5">
            <Code>{nameOf(prop)}</Code>
            {prop.when ? <Badge>{prop.when}</Badge> : null}
          </span>
        ))}
      </span>
    ) : null;

  // What is always required first, then the name, then what only some uses need.
  return (
    <span className="flex flex-col gap-1.5">
      {renderRequired(required.filter((prop) => !prop.when))}
      {groups.map((group) => (
        <span key={group.name} className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
          <span>One of</span>
          <CodeList items={group.props.map(nameOf)} joiner="or" />
          {group.when ? <Badge>{group.when}</Badge> : null}
        </span>
      ))}
      {renderRequired(required.filter((prop) => prop.when))}
    </span>
  );
}

function renderMarkupNeeds(markup: MarkupDoc): ReactNode {
  const needs = markup.needs ?? [];
  const oneOf = markup.needsOneOf ?? [];
  if (needs.length === 0 && oneOf.length === 0) return null;
  return (
    <span className="flex flex-col gap-1.5">
      {needs.length > 0 ? <CodeList items={needs} joiner="and" /> : null}
      {oneOf.length > 0 ? (
        <span className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
          <span>One of</span>
          <CodeList items={oneOf} joiner="or" />
        </span>
      ) : null}
    </span>
  );
}

/** The props of one part: required ones first, then each exactly-one-of group, then the rest. */
function PropTable({ props, nameLabel }: { props: PropDoc[]; nameLabel: string }) {
  if (props.length === 0) return <Description>No props.</Description>;
  const { required, groups, optional } = groupProps(props);
  const hasDefaults = props.some((prop) => prop.defaultValue !== undefined);
  const columns = [nameLabel, 'Type', ...(hasDefaults ? ['Default'] : []), 'Description'];

  return (
    <Table
      columns={columns}
      widths={hasDefaults ? ['24%', '22%', '20%', '34%'] : ['28%', '28%', '44%']}
    >
      {required.length > 0 ? (
        <RowGroup label="Required" span={columns.length} isRequired>
          {required.map((prop) => (
            <PropRow key={prop.name} prop={prop} hasDefaults={hasDefaults} note="required" />
          ))}
        </RowGroup>
      ) : null}
      {groups.map((group) => {
        const note = `required, exactly one of ${group.props.map((prop) => prop.name).join(', ')}`;
        return (
          <RowGroup
            key={group.name}
            label="Required: exactly one of"
            when={group.when}
            span={columns.length}
            isRequired
          >
            {group.props.map((prop) => (
              <PropRow
                key={prop.name}
                prop={prop}
                hasDefaults={hasDefaults}
                note={note}
                isWhenOnGroup={group.when !== undefined}
              />
            ))}
          </RowGroup>
        );
      })}
      {optional.length > 0 ? (
        // A table of only optional rows, such as what a function returns, needs no label.
        <RowGroup
          label={required.length > 0 || groups.length > 0 ? 'Optional' : undefined}
          span={columns.length}
        >
          {optional.map((prop) => (
            <PropRow key={prop.name} prop={prop} hasDefaults={hasDefaults} />
          ))}
        </RowGroup>
      ) : null}
    </Table>
  );
}

function PropRow({
  prop,
  hasDefaults,
  note,
  isWhenOnGroup = false,
}: {
  prop: PropDoc;
  hasDefaults: boolean;
  note?: string;
  isWhenOnGroup?: boolean;
}) {
  return (
    <Row>
      <NameCell>
        <Code isStrong>{prop.name}</Code>
        {note ? <span className="sr-only">, {note}</span> : null}
        {prop.when && !isWhenOnGroup ? <Badge>{prop.when}</Badge> : null}
      </NameCell>
      <Cell label="Type" isLabelShownStacked>
        <TypeCode type={prop.type} />
      </Cell>
      {hasDefaults ? (
        <Cell label="Default" isLabelShownStacked>
          {prop.defaultValue === undefined ? null : <Code>{prop.defaultValue}</Code>}
        </Cell>
      ) : null}
      <Cell label="Description">
        <Text>{prop.description}</Text>
      </Cell>
    </Row>
  );
}

function MarkupTable({ tag, markup }: { tag: string; markup: MarkupDoc[] }) {
  const required = markup.filter((item) => item.required);
  const optional = markup.filter((item) => !item.required);
  const columns = ['Element', 'Goes in', 'It needs', 'Description'];
  const rows = (items: MarkupDoc[], note?: string) =>
    items.map((item) => (
      <Row key={item.element}>
        <NameCell>
          <Code isStrong>{item.element}</Code>
          {note ? <span className="sr-only">, {note}</span> : null}
          {item.when ? <Badge>{item.when}</Badge> : null}
        </NameCell>
        <Cell label="Goes in" isLabelShownStacked>
          <Text>{item.placement}</Text>
        </Cell>
        <Cell label="It needs" isLabelShownStacked>
          {renderMarkupNeeds(item)}
        </Cell>
        <Cell label="Description">
          <Text>{item.description}</Text>
        </Cell>
      </Row>
    ));

  return (
    <Table
      columns={columns}
      widths={['24%', '18%', '24%', '34%']}
      caption={`What you write in ${tag}`}
      isCaptionHidden
    >
      {required.length > 0 ? (
        <RowGroup label="Required" span={columns.length} isRequired>
          {rows(required, 'required')}
        </RowGroup>
      ) : null}
      {optional.length > 0 ? (
        <RowGroup label="Optional" span={columns.length}>
          {rows(optional)}
        </RowGroup>
      ) : null}
    </Table>
  );
}

// ── Table pieces ────────────────────────────────────────────────────────────────────────────
// Below 32rem of width a row stacks: name, type, default, description, one under the other.
// Chrome and Safari still expose the table, rows and headers once `display` changes there.

function Table({
  caption,
  columns,
  widths,
  isCaptionHidden = false,
  children,
}: {
  caption?: string;
  columns: string[];
  /** Fixed, so the columns line up from one part's table to the next. */
  widths: string[];
  isCaptionHidden?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="my-4 overflow-hidden rounded-lg border border-fd-border">
      <table className="w-full table-fixed border-collapse text-sm @max-lg:block">
        {caption ? (
          <caption
            className={
              isCaptionHidden
                ? 'sr-only'
                : 'border-b border-fd-border bg-fd-muted/50 px-3 py-2 text-left font-medium @max-lg:block'
            }
          >
            {caption}
          </caption>
        ) : null}
        <colgroup className="@max-lg:hidden">
          {widths.map((width, index) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: one col per column, in order
            <col key={index} style={{ width }} />
          ))}
        </colgroup>
        <thead className="bg-fd-muted text-left @max-lg:sr-only">
          <tr className="border-b border-fd-border">
            {columns.map((column) => (
              <th
                key={column}
                scope="col"
                className="px-3 py-2.5 align-bottom font-semibold text-fd-foreground"
              >
                {column}
              </th>
            ))}
          </tr>
        </thead>
        {children}
      </table>
    </div>
  );
}

function RowGroup({
  label,
  when,
  span,
  isRequired = false,
  children,
}: {
  label?: string;
  when?: string;
  span: number;
  isRequired?: boolean;
  children: ReactNode;
}) {
  return (
    <tbody
      className={`@max-lg:block ${isRequired ? 'border-s-4 border-s-fd-primary' : 'border-s-4 border-s-transparent'}`}
    >
      {label === undefined ? null : (
        <tr className="border-t border-fd-border first:border-t-0 @max-lg:block">
          <th
            scope="rowgroup"
            colSpan={span}
            className={`px-3 pt-3 pb-1 text-left text-xs font-semibold uppercase tracking-wide @max-lg:block ${
              isRequired ? 'text-fd-foreground' : 'text-fd-muted-foreground'
            }`}
          >
            <span className="inline-flex items-center gap-2">
              {label}
              {when ? <Badge>{when}</Badge> : null}
            </span>
          </th>
        </tr>
      )}
      {children}
    </tbody>
  );
}

function Row({ children }: { children: ReactNode }) {
  return (
    <tr className="border-t border-fd-border align-top first:border-t-0 @max-lg:grid @max-lg:gap-1.5 @max-lg:px-3 @max-lg:py-3">
      {children}
    </tr>
  );
}

function NameCell({ children }: { children: ReactNode }) {
  return (
    <th scope="row" className="px-3 py-2.5 text-left font-normal @max-lg:p-0">
      <span className="flex flex-wrap items-center gap-x-2 gap-y-1 break-words">{children}</span>
    </th>
  );
}

/**
 * `label` repeats the column header in front of the value once rows stack, where the header row
 * is out of sight. Only where the value alone does not say what it is, such as a default.
 */
function Cell({
  label,
  isLabelShownStacked = false,
  children,
}: {
  label: string;
  isLabelShownStacked?: boolean;
  children?: ReactNode;
}) {
  const isEmpty = children === null || children === undefined;
  return (
    <td className={`px-3 py-2.5 break-words @max-lg:p-0 ${isEmpty ? '@max-lg:hidden' : ''}`}>
      {isLabelShownStacked && !isEmpty ? (
        <span aria-hidden="true" className="hidden text-fd-muted-foreground @max-lg:inline">
          {label}:{' '}
        </span>
      ) : null}
      {children}
    </td>
  );
}

function PartHeading({ id, when, children }: { id: string; when?: string; children: ReactNode }) {
  return (
    <h3
      id={id}
      className="mt-10 mb-2 flex scroll-mt-28 flex-wrap items-center gap-2 font-semibold text-lg"
    >
      {children}
      {when ? <Badge>{when}</Badge> : null}
    </h3>
  );
}

function Description({ children }: { children: ReactNode }) {
  return <p className="my-2 text-fd-muted-foreground">{children}</p>;
}

function PartName({ part, name }: { part: PartDoc; name: string }) {
  return <code>{part.kind === 'object' ? name : `<${name}>`}</code>;
}

const CODE_CLASS =
  'rounded-[5px] border border-fd-border bg-fd-muted p-[3px] text-[13px] leading-snug text-fd-foreground [box-decoration-break:clone]';

/** Inline code drawn as the page's Markdown draws it, so these tables match the Events table. */
function Code({ isStrong = false, children }: { isStrong?: boolean; children: ReactNode }) {
  return <code className={`${CODE_CLASS} ${isStrong ? 'font-semibold' : ''}`}>{children}</code>;
}

/** Text with `<tag>`, `::part()` and `{token}` drawn as code. */
function Text({ children }: { children: string }) {
  return children.split(CODE_TOKEN).map((piece, index) =>
    // Pieces are static and in order; odd ones are the code tokens the split captured.
    // biome-ignore lint/suspicious/noArrayIndexKey: static pieces in source order
    index % 2 === 1 ? <Code key={index}>{piece}</Code> : piece,
  );
}

const CODE_TOKEN = /(<\/?[a-z][\w-]*(?: [\w-]+)?>|::part\([\w-]*\)|\{[a-z]+\})/;

function Badge({ children }: { children: ReactNode }) {
  return (
    <span className="inline-block whitespace-nowrap rounded-full border border-fd-border px-2 py-px font-normal text-fd-foreground text-xs normal-case tracking-normal">
      {children}
    </span>
  );
}

function CodeList({ items, joiner }: { items: string[]; joiner: 'and' | 'or' }) {
  return (
    <span className="inline-flex flex-wrap items-center gap-x-1.5 gap-y-1">
      {items.map((item, index) => (
        <span key={item} className="inline-flex items-center gap-1.5">
          {index > 0 ? <span className="text-fd-muted-foreground">{joiner}</span> : null}
          <Code>{item}</Code>
        </span>
      ))}
    </span>
  );
}

/** Parts the part goes in, as code; other places, such as "anywhere", as text. */
function PlaceList({ places, names }: { places: string[]; names: Map<string, string> }) {
  return (
    <span className="inline-flex flex-wrap items-center gap-x-1.5 gap-y-1">
      {places.map((place, index) => {
        const name = names.get(place);
        return (
          <span key={place} className="inline-flex items-center gap-1.5">
            {index > 0 ? <span className="text-fd-muted-foreground">or</span> : null}
            {name === undefined ? place : <Code>{name}</Code>}
          </span>
        );
      })}
    </span>
  );
}

/** A long union shows one member a line, so `"a" | "b" | "c"` reads as a list. */
function TypeCode({ type }: { type: string }) {
  const members = splitUnion(type);
  if (members.length < 2 || type.length <= 32) return <Code>{type}</Code>;
  return (
    <code className={`${CODE_CLASS} inline-flex flex-col`}>
      {members.map((member, index) => (
        // A union can repeat a member only by mistake; the index keeps the key stable anyway.
        // biome-ignore lint/suspicious/noArrayIndexKey: members are static and in source order
        <span key={index}>{index === 0 ? member : `| ${member}`}</span>
      ))}
    </code>
  );
}

// ── Data ────────────────────────────────────────────────────────────────────────────────────

/** Mistakes in meta.ts that would put a prop in the wrong table instead of failing. */
function checkMeta(meta: ComponentMeta): void {
  const keys = getParts(meta).map((part) => part.key);
  for (const prop of meta.props) {
    const prefix = /^([A-Z][\w.]*)\.[^.]+$/.exec(prop.name)?.[1];
    if (prefix && !keys.some((key) => prop.name.startsWith(`${key}.`))) {
      throw new Error(
        `${meta.name} meta: "${prop.name}" belongs to no part. Add "${prefix}" to parts.`,
      );
    }
  }
  const propLists = [
    ...getParts(meta).map((part) => getPartProps(meta, part)),
    meta.element?.attributes ?? [],
  ];
  for (const props of propLists) {
    const sizes = new Map<string, number>();
    for (const prop of props) {
      if (prop.oneOf) sizes.set(prop.oneOf, (sizes.get(prop.oneOf) ?? 0) + 1);
    }
    const lone = [...sizes].find(([, size]) => size < 2);
    if (lone) throw new Error(`${meta.name} meta: oneOf "${lone[0]}" has one member.`);
  }
}

function getParts(meta: ComponentMeta): PartDoc[] {
  return meta.parts ?? [{ key: meta.name, react: meta.name, vue: meta.name }];
}

function getPartName(part: PartDoc, layer: Layer): string | null {
  return layer === 'react' ? part.react : part.vue;
}

function getPartId(layer: Layer | 'html', part: PartDoc): string {
  return `api-${layer}-${part.key.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
}

/** A prop belongs to the part whose key prefixes its name, the longest such key; else to the root. */
function getPartProps(meta: ComponentMeta, part: PartDoc): PropDoc[] {
  const subKeys = getParts(meta)
    .map((candidate) => candidate.key)
    .filter((key) => key !== meta.name)
    .sort((a, b) => b.length - a.length);
  const ownerOf = (prop: PropDoc) =>
    subKeys.find((key) => prop.name.startsWith(`${key}.`)) ?? meta.name;

  return meta.props
    .filter((prop) => ownerOf(prop) === part.key)
    .map((prop) =>
      part.key === meta.name ? prop : { ...prop, name: prop.name.slice(part.key.length + 1) },
    );
}

function toLayerProp(prop: PropDoc, layer: Layer): PropDoc {
  if (layer === 'react') return prop;
  const name = getVueName(prop);
  return { ...prop, name, type: prop.vueType ?? (name.endsWith('slot') ? 'slot' : prop.type) };
}

/** Vue templates write props in kebab-case, listeners with `@`, `class` and the default slot. */
function getVueName(prop: PropDoc): string {
  if (prop.vue) return prop.vue;
  if (prop.only === 'vue') return prop.name;
  if (prop.name === 'children') return 'default slot';
  if (prop.name === 'className') return 'class';
  const kebab = prop.name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
  return /^on-/.test(kebab) ? `@${kebab.slice(3)}` : kebab;
}

function groupProps(props: PropDoc[]) {
  const groups = new Map<string, PropDoc[]>();
  for (const prop of props) {
    if (prop.oneOf) groups.set(prop.oneOf, [...(groups.get(prop.oneOf) ?? []), prop]);
  }
  return {
    // A prop required only in some uses goes after the ones always required.
    required: props
      .filter((prop) => prop.required && !prop.oneOf)
      .sort((a, b) => Number(a.when !== undefined) - Number(b.when !== undefined)),
    groups: [...groups].map(([name, members]) => ({
      name,
      props: members,
      // A badge shared by every member goes on the group instead.
      when: members.every((prop) => prop.when === members[0]?.when) ? members[0]?.when : undefined,
    })),
    optional: props.filter((prop) => !prop.required && !prop.oneOf),
  };
}

/** Splits a type at its top-level `|`, not inside parentheses, brackets, braces or quotes. */
function splitUnion(type: string): string[] {
  const members: string[] = [];
  let depth = 0;
  let quote: string | null = null;
  let start = 0;
  for (let index = 0; index < type.length; index++) {
    const char = type[index];
    if (quote) {
      if (char === quote) quote = null;
    } else if (char === '"' || char === "'" || char === '`') {
      quote = char;
    } else if ('([{<'.includes(char ?? '')) {
      depth++;
    } else if (')]}>'.includes(char ?? '') && type[index - 1] !== '=') {
      depth--;
    } else if (char === '|' && depth === 0) {
      members.push(type.slice(start, index).trim());
      start = index + 1;
    }
  }
  members.push(type.slice(start).trim());
  return members.filter(Boolean);
}

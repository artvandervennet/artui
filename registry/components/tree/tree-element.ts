import { getAccessibleName, getNameProblem, isPlaceholderText } from '../../lib/accessible-name';
import { ArtuiElement, defineElement } from '../../lib/artui-element';
import { isDev, reportWarning } from '../../lib/dev-report';
import { ensureId, setAttribute } from '../../lib/dom';
import { getNavigationTarget } from '../../lib/roving-focus';
import { WCAG_INFO_AND_RELATIONSHIPS, WCAG_KEYBOARD, WCAG_NAME_ROLE_VALUE } from '../../lib/wcag';

import './tree.css';

import type { Problem } from '../../lib/dev-report';

export const TREE_SELECTION_MODES = ['none', 'single', 'multiple'] as const;

export type TreeSelectionMode = (typeof TREE_SELECTION_MODES)[number];

/** `detail` of the `artui-expanded-change` event: the value of every open parent, in document order. */
export interface TreeExpandedChangeDetail {
  expanded: string[];
}

/** `detail` of the `artui-selection-change` event: the value of every selected item, in document order. */
export interface TreeSelectionChangeDetail {
  value: string[];
}

export const TREE_EXPANDED_CHANGE_EVENT = 'artui-expanded-change';
export const TREE_SELECTION_CHANGE_EVENT = 'artui-selection-change';

/** Marks the element that draws an item's row: a `<span>` around its text, or the link of a link item. */
export const TREE_ROW_ATTRIBUTE = 'data-artui-tree-row';
/** Marks the chevron in a parent's row, which opens and closes it on click. */
export const TREE_TOGGLE_ATTRIBUTE = 'data-artui-tree-toggle';

/** One `<li>` of the nested list and the parts the element works with. */
interface TreeNode {
  item: HTMLLIElement;
  /** The link of a link item, else null. */
  link: HTMLAnchorElement | null;
  /** The element with role="treeitem" that takes focus: the link, or the `<li>`. */
  target: HTMLElement;
  /** The nested list holding the children, if any. */
  group: HTMLElement | null;
  parent: TreeNode | null;
  children: TreeNode[];
}

interface TreeParts {
  list: HTMLElement | null;
  roots: TreeNode[];
  /** Every node, in document order. */
  nodes: TreeNode[];
}

const LIST = 'ul, ol';
const ROW = `[${TREE_ROW_ATTRIBUTE}]`;
const TOGGLE = `[${TREE_TOGGLE_ATTRIBUTE}]`;
const NAVIGATION_KEYS = ['ArrowUp', 'ArrowDown', 'Home', 'End'];
// Controls arrow keys never reach: they move between items, and Tab leaves the tree.
const INTERACTIVE =
  'a[href], button, input, select, textarea, details, summary, iframe, audio[controls], video[controls], [tabindex], [contenteditable]:not([contenteditable="false"])';
// How long a pause ends a typed search, as in most file managers.
const TYPEAHEAD_RESET_MS = 500;

/**
 * `<artui-tree>` around a nested list:
 *
 * ```html
 * <artui-tree aria-label="Files">
 *   <ul>
 *     <li>src<ul><li>index.ts</li></ul></li>
 *     <li>README.md</li>
 *   </ul>
 * </artui-tree>
 * ```
 *
 * Without script it is a nested list with every level shown. The element
 * turns it into a tree view: `role="tree"` on the list, with the host's name
 * moved onto it; `treeitem` on each item; `group` on each nested list;
 * `aria-expanded` on parents, whose closed groups are `hidden`; and a roving
 * tabindex, so the whole tree is one Tab stop. It wraps each item's text in
 * a row element and gives parent rows a toggle, so a row can be drawn and
 * clicked apart from its children. The browser computes levels and positions
 * from the nesting.
 *
 * `selection-mode` is "none" (the default: items are actions or links),
 * "single" or "multiple". Selection is separate from focus: Enter, Space or a
 * click selects. A link item, `<li><a href>…</a></li>`, makes the link the
 * treeitem, as the APG navigation tree does.
 *
 * Which parents start open: those `expanded` (a JSON array of values) lists,
 * else those marked `aria-expanded="true"`. Which items start selected: the
 * host's `value` (a value in single mode, a JSON array in multiple mode),
 * else those marked `aria-selected="true"`. An item's value is its
 * `data-value`, else its text. The element fires `artui-expanded-change`
 * and `artui-selection-change` when the user changes either.
 */
export class ArtuiTreeElement extends ArtuiElement {
  #appliedValue: string | null = null;
  #appliedExpanded: string | null = null;
  #seen = new WeakSet<HTMLElement>();
  /** Items the markup marked selected when first seen, for the single-mode check. */
  #markedSelectedCount = 0;
  /** The treeitem that holds the Tab stop once focus has been in the tree. */
  #active: HTMLElement | null = null;
  #spaceTarget: HTMLElement | null = null;
  #query = '';
  #queryTimer: ReturnType<typeof setTimeout> | undefined;

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    clearTimeout(this.#queryTimer);
  }

  protected sync(): void {
    const list = getList(this);
    if (!list) return;
    this.#moveName(list);
    const parts = getParts(this);
    const mode = this.#getMode();

    syncList(list, 'tree');
    setAttribute(list, 'aria-multiselectable', mode === 'multiple' ? 'true' : null);
    for (const node of parts.nodes) syncNode(node);

    this.#applyState(parts, mode);
    this.#syncGroups(parts);
    this.#syncTabStop(parts);
  }

  protected override validate(): Problem | null {
    const parts = getParts(this);
    const mode = this.#getMode();
    const problem =
      this.#getHostProblem() ??
      getListProblem(this, parts) ??
      getNodesProblem(parts, mode) ??
      getValuesProblem(parts, mode) ??
      this.#getStateProblem(parts, mode);
    if (isDev()) reportWarning(this, problem ? null : getNavigationWarning(this, parts));
    return problem;
  }

  protected override listen(signal: AbortSignal): void {
    this.addEventListener('click', (event) => this.#handleClick(event), { signal });
    this.addEventListener('keydown', (event) => this.#handleKeyDown(event), { signal });
    this.addEventListener('keyup', (event) => this.#handleKeyUp(event), { signal });
    this.addEventListener('focusin', (event) => this.#handleFocusIn(event), { signal });
  }

  #getMode(): TreeSelectionMode {
    const mode = this.getAttribute('selection-mode');
    return mode === 'single' || mode === 'multiple' ? mode : 'none';
  }

  // A <ul> is not named by a custom element around it: the name belongs on
  // the element with role="tree", and an aria-label on a host without a role
  // names nothing.
  #moveName(list: HTMLElement): void {
    for (const name of ['aria-label', 'aria-labelledby']) {
      const value = this.getAttribute(name);
      if (value === null) continue;
      setAttribute(list, name, value);
      this.removeAttribute(name);
    }
  }

  // A node is read once, when the element first sees it, so a state the user
  // set is not undone. `value` and `expanded` are applied to every node only
  // when the attribute changes, so a change the page has not answered yet
  // stays, as in the other artui elements.
  #applyState(parts: TreeParts, mode: TreeSelectionMode): void {
    const value = this.getAttribute('value');
    const expanded = this.getAttribute('expanded');
    const isValueChanged = value !== this.#appliedValue;
    const isExpandedChanged = expanded !== this.#appliedExpanded;
    this.#appliedValue = value;
    this.#appliedExpanded = expanded;
    const selectedValues = value === null ? null : parseValues(value, mode);
    const expandedValues = expanded === null ? null : (parseJsonList(expanded) ?? []);

    let markedSelectedCount = 0;
    for (const node of parts.nodes) {
      const isNew = !this.#seen.has(node.target);
      this.#seen.add(node.target);
      const nodeValue = getValue(node);

      if (expandedValues && (isExpandedChanged || isNew)) {
        setExpanded(node, expandedValues.includes(nodeValue));
      } else {
        setExpanded(node, node.target.getAttribute('aria-expanded') === 'true');
      }

      if (mode === 'none' || node.link) {
        setAttribute(node.target, 'aria-selected', null);
      } else if (selectedValues && (isValueChanged || isNew)) {
        setAttribute(node.target, 'aria-selected', String(selectedValues.includes(nodeValue)));
      } else {
        const isMarked = node.target.getAttribute('aria-selected') === 'true';
        if (isNew && isMarked) markedSelectedCount += 1;
        setAttribute(node.target, 'aria-selected', String(isMarked));
      }
    }
    if (markedSelectedCount > 0) this.#markedSelectedCount = markedSelectedCount;
    if (mode === 'single') keepOneSelected(parts.nodes);
  }

  // A focused item in a branch that closes would drop focus to the page, and
  // the Tab stop with it: both move to the parent that closed.
  #syncGroups(parts: TreeParts): void {
    const focused = document.activeElement;
    let focusTarget: HTMLElement | null = null;
    for (const node of parts.nodes) {
      if (!node.group) continue;
      const isOpen = isExpanded(node);
      if (!isOpen && focused instanceof Node && node.group.contains(focused) && !isHiddenByAncestor(node)) {
        focusTarget = node.target;
      }
      setAttribute(node.group, 'hidden', !isOpen);
    }
    if (focusTarget) {
      this.#active = focusTarget;
      focusTarget.focus();
    }
  }

  #syncTabStop(parts: TreeParts): void {
    const visible = getVisibleNodes(parts);
    const stop = this.#getTabStop(parts, visible);
    for (const node of parts.nodes) setAttribute(node.target, 'tabindex', node === stop ? '0' : '-1');
  }

  // The item that had focus last. Before focus has been in the tree: the
  // first selected item, the current page, or the first item (APG). One
  // inside a closed branch hands the stop to its closest visible ancestor,
  // the way in to it.
  #getTabStop(parts: TreeParts, visible: TreeNode[]): TreeNode | null {
    const preferred =
      parts.nodes.find((node) => node.target === this.#active) ??
      parts.nodes.find((node) => node.target.getAttribute('aria-selected') === 'true') ??
      parts.nodes.find((node) => node.link?.hasAttribute('aria-current'));
    return preferred ? getVisibleAncestorOrSelf(preferred) : (visible[0] ?? null);
  }

  #handleFocusIn(event: FocusEvent): void {
    const parts = getParts(this);
    const node = parts.nodes.find((candidate) => candidate.target === event.target);
    if (!node || node.target === this.#active) return;
    this.#active = node.target;
    this.update();
  }

  #handleClick(event: MouseEvent): void {
    if (!(event.target instanceof Element)) return;
    const parts = getParts(this);
    const toggle = event.target.closest(TOGGLE);
    const toggled = toggle ? findNodeOfRow(parts, toggle.parentElement) : null;
    if (toggled) {
      // The toggle of a link item sits in the link: it opens, it does not navigate.
      event.preventDefault();
      if (toggled.target !== document.activeElement) toggled.target.focus();
      this.#setExpandedByUser([toggled], !isExpanded(toggled));
      return;
    }

    const node = findNodeOfRow(parts, event.target.closest(ROW));
    if (!node || node.link) return;
    if (node.target !== document.activeElement) node.target.focus();
    this.#activate(parts, node);
  }

  // The default action: open or close a parent when nothing is selected;
  // select in single mode; add or remove in multiple mode (APG).
  #activate(parts: TreeParts, node: TreeNode): void {
    const mode = this.#getMode();
    if (mode === 'none') {
      if (node.group) this.#setExpandedByUser([node], !isExpanded(node));
      return;
    }
    const isSelected = node.target.getAttribute('aria-selected') === 'true';
    if (mode === 'single') {
      if (isSelected) return;
      for (const other of parts.nodes) {
        if (other !== node && !other.link) setAttribute(other.target, 'aria-selected', 'false');
      }
    }
    setAttribute(node.target, 'aria-selected', String(!isSelected));
    this.update();
    this.emit<TreeSelectionChangeDetail>(TREE_SELECTION_CHANGE_EVENT, { value: getSelectedValues(parts.nodes) });
  }

  #handleKeyDown(event: KeyboardEvent): void {
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
    const parts = getParts(this);
    const node = parts.nodes.find((candidate) => candidate.target === event.target);
    if (!node) return;

    const key = this.matches(':dir(rtl)') ? getMirroredKey(event.key) : event.key;
    if (NAVIGATION_KEYS.includes(key)) {
      if (!event.shiftKey) this.#moveFocus(event, getVisibleNodes(parts), node);
    } else if (key === 'ArrowRight') {
      this.#handleRight(event, node);
    } else if (key === 'ArrowLeft') {
      this.#handleLeft(event, node);
    } else if (key === '*') {
      event.preventDefault();
      this.#setExpandedByUser(getSiblings(parts, node), true);
    } else if (key === 'Enter') {
      // A link follows itself; a held Enter would open and close a parent in turn.
      if (node.link || event.repeat) return;
      event.preventDefault();
      getRow(node)?.click();
    } else if (key === ' ') {
      // Space acts on release, as a native button does; here it only keeps
      // the page from scrolling.
      event.preventDefault();
      this.#spaceTarget = node.target;
    } else if (key.length === 1) {
      this.#typeahead(event, getVisibleNodes(parts), node);
    }
  }

  #handleKeyUp(event: KeyboardEvent): void {
    if (event.key !== ' ' || event.target !== this.#spaceTarget) return;
    this.#spaceTarget = null;
    const node = getParts(this).nodes.find((candidate) => candidate.target === event.target);
    if (node?.link) node.link.click();
    else if (node) getRow(node)?.click();
  }

  // Focus moves only to another item. At either end the key goes on to the
  // page, which scrolls.
  #moveFocus(event: KeyboardEvent, visible: TreeNode[], current: TreeNode): void {
    const targets = visible.map((node) => node.target);
    const target = getNavigationTarget(targets, current.target, event, { shouldLoop: false });
    if (!target || target === current.target) return;
    event.preventDefault();
    target.focus();
  }

  #handleRight(event: KeyboardEvent, node: TreeNode): void {
    if (!node.group) return;
    event.preventDefault();
    if (!isExpanded(node)) {
      this.#setExpandedByUser([node], true);
      return;
    }
    node.children[0]?.target.focus();
  }

  #handleLeft(event: KeyboardEvent, node: TreeNode): void {
    if (node.group && isExpanded(node)) {
      event.preventDefault();
      this.#setExpandedByUser([node], false);
      return;
    }
    if (!node.parent) return;
    event.preventDefault();
    node.parent.target.focus();
  }

  // The first character finds the next item that starts with it, and the
  // same character typed again the one after that. Several characters typed
  // in quick succession find the first item from here that starts with all
  // of them (APG). Items in closed branches are skipped.
  #typeahead(event: KeyboardEvent, visible: TreeNode[], current: TreeNode): void {
    clearTimeout(this.#queryTimer);
    this.#query += event.key.toLowerCase();
    this.#queryTimer = setTimeout(() => {
      this.#query = '';
    }, TYPEAHEAD_RESET_MS);

    const query = this.#query;
    const isRepeated = [...query].every((character) => character === query[0]);
    const needle = isRepeated ? query.slice(0, 1) : query;
    const start = visible.indexOf(current) + (isRepeated ? 1 : 0);
    const ordered = [...visible.slice(start), ...visible.slice(0, start)];
    const match = ordered.find((node) => getLabel(node).toLowerCase().startsWith(needle));
    if (!match) return;
    event.preventDefault();
    if (match !== current) match.target.focus();
  }

  #setExpandedByUser(nodes: TreeNode[], shouldExpand: boolean): void {
    const changing = nodes.filter((node) => node.group && isExpanded(node) !== shouldExpand);
    if (changing.length === 0) return;
    for (const node of changing) setExpanded(node, shouldExpand);
    this.update();
    const expanded = getParts(this)
      .nodes.filter((node) => node.group && isExpanded(node))
      .map(getValue);
    this.emit<TreeExpandedChangeDetail>(TREE_EXPANDED_CHANGE_EVENT, { expanded });
  }

  #getHostProblem(): Problem | null {
    const mode = this.getAttribute('selection-mode');
    if (mode !== null && !(TREE_SELECTION_MODES as readonly string[]).includes(mode)) {
      return { message: `selection-mode="${mode}" is not supported. Use "none", "single" or "multiple".` };
    }
    return null;
  }

  #getStateProblem(parts: TreeParts, mode: TreeSelectionMode): Problem | null {
    const values = new Map(parts.nodes.map((node) => [getValue(node), node]));
    const value = this.getAttribute('value');
    if (value !== null && mode !== 'none') {
      const listed = parseValues(value, mode);
      if (mode === 'multiple' && parseJsonList(value) === null) {
        return { message: `value='${value}' is not a JSON array of strings. Write it as value='["a","b"]'.` };
      }
      const unknown = listed.find((listedValue) => !values.has(listedValue));
      if (unknown !== undefined) {
        return { message: `value names "${unknown}", but no item has that value. Use the data-value, or the text, of an item.` };
      }
    }

    const expanded = this.getAttribute('expanded');
    if (expanded !== null) {
      const listed = parseJsonList(expanded);
      if (listed === null) {
        return { message: `expanded='${expanded}' is not a JSON array of strings. Write it as expanded='["a","b"]'.` };
      }
      const wrong = listed.find((listedValue) => !values.get(listedValue)?.group);
      if (wrong !== undefined) {
        return {
          message: `expanded lists "${wrong}", but no parent item has that value. List the values of items that hold a nested list.`,
        };
      }
    }

    if (mode === 'single' && this.#markedSelectedCount > 1) {
      return {
        message: `selection-mode="single" selects one item, but ${this.#markedSelectedCount} items have aria-selected="true". Mark one, or use selection-mode="multiple".`,
      };
    }
    return null;
  }
}

defineElement('artui-tree', ArtuiTreeElement);

function getList(host: HTMLElement): HTMLElement | null {
  return host.querySelector<HTMLElement>(':scope > :is(ul, ol)');
}

function getParts(host: HTMLElement): TreeParts {
  const list = getList(host);
  const nodes: TreeNode[] = [];
  const roots = list ? readNodes(list, null, nodes) : [];
  return { list, roots, nodes };
}

function readNodes(list: HTMLElement, parent: TreeNode | null, nodes: TreeNode[]): TreeNode[] {
  const items = Array.from(list.children).filter((child): child is HTMLLIElement => child.localName === 'li');
  return items.map((item) => {
    const link = item.querySelector<HTMLAnchorElement>(':scope > a[href]');
    const group = item.querySelector<HTMLElement>(`:scope > :is(${LIST})`);
    const node: TreeNode = { item, link, target: link ?? item, group, parent, children: [] };
    nodes.push(node);
    if (group) node.children = readNodes(group, node, nodes);
    return node;
  });
}

function getVisibleNodes(parts: TreeParts): TreeNode[] {
  return parts.nodes.filter((node) => !isHiddenByAncestor(node));
}

function isHiddenByAncestor(node: TreeNode): boolean {
  for (let parent = node.parent; parent; parent = parent.parent) {
    if (!isExpanded(parent)) return true;
  }
  return false;
}

function getVisibleAncestorOrSelf(node: TreeNode): TreeNode {
  let visible = node;
  for (let parent = node.parent; parent; parent = parent.parent) {
    if (!isExpanded(parent)) visible = parent;
  }
  return visible;
}

function getSiblings(parts: TreeParts, node: TreeNode): TreeNode[] {
  return node.parent ? node.parent.children : parts.roots;
}

function isExpanded(node: TreeNode): boolean {
  return node.target.getAttribute('aria-expanded') === 'true';
}

function setExpanded(node: TreeNode, shouldExpand: boolean): void {
  setAttribute(node.target, 'aria-expanded', node.group ? String(shouldExpand) : null);
}

function keepOneSelected(nodes: TreeNode[]): void {
  const [, ...rest] = nodes.filter((node) => node.target.getAttribute('aria-selected') === 'true');
  for (const node of rest) setAttribute(node.target, 'aria-selected', 'false');
}

function getSelectedValues(nodes: TreeNode[]): string[] {
  return nodes.filter((node) => node.target.getAttribute('aria-selected') === 'true').map(getValue);
}

/** The node's value: its `data-value`, else the text of its row. */
function getValue(node: TreeNode): string {
  return node.item.dataset.value ?? getLabel(node);
}

function getLabel(node: TreeNode): string {
  const row = getRow(node);
  return row ? getAccessibleName(row, 'text') : '';
}

function getRow(node: TreeNode): HTMLElement | null {
  return node.link ?? node.item.querySelector<HTMLElement>(`:scope > ${ROW}`);
}

function findNodeOfRow(parts: TreeParts, row: Element | null): TreeNode | null {
  if (!row) return null;
  return parts.nodes.find((node) => getRow(node) === row) ?? null;
}

function parseValues(value: string, mode: TreeSelectionMode): string[] {
  if (mode === 'multiple') return parseJsonList(value) ?? [];
  return value === '' ? [] : [value];
}

function parseJsonList(value: string): string[] | null {
  try {
    const parsed: unknown = JSON.parse(value);
    return Array.isArray(parsed) && parsed.every((entry) => typeof entry === 'string') ? parsed : null;
  } catch {
    return null;
  }
}

function getMirroredKey(key: string): string {
  if (key === 'ArrowLeft') return 'ArrowRight';
  if (key === 'ArrowRight') return 'ArrowLeft';
  return key;
}

function syncList(list: HTMLElement, role: string): void {
  setAttribute(list, 'role', role);
}

function syncNode(node: TreeNode): void {
  const { item, link, group } = node;
  if (link) {
    setAttribute(item, 'role', 'none');
    setAttribute(link, 'role', 'treeitem');
    setAttribute(link, TREE_ROW_ATTRIBUTE, '');
    // The group is the link's sibling, not inside it: aria-owns makes it the
    // link's children, as in the APG navigation tree.
    setAttribute(link, 'aria-owns', group ? ensureId(group, 'artui-tree-group') : null);
  } else {
    setAttribute(item, 'role', 'treeitem');
    wrapRow(item);
  }
  if (group) syncList(group, 'group');
  syncToggle(node);
}

// The text of an item and its nested list share the `<li>`, so the `<li>`'s
// box holds the whole branch. A row element around the text gives the row
// its own box, for the focus ring, the selected background and clicks.
function wrapRow(item: HTMLLIElement): void {
  if (item.querySelector(`:scope > ${ROW}`)) return;
  const row = document.createElement('span');
  row.setAttribute(TREE_ROW_ATTRIBUTE, '');
  const content = Array.from(item.childNodes).filter(
    (child) => !(child instanceof Element && child.matches(LIST)),
  );
  row.append(...content);
  item.prepend(row);
}

function syncToggle(node: TreeNode): void {
  const row = getRow(node);
  if (!row) return;
  const toggle = row.querySelector(`:scope > ${TOGGLE}`);
  if (node.group && !toggle) {
    const created = document.createElement('span');
    created.setAttribute(TREE_TOGGLE_ATTRIBUTE, '');
    created.setAttribute('aria-hidden', 'true');
    row.prepend(created);
  } else if (!node.group && toggle) {
    toggle.remove();
  }
}

function getListProblem(host: HTMLElement, parts: TreeParts): Problem | null {
  const { list } = parts;
  if (!list) {
    return {
      wcag: WCAG_INFO_AND_RELATIONSHIPS,
      message: 'It has no list. Put a <ul> directly inside <artui-tree>, with an <li> per item and a nested <ul> inside each parent <li>.',
    };
  }
  if (host.querySelectorAll(':scope > :is(ul, ol)').length > 1) {
    return {
      wcag: WCAG_INFO_AND_RELATIONSHIPS,
      message: 'It holds more than one list. Put every top-level item in one <ul>.',
    };
  }
  const nameProblem = getNameProblem(list, { subject: 'The tree', shouldRejectConflicts: true });
  if (nameProblem) return nameProblem;
  return getListChildrenProblem(list) ?? getEmptyProblem(parts);
}

function getEmptyProblem({ nodes }: TreeParts): Problem | null {
  if (nodes.length > 0) return null;
  return { wcag: WCAG_INFO_AND_RELATIONSHIPS, message: 'The tree has no items. Put an <li> in the <ul> for each item.' };
}

function getListChildrenProblem(list: HTMLElement): Problem | null {
  const lists = [list, ...list.querySelectorAll<HTMLElement>(`li > :is(${LIST})`)];
  for (const current of lists) {
    const stray = Array.from(current.children).find((child) => child.localName !== 'li');
    if (!stray) continue;
    if (stray.matches(LIST)) {
      return {
        wcag: WCAG_INFO_AND_RELATIONSHIPS,
        message: `A nested <${stray.localName}> sits outside an <li>. Put it inside the <li> of its parent item, after the parent's text.`,
      };
    }
    return {
      wcag: WCAG_INFO_AND_RELATIONSHIPS,
      message: `A <${stray.localName}> sits directly in a list of the tree. A list holds only <li> items: move it into an <li>.`,
    };
  }
  return null;
}

function getNodesProblem(parts: TreeParts, mode: TreeSelectionMode): Problem | null {
  for (const node of parts.nodes) {
    const problem = getNodeProblem(node, mode);
    if (problem) return problem;
  }
  return null;
}

function getNodeProblem(node: TreeNode, mode: TreeSelectionMode): Problem | null {
  const { item, link } = node;
  const label = describe(node);
  if (item.querySelectorAll(`:scope > :is(${LIST})`).length > 1) {
    return {
      wcag: WCAG_INFO_AND_RELATIONSHIPS,
      message: `Item ${label} holds more than one nested list. Put all its children in one <ul>.`,
    };
  }

  const controls = getOwnControls(node);
  const stray = controls.find((control) => control !== link);
  if (stray) {
    const what = stray.localName === 'a' ? 'a second link' : `a <${stray.localName}>`;
    return {
      wcag: WCAG_KEYBOARD,
      message: `Item ${label} holds ${what}. Arrow keys move between items and Tab leaves the tree, so keyboard users cannot reach it. Move it out of the tree; an item may be one link and nothing else.`,
    };
  }

  if (link) {
    const isLinkAlone = Array.from(item.childNodes).every(
      (child) => child === link || child === node.group || (child.nodeType === Node.TEXT_NODE && child.textContent?.trim() === ''),
    );
    if (!isLinkAlone) {
      return {
        wcag: WCAG_NAME_ROLE_VALUE,
        message: `Item ${label} has content beside its link. The link is the item: put all its text inside the <a>.`,
      };
    }
    if (mode !== 'none') {
      return {
        wcag: WCAG_NAME_ROLE_VALUE,
        message: `Item ${label} is a link in a tree with selection-mode="${mode}". A link goes somewhere and is never selected: remove selection-mode, and mark the current page with aria-current="page".`,
      };
    }
  }

  const nameElement = link ?? item;
  if (nameElement.hasAttribute('aria-label') || nameElement.hasAttribute('aria-labelledby')) {
    return getNameProblem(nameElement, { subject: `Item ${label}`, shouldRejectConflicts: true });
  }
  if (isPlaceholderText(getLabel(node))) {
    return {
      wcag: WCAG_NAME_ROLE_VALUE,
      message: `Item ${label} has no text. Write what the item is, such as a file name, before its nested list.`,
    };
  }
  return null;
}

/** The link and any other interactive element in the item's own content, not in its children. */
function getOwnControls(node: TreeNode): Element[] {
  const { item, group, link } = node;
  const others = Array.from(item.querySelectorAll(INTERACTIVE)).filter(
    (control) => control !== link && !group?.contains(control),
  );
  return link ? [link, ...others] : others;
}

function getValuesProblem(parts: TreeParts, mode: TreeSelectionMode): Problem | null {
  // Parents report their value when they open and close; in a tree that
  // selects, every item reports it. Two with one value can't be told apart.
  const counted = parts.nodes.filter((node) => node.group || (mode !== 'none' && !node.link));
  const seen = new Set<string>();
  for (const node of counted) {
    const value = getValue(node);
    if (seen.has(value)) {
      return { message: `Two items have the value "${value}". Give each a unique data-value on its <li>.` };
    }
    seen.add(value);
  }
  return null;
}

// A tree of links is usually site navigation, which a nested list of links
// does with less: no arrow keys to learn, and every link in the Tab order.
function getNavigationWarning(host: HTMLElement, parts: TreeParts): Problem | null {
  const isAllLinks = parts.nodes.length > 0 && parts.nodes.every((node) => node.link);
  if (!isAllLinks || host.closest('nav') === null) return null;
  return {
    message:
      'Every item is a link and the tree sits in a <nav>. For site navigation, consider <artui-nav> or a nested list of links with disclosure buttons: a tree adds arrow keys that most visitors do not expect.',
  };
}

function describe(node: TreeNode): string {
  const label = getLabel(node);
  return label === '' ? `with value "${node.item.dataset.value ?? ''}"` : `"${label}"`;
}

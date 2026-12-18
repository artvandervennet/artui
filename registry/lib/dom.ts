/**
 * The DOM reads and writes the artui elements share: ids, attributes, text,
 * new nodes and the events a form control fires.
 */

let idCounter = 0;
const templates = new Map<string, HTMLTemplateElement>();

/** Returns the element's id, giving it a generated one first when it has none. */
export function ensureId(element: Element, prefix: string): string {
  if (!element.id) {
    idCounter += 1;
    element.id = `${prefix}-${idCounter}`;
  }
  return element.id;
}

/**
 * Sets, or with `null`/`false` removes, an attribute. Skips the write when
 * nothing changes, so it never produces a mutation record for a no-op.
 */
export function setAttribute(
  element: Element,
  name: string,
  value: string | boolean | null,
): void {
  if (value === null || value === false) {
    if (element.hasAttribute(name)) element.removeAttribute(name);
    return;
  }
  const text = value === true ? '' : value;
  if (element.getAttribute(name) !== text) element.setAttribute(name, text);
}

/** Reads a numeric attribute, falling back when it is absent or not a number. */
export function getNumberAttribute(element: Element, name: string, fallback: number): number {
  const raw = element.getAttribute(name);
  if (raw === null || raw.trim() === '') return fallback;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : fallback;
}

/** True unless the attribute is absent or literally "false". */
export function isAttributeOn(element: Element, name: string): boolean {
  return element.hasAttribute(name) && element.getAttribute(name) !== 'false';
}

/** Reads a space-separated attribute as a list of tokens; empty when the attribute is absent. */
export function getTokenList(element: Element, name: string): string[] {
  return (element.getAttribute(name) ?? '').split(/\s+/).filter(Boolean);
}

/** Sets the text of `element`, skipping the write when the text is already that. */
export function setText(element: Element, text: string): void {
  if (element.textContent !== text) element.textContent = text;
}

/** Creates an HTML element with these attributes and, when given, this text. */
export function createElement<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attributes: Readonly<Record<string, string>> = {},
  text?: string,
): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
  if (text !== undefined) element.textContent = text;
  return element;
}

/**
 * Returns a new copy of the nodes `markup` describes, parsing each markup
 * string once. Pass constant markup only; text from outside goes in through
 * `setText` or `createElement`, never through markup.
 */
export function cloneTemplate(markup: string): DocumentFragment {
  let template = templates.get(markup);
  if (!template) {
    template = document.createElement('template');
    template.innerHTML = markup;
    templates.set(markup, template);
  }
  return template.content.cloneNode(true) as DocumentFragment;
}

/** Fires `input` and `change` on a form control, as an edit by the user does. */
export function dispatchInputAndChange(control: Element): void {
  control.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
  control.dispatchEvent(new Event('change', { bubbles: true }));
}

/**
 * Reads a React or Vue sample without a parser: which names it uses, which it defines, which
 * components it renders and what it imports. Built to be conservative: a sample it cannot follow
 * is `isUnsure`, and the caller then offers no button.
 */

export interface SampleNames {
  /** Identifiers read as values or types somewhere in the code. */
  used: Set<string>;
  /** Identifiers the sample declares: variables, functions, parameters, imports. */
  declared: Set<string>;
  /** Capitalised tag names, the part before the first dot (`Table` for `<Table.Row>`). */
  componentTags: Set<string>;
  /** Module specifiers of its imports. */
  imports: string[];
  isUnsure: boolean;
}

export interface ReactSample extends SampleNames {
  /** The first exported component, `default` for a nameless default export, or null. */
  exportedComponent: string | null;
  /** The exported component takes props, which nothing would pass it. */
  hasProps: boolean;
  /** For a sample without exports: the statements before the JSX, and the JSX. */
  statements: string;
  markup: string;
}

export interface VueSample extends SampleNames {
  hasScriptSetup: boolean;
  /** The sample is template markup without the <template> around it. */
  isBareTemplate: boolean;
}

const KEYWORDS = new Set(
  'abstract as async await break case catch class const continue declare default delete do else enum export extends false finally for from function if import in infer instanceof interface is keyof let new null of private protected public readonly return satisfies static super switch this throw true try type typeof undefined unique var void while yield'.split(
    ' ',
  ),
);

export function analyzeReact(code: string): ReactSample {
  const exported = findExportedComponent(code);
  const names = createNames();
  collectImports(code, names);
  if (exported) {
    new Scanner(code, names, true).scanCode(null);
    return {
      ...names,
      exportedComponent: exported,
      hasProps: hasExportedProps(code),
      statements: '',
      markup: '',
    };
  }

  // The JSX starts at the first line that opens a tag or an expression at the left margin.
  const start = code.search(/^[<{]/m);
  const statements = start === -1 ? code : code.slice(0, start);
  const markup = start === -1 ? '' : code.slice(start);
  if (markup.trim() === '') names.isUnsure = true;
  new Scanner(statements, names, true).scanCode(null);
  new Scanner(markup, names, true).scanChildren(null);
  return {
    ...names,
    exportedComponent: null,
    hasProps: false,
    statements: statements.trim(),
    markup: markup.trim(),
  };
}

export function analyzeVue(code: string): VueSample {
  const names = createNames();
  const scripts = [...code.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)];
  const setup = scripts.find(([, attributes]) => /\bsetup\b/.test(attributes ?? ''));
  // A plain <script> (Options API, or next to <script setup>) declares names this reader misses.
  if (scripts.length !== (setup ? 1 : 0)) names.isUnsure = true;

  if (setup?.[2]) {
    collectImports(setup[2], names);
    new Scanner(setup[2], names, false).scanCode(null);
    // The script's own reads are not the template's; only what it declares matters here.
    names.used.clear();
  }

  // A sample without <template> or <script> is the template's content on its own.
  const isBareTemplate = scripts.length === 0 && !/^\s*<template[\s>]/.test(code);
  const open = code.search(/<template\s*>/);
  const close = code.lastIndexOf('</template>');
  if (isBareTemplate) {
    scanVueTemplate(code, names);
  } else if (open === -1 || close < open) {
    names.isUnsure = true;
  } else {
    scanVueTemplate(code.slice(code.indexOf('>', open) + 1, close), names);
  }
  return { ...names, hasScriptSetup: Boolean(setup), isBareTemplate };
}

/** The inline scripts of an HTML sample, read together. */
export function analyzeHtmlScripts(code: string): SampleNames {
  const names = createNames();
  for (const [, script] of code.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)) {
    collectImports(script ?? '', names);
    new Scanner(script ?? '', names, false).scanCode(null);
  }
  return names;
}

function createNames(): SampleNames {
  return {
    used: new Set(),
    declared: new Set(),
    componentTags: new Set(),
    imports: [],
    isUnsure: false,
  };
}

function hasExportedProps(code: string): boolean {
  const match = code.match(
    /^export\s+(?:default\s+)?(?:async\s+)?(?:function\s*[\w$]*\s*\(|const\s+[A-Z][\w$]*\s*=\s*\()\s*(\S)/m,
  );
  return match?.[1] !== undefined && match[1] !== ')';
}

function findExportedComponent(code: string): string | null {
  const match = code.match(
    /^export\s+(default\s+)?(?:async\s+)?(?:function\s*([A-Z][\w$]*)?|const\s+([A-Z][\w$]*))/m,
  );
  if (!match) return null;
  return match[1] ? 'default' : (match[2] ?? match[3] ?? null);
}

function collectImports(code: string, names: SampleNames): void {
  for (const [, clause, source] of code.matchAll(
    /^\s*import\s+(?:([^'"]*?)\s+from\s+)?['"]([^'"]+)['"]/gm,
  )) {
    if (source) names.imports.push(source);
    if (!clause || clause.startsWith('type ')) continue;
    for (const name of clause.replace(/[{}]/g, ',').split(',')) {
      const local = name
        .trim()
        .split(/\s+as\s+/)
        .at(-1)
        ?.replace(/^type\s+/, '');
      if (local && /^[A-Za-z_$][\w$]*$/.test(local)) names.declared.add(local);
    }
  }
}

function scanVueTemplate(template: string, names: SampleNames): void {
  const scanExpression = (expression: string) =>
    new Scanner(expression, names, false).scanCode(null);
  const declareAll = (pattern: string) => {
    for (const [name] of pattern.matchAll(/[A-Za-z_$][\w$]*/g)) names.declared.add(name);
  };

  for (const [, inner] of template.matchAll(/\{\{([\s\S]*?)\}\}/g)) scanExpression(inner ?? '');

  let position = 0;
  while (position < template.length) {
    const open = template.indexOf('<', position);
    if (open === -1) break;
    if (template.startsWith('<!--', open)) {
      position = template.indexOf('-->', open) + 3;
      if (position < 3) break;
      continue;
    }
    const tagMatch = template.slice(open + 1).match(/^[A-Za-z][\w.-]*/);
    if (!tagMatch) {
      position = open + 1;
      continue;
    }
    const tag = tagMatch[0];
    if (/^[A-Z]/.test(tag)) names.componentTags.add(tag.split('.')[0] ?? tag);
    else if (tag.includes('-') && !tag.startsWith('artui-')) {
      names.componentTags.add(
        tag.replace(/(^|-)([a-z0-9])/g, (_m, _d, c: string) => c.toUpperCase()),
      );
    }

    let cursor = open + 1 + tag.length;
    while (cursor < template.length) {
      const rest = template.slice(cursor);
      const space = rest.match(/^\s+/);
      if (space) {
        cursor += space[0].length;
        continue;
      }
      if (rest.startsWith('/>') || rest.startsWith('>')) {
        cursor += rest.startsWith('>') ? 1 : 2;
        break;
      }
      const attribute = rest.match(/^([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/);
      if (!attribute) {
        names.isUnsure = true;
        cursor += 1;
        continue;
      }
      cursor += attribute[0].length;
      const name = attribute[1] ?? '';
      const value = attribute[2] ?? attribute[3] ?? attribute[4];
      if (value === undefined) continue;
      if (name === 'v-for') {
        const parts = value.match(/^\s*(.+?)\s+(?:in|of)\s+(.+)$/);
        if (!parts) names.isUnsure = true;
        else {
          declareAll(parts[1] ?? '');
          scanExpression(parts[2] ?? '');
        }
      } else if (name.startsWith('#') || name.startsWith('v-slot')) {
        declareAll(value);
      } else if (/^(:|@|v-)/.test(name)) {
        scanExpression(value);
      }
    }
    position = cursor;
  }
}

const OPERAND_BEFORE = new Set([
  '',
  '(',
  '[',
  '{',
  ',',
  '=',
  '?',
  ':',
  '&&',
  '||',
  '??',
  '!',
  '=>',
  'return',
]);

interface Token {
  value: string;
  isIdentifier: boolean;
}

/** Walks code (and, for React, JSX in it) and records names; no scopes, by design. */
class Scanner {
  private position = 0;
  private tokens: Token[] = [];
  private groups: { opener: string; start: number; isDeclaration: boolean }[] = [];
  private lastGroupStart = -1;
  private readonly source: string;
  private readonly names: SampleNames;
  private readonly hasJsx: boolean;

  constructor(source: string, names: SampleNames, hasJsx: boolean) {
    this.source = source;
    this.names = names;
    this.hasJsx = hasJsx;
  }

  /** Scans until the closing brace of the current expression, or the end with `null`. */
  scanCode(closer: '}' | null): void {
    const depth = this.groups.length;
    const source = this.source;
    while (this.position < source.length) {
      const char = source[this.position] ?? '';
      const rest = source.slice(this.position);

      if (/\s/.test(char)) {
        this.position += 1;
      } else if (rest.startsWith('//')) {
        const end = source.indexOf('\n', this.position);
        this.position = end === -1 ? source.length : end;
      } else if (rest.startsWith('/*')) {
        const end = source.indexOf('*/', this.position + 2);
        this.position = end === -1 ? source.length : end + 2;
      } else if (char === '"' || char === "'") {
        this.skipString(char);
        this.push('"', false);
      } else if (char === '`') {
        this.skipTemplate();
        this.push('"', false);
      } else if (/[0-9]/.test(char)) {
        this.position += rest.match(/^[0-9][\w.]*/)?.[0].length ?? 1;
        this.push('0', false);
      } else if (/[A-Za-z_$]/.test(char)) {
        const word = rest.match(/^[A-Za-z_$][\w$]*/)?.[0] ?? char;
        this.position += word.length;
        this.readWord(word);
      } else if (
        char === '<' &&
        this.hasJsx &&
        OPERAND_BEFORE.has(this.last()) &&
        /^<[A-Za-z>]/.test(rest)
      ) {
        this.scanElement();
        this.push('0', false);
      } else if (char === '(' || char === '[' || char === '{') {
        this.openGroup(char);
        this.position += 1;
      } else if (char === ')' || char === ']' || char === '}') {
        if (char === '}' && closer === '}' && this.groups.length === depth) {
          this.position += 1;
          return;
        }
        this.closeGroup();
        this.position += 1;
        this.push(char, false);
      } else {
        const operator =
          rest.match(/^(=>|\.\.\.|\?\.|&&|\|\||\?\?|[=!]==?|[<>]=?|\+\+|--)/)?.[0] ?? char;
        this.position += operator.length;
        if (operator === '=>') this.declareParameters();
        this.push(operator, false);
      }
    }
    if (closer) this.names.isUnsure = true;
  }

  /** Scans JSX children until `</closingTag>`, or the end with `null`. */
  scanChildren(closingTag: string | null): void {
    const source = this.source;
    while (this.position < source.length) {
      const rest = source.slice(this.position);
      if (rest.startsWith('</')) {
        const end = source.indexOf('>', this.position);
        if (closingTag === null || end === -1) this.names.isUnsure = true;
        this.position = end === -1 ? source.length : end + 1;
        return;
      }
      if (/^<[A-Za-z>]/.test(rest)) {
        this.scanElement();
      } else if (rest.startsWith('{')) {
        this.position += 1;
        this.scanNested();
      } else {
        this.position += 1;
      }
    }
    if (closingTag !== null) this.names.isUnsure = true;
  }

  private scanElement(): void {
    const source = this.source;
    this.position += 1;
    const tag = source.slice(this.position).match(/^[A-Za-z_$][\w$.:-]*/)?.[0] ?? '';
    this.position += tag.length;
    if (/^[A-Z]/.test(tag)) this.names.componentTags.add(tag.split('.')[0] ?? tag);

    while (this.position < source.length) {
      const rest = source.slice(this.position);
      const space = rest.match(/^\s+/);
      if (space) {
        this.position += space[0].length;
      } else if (rest.startsWith('/>')) {
        this.position += 2;
        return;
      } else if (rest.startsWith('>')) {
        this.position += 1;
        this.scanChildren(tag);
        return;
      } else if (rest.startsWith('{')) {
        this.position += 1;
        this.scanNested();
      } else {
        const name = rest.match(/^[^\s=/>{]+/)?.[0];
        if (!name) {
          this.names.isUnsure = true;
          this.position += 1;
          continue;
        }
        this.position += name.length;
        const value = source.slice(this.position).match(/^\s*=\s*/);
        if (!value) continue;
        this.position += value[0].length;
        const quote = source[this.position];
        if (quote === '"' || quote === "'") this.skipString(quote);
        else if (quote === '{') {
          this.position += 1;
          this.scanNested();
        } else this.names.isUnsure = true;
      }
    }
    this.names.isUnsure = true;
  }

  // An expression inside JSX gets its own token history, so `(`…`)` groups do not cross it.
  private scanNested(): void {
    const nested = new Scanner(this.source, this.names, this.hasJsx);
    nested.position = this.position;
    nested.scanCode('}');
    this.position = nested.position;
  }

  private readWord(word: string): void {
    const previous = this.last();
    const next = this.source.slice(this.position).match(/^\s*(\S)/)?.[1];
    const isProperty = previous === '.' || previous === '?.';
    const isKey = next === ':' && (previous === '{' || previous === ',') && this.openerIs('{');
    if (KEYWORDS.has(word)) {
      this.push(word, false);
      return;
    }
    if (
      previous === 'const' ||
      previous === 'let' ||
      previous === 'var' ||
      previous === 'function' ||
      previous === 'class' ||
      previous === 'interface' ||
      previous === 'type' ||
      previous === 'enum'
    ) {
      this.names.declared.add(word);
    } else if (!isProperty && !isKey) {
      this.names.used.add(word);
    }
    this.push(word, !isProperty && !isKey);
  }

  private openGroup(opener: string): void {
    const previous = this.last();
    const beforePrevious = this.tokens.at(-2)?.value;
    const isDeclaration =
      ((opener === '[' || opener === '{') &&
        (previous === 'const' || previous === 'let' || previous === 'var')) ||
      (opener === '(' &&
        (previous === 'function' || previous === 'catch' || beforePrevious === 'function'));
    this.groups.push({ opener, start: this.tokens.length, isDeclaration });
    this.push(opener, false);
  }

  private closeGroup(): void {
    const group = this.groups.pop();
    if (!group) {
      this.names.isUnsure = true;
      return;
    }
    if (group.isDeclaration) this.declareTokens(group.start);
    this.lastGroupStart = group.start;
  }

  private declareParameters(): void {
    const last = this.tokens.at(-1);
    if (last?.isIdentifier) this.declareToken(last);
    else if (last?.value === ')' && this.lastGroupStart >= 0)
      this.declareTokens(this.lastGroupStart);
  }

  private declareTokens(start: number): void {
    for (const token of this.tokens.slice(start)) {
      if (token.isIdentifier) this.declareToken(token);
    }
  }

  private declareToken(token: Token): void {
    this.names.declared.add(token.value);
  }

  private openerIs(opener: string): boolean {
    return this.groups.at(-1)?.opener === opener;
  }

  private last(): string {
    return this.tokens.at(-1)?.value ?? '';
  }

  private push(value: string, isIdentifier: boolean): void {
    this.tokens.push({ value, isIdentifier });
  }

  private skipString(quote: string): void {
    this.position += 1;
    while (this.position < this.source.length && this.source[this.position] !== quote) {
      this.position += this.source[this.position] === '\\' ? 2 : 1;
    }
    this.position += 1;
  }

  private skipTemplate(): void {
    this.position += 1;
    while (this.position < this.source.length && this.source[this.position] !== '`') {
      if (this.source.startsWith('${', this.position)) {
        this.position += 2;
        this.scanNested();
      } else {
        this.position += this.source[this.position] === '\\' ? 2 : 1;
      }
    }
    this.position += 1;
  }
}

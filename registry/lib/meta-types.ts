/**
 * Shape that every component's meta.ts must satisfy.
 *
 * This is the source-of-truth for `registry.json`. The build script reads
 * each meta file, walks the component's source files, and emits the entries
 * the CLI and MCP server consume.
 */

/**
 * A prop of the React and Vue layers, or an attribute of the element. A prop of
 * a sub-component carries its part's key: `Control.children`.
 */
export interface PropDoc {
  /** React's name, or the attribute name. */
  name: string;
  /** TypeScript type as a string, for display. */
  type: string;
  required: boolean;
  /** Default value as source code, if any. */
  defaultValue?: string;
  /** One short sentence. */
  description: string;
  /** Exactly one prop of each `oneOf` group must be passed; its members share the name. */
  oneOf?: string;
  /**
   * The use it applies to, shown as a badge: "multiple only", "without text". On a required
   * prop it means required only then.
   */
  when?: string;
  /** Vue's name where it is not React's in kebab-case: "v-model", "@close", "default slot". */
  vue?: string;
  /** Vue's type where it differs. */
  vueType?: string;
  /** A prop only one of the two layers has. */
  only?: 'react' | 'vue';
}

/**
 * A component of the React and Vue layers, or a value their code passes
 * around (an options object). Listed in nesting order, root first.
 */
export interface PartDoc {
  /** Prefix of its props in `props`. The root part's key is the component's name. */
  key: string;
  /** How React code writes it: "Select.Control", "DialogTrigger". */
  react: string;
  /** How Vue code writes it, or `null` when Vue has no such part. */
  vue: string | null;
  /** Keys of the parts it goes in; any other text is shown as written. */
  in?: string[];
  /** The mode it applies in, shown as a badge. */
  when?: string;
  /** One short sentence. */
  description?: string;
  /** `object` for a value, such as the options of a function. Default `component`. */
  kind?: 'component' | 'object';
  /** Also shown for HTML, Svelte and Angular, whose code uses it too. */
  isShared?: boolean;
}

/** Something the author writes inside or around the element in HTML, Svelte and Angular. */
export interface MarkupDoc {
  /** As written: "<select>", "[data-artui-hint]". */
  element: string;
  /** Where it goes: "direct child", "in <select>". */
  placement: string;
  required: boolean;
  /** Attributes or content it must have: "value", "text". */
  needs?: string[];
  /** It must have exactly one of these. */
  needsOneOf?: string[];
  /** The mode it applies in, shown as a badge. */
  when?: string;
  /** One short sentence. */
  description: string;
}

/** The custom element, as HTML, Svelte and Angular write it. */
export interface ElementDoc {
  /** "artui-select". */
  tag: string;
  attributes: PropDoc[];
  markup: MarkupDoc[];
}

export interface AccessibilityNote {
  /** WCAG criterion this addresses (e.g. "1.1.1"). */
  wcag: string;
  /** Plain-language description of what the component does to satisfy it. */
  description: string;
}

export interface ComponentExample {
  name: string;
  description: string;
  code: string;
}

export type ComponentStatus = 'stable' | 'beta' | 'experimental';

/** Frameworks a component can ship an extra layer for. `html` means none. */
export type Framework = 'react' | 'vue' | 'svelte' | 'angular' | 'html';

/** Files copied only into projects that use one framework. */
export interface FrameworkLayer {
  /** Files relative to the component dir, inside the layer's folder: `react/accordion.tsx`. */
  files: string[];
  /** `lib/*` and `hooks/*` files only this layer needs. */
  registryDependencies?: string[];
}

export interface ComponentMeta {
  name: string;
  description: string;
  status: ComponentStatus;
  /** Files (relative to the component dir) to copy when the CLI runs `artui add <name>`. */
  files: string[];
  /** Extra files per framework, on top of `files`. */
  frameworks?: Partial<Record<Framework, FrameworkLayer>>;
  /** npm peer dependencies needed in the consumer project. */
  dependencies?: Record<string, string>;
  /** Other registry components this one depends on (e.g. Modal pulls in focus-trap). */
  registryDependencies?: string[];
  props: PropDoc[];
  /** The parts, when there is more than the root. Without it the root is the only part. */
  parts?: PartDoc[];
  /** The element's attributes and the markup it needs, for the API tab. */
  element?: ElementDoc;
  accessibility: AccessibilityNote[];
  examples: ComponentExample[];
  /** Other components a user might also want. */
  related?: string[];
  /** Anti-patterns surfaced in the docs do/don'ts section. */
  donts?: { code: string; reason: string }[];
}

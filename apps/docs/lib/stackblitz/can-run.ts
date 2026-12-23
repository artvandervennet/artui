import type { Framework } from '../framework';
import { analyzeHtmlScripts, analyzeReact, analyzeVue, type SampleNames } from './analyze-sample';
import type { KnownNames } from './collect-components';
import { pickSource, type SampleBlock, selectBlocks } from './sample';

/** Why an example's code cannot run in StackBlitz as it is. */
export type Refusal =
  | 'no-code'
  | 'several-blocks'
  | 'placeholder'
  | 'unknown-import'
  | 'undefined-name'
  | 'needs-props'
  | 'not-plain'
  | 'unreadable';

export const REFUSAL_LABELS: Record<Refusal, string> = {
  'no-code': 'no code block for the framework',
  'several-blocks': 'more than one code block',
  placeholder: 'code left out with an ellipsis',
  'unknown-import': 'imports a package the project does not have',
  'undefined-name': 'uses a name it does not define',
  'needs-props': 'its component needs props nothing passes it',
  'not-plain': 'HTML that does not work pasted into this framework: it needs its own block',
  unreadable: 'code this check cannot follow',
};

const ALLOWED_IMPORTS: Record<'html' | 'react' | 'vue', RegExp> = {
  html: /^(lucide|@\/components\/ui\/.+)$/,
  react: /^(react|react-dom|react-dom\/client|lucide-react|@\/components\/ui\/.+)$/,
  vue: /^(vue|@lucide\/vue|@\/components\/ui\/.+)$/,
};

const REACT_HOOKS = [
  'useCallback',
  'useDeferredValue',
  'useEffect',
  'useId',
  'useLayoutEffect',
  'useMemo',
  'useReducer',
  'useRef',
  'useState',
  'useTransition',
];

const SHARED_GLOBALS =
  'Array BigInt Boolean Date Error Infinity Intl JSON Map Math NaN Number Object Promise RegExp Set String Symbol console decodeURI decodeURIComponent encodeURI encodeURIComponent isFinite isNaN parseFloat parseInt'.split(
    ' ',
  );

// Vue templates only see this list and the component's own names: no window, no document.
const VUE_TEMPLATE_GLOBALS = new Set([...SHARED_GLOBALS, '$event', '$attrs', '$slots', '$refs']);

const BROWSER_GLOBALS = new Set([
  ...SHARED_GLOBALS,
  ...'CustomEvent Event FormData Partial Pick Omit ReadonlyArray Record URL URLSearchParams alert any boolean clearInterval clearTimeout crypto document fetch globalThis history location navigator never null number object requestAnimationFrame setInterval setTimeout string structuredClone unknown void window'.split(
    ' ',
  ),
]);

const REACT_GLOBALS = new Set([...BROWSER_GLOBALS, ...REACT_HOOKS]);

/**
 * Checks the block the page shows for the framework: pasted into a project, it must run as it
 * is. Svelte and Angular code is not read for names: their build is the check.
 */
export function getRefusal(
  framework: Framework,
  blocks: readonly SampleBlock[],
  known: KnownNames,
): Refusal | null {
  const source = pickSource(blocks, framework);
  if (!source) return selectBlocks(blocks, framework).length === 0 ? 'no-code' : 'several-blocks';
  const { code } = source;
  if (hasPlaceholder(code)) return 'placeholder';
  if (framework === 'svelte' || framework === 'angular') {
    const isOwn = source.frameworks?.length === 1;
    return isOwn || isPlainMarkup(code, framework) ? null : 'not-plain';
  }

  if (framework === 'html') {
    const scripts = analyzeHtmlScripts(code);
    return (
      checkImports(scripts, ALLOWED_IMPORTS.html) ??
      checkNames(scripts, (name) => BROWSER_GLOBALS.has(name) || isDomType(name))
    );
  }

  if (framework === 'react') {
    const sample = analyzeReact(code);
    const importRefusal = checkImports(sample, ALLOWED_IMPORTS.react);
    if (importRefusal) return importRefusal;
    if (sample.hasProps) return 'needs-props';
    const knownNames = new Set(known.react);
    return checkNames(
      sample,
      (name) => REACT_GLOBALS.has(name) || isDomType(name) || knownNames.has(name),
    );
  }

  const sample = analyzeVue(code);
  const importRefusal = checkImports(sample, ALLOWED_IMPORTS.vue);
  if (importRefusal) return importRefusal;
  const knownNames = new Set(known.vue);
  return checkNames(sample, (name) => VUE_TEMPLATE_GLOBALS.has(name) || knownNames.has(name));
}

/**
 * `…` or `...` standing for code left out. An ellipsis right after a word is part of the text
 * ("Loading…"), and `...` right before a name, bracket or brace is a spread.
 */
export function hasPlaceholder(code: string): boolean {
  return /(^|[^\p{L}\p{N}])…/u.test(code) || /\.\.\.(?![\p{L}_$[({])/u.test(code);
}

/**
 * HTML shared with Svelte or Angular must mean the same there. A script in a template does not
 * run, and Svelte reads braces as an expression and an `on…` attribute as a handler.
 */
function isPlainMarkup(code: string, framework: 'svelte' | 'angular'): boolean {
  if (/<script\b/i.test(code)) return false;
  if (framework === 'angular') return true;
  const markup = code.replace(/<style\b[\s\S]*?<\/style>/gi, '');
  return !/[{}]/.test(markup) && !/\son[\w-]+=/.test(markup);
}

function checkImports(sample: SampleNames, allowed: RegExp): Refusal | null {
  if (sample.isUnsure) return 'unreadable';
  return sample.imports.every((source) => allowed.test(source)) ? null : 'unknown-import';
}

function checkNames(sample: SampleNames, isAvailable: (name: string) => boolean): Refusal | null {
  const names = [...sample.used, ...sample.componentTags];
  return names.every((name) => sample.declared.has(name) || isAvailable(name))
    ? null
    : 'undefined-name';
}

function isDomType(name: string): boolean {
  return /^(HTML|SVG)\w*Element$|Event$/.test(name);
}

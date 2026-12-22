import type { Framework } from '../framework';
import { analyzeHtmlScripts, analyzeReact, analyzeVue, type SampleNames } from './analyze-sample';
import type { KnownNames } from './collect-components';
import { isRunnableFramework, type SampleBlock, selectBlocks } from './sample';

/** Why an example gets no "Open in StackBlitz" button. */
export type Refusal =
  | 'framework'
  | 'no-code'
  | 'several-blocks'
  | 'placeholder'
  | 'unknown-import'
  | 'undefined-name'
  | 'needs-props'
  | 'unreadable';

export const REFUSAL_LABELS: Record<Refusal, string> = {
  framework: 'framework not supported',
  'no-code': 'no code block for the framework',
  'several-blocks': 'more than one code block',
  placeholder: 'code left out with an ellipsis',
  'unknown-import': 'imports a package the project does not have',
  'undefined-name': 'uses a name it does not define',
  'needs-props': 'its component needs props nothing passes it',
  unreadable: 'code this check cannot follow',
};

const ALLOWED_IMPORTS: Record<'html' | 'react' | 'vue', RegExp> = {
  html: /^@\/components\/ui\//,
  react: /^(react|react-dom|react-dom\/client|@\/components\/ui\/.+)$/,
  vue: /^(vue|@\/components\/ui\/.+)$/,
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

export function getRefusal(
  framework: Framework,
  blocks: readonly SampleBlock[],
  known: KnownNames,
): Refusal | null {
  if (!isRunnableFramework(framework)) return 'framework';
  const own = selectBlocks(blocks, framework);
  if (own.length === 0) return 'no-code';
  if (own.length > 1) return 'several-blocks';
  const code = own[0]?.code ?? '';
  if (hasPlaceholder(code)) return 'placeholder';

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

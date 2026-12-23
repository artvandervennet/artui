import { rewriteRegistryImports, routeRegistryFile } from './route-registry-file';
import type { Registry, RegistryComponent, RunnableFramework } from './sample';

/** A registry file a sample can reach by name, with the component it belongs to. */
interface Entry {
  component: RegistryComponent;
  path: string;
}

/** What a sample can name: tags, `@/` import paths, React exports and Vue files. */
export interface RegistryIndex {
  tags: Map<string, Entry>;
  importPaths: Map<string, Entry>;
  reactExports: Map<string, Entry & { isType: boolean }>;
  vueFiles: Map<string, Entry>;
}

/** The names a sample may use without defining them, per framework; small enough for a page. */
export interface KnownNames {
  react: string[];
  vue: string[];
}

export interface SampleUsage {
  /** The kebab-case name in the page URL, such as `error-summary`. */
  slug: string;
  framework: RunnableFramework;
  code: string;
  /** React exports or Vue component names the sample uses without importing them. */
  names: readonly string[];
}

export function indexRegistry(registry: Registry): RegistryIndex {
  const index: RegistryIndex = {
    tags: new Map(),
    importPaths: new Map(),
    reactExports: new Map(),
    vueFiles: new Map(),
  };
  for (const component of registry.components) {
    for (const file of component.fileContents) {
      if (!file.path.startsWith('components/')) continue;
      const entry = { component, path: file.path };
      const alias = `@/${routeRegistryFile(file.path).slice('src/'.length)}`;
      index.importPaths.set(alias, entry);
      index.importPaths.set(alias.replace(/\.(ts|tsx)$/, ''), entry);

      if (file.framework === undefined) {
        for (const tag of findDefinedTags(file.content, component)) index.tags.set(tag, entry);
      } else if (file.framework === 'react') {
        for (const [name, isType] of findExports(file.content)) {
          index.reactExports.set(name, { ...entry, isType });
        }
      } else if (file.framework === 'vue' && file.path.endsWith('.vue')) {
        index.vueFiles.set(toPascalCase(file.path.split('/').at(-1)?.slice(0, -4) ?? ''), entry);
      }
    }
  }
  return index;
}

export function getKnownNames(index: RegistryIndex): KnownNames {
  return { react: [...index.reactExports.keys()], vue: [...index.vueFiles.keys()] };
}

/** The components a sample needs: the page's own, and every one it uses by tag, import or name. */
export function collectComponents(
  registry: Registry,
  index: RegistryIndex,
  usage: SampleUsage,
): RegistryComponent[] {
  const found = new Set<RegistryComponent>();
  const own = registry.components.find((component) =>
    component.fileContents.some((file) => file.path.startsWith(`components/${usage.slug}/`)),
  );
  if (own) found.add(own);

  for (const [, tag] of usage.code.matchAll(/<(artui-[a-z-]+)/g)) {
    const entry = index.tags.get(tag ?? '');
    if (entry) found.add(entry.component);
  }
  for (const [, path] of usage.code.matchAll(/(?:from|import)\s+['"](@\/[^'"]+)['"]/g)) {
    const entry = index.importPaths.get(path ?? '');
    if (entry) found.add(entry.component);
  }
  for (const name of usage.names) {
    const entry =
      usage.framework === 'react' ? index.reactExports.get(name) : index.vueFiles.get(name);
    if (entry) found.add(entry.component);
  }
  return [...found];
}

/** The project files of these components for `framework`, as the CLI would write them. */
export function collectFiles(
  components: readonly RegistryComponent[],
  framework: RunnableFramework,
): Record<string, string> {
  const files: Record<string, string> = {};
  for (const component of components) {
    for (const file of component.fileContents) {
      if (file.framework !== undefined && file.framework !== framework) continue;
      files[routeRegistryFile(file.path)] = rewriteRegistryImports(file.content, file.path);
    }
  }
  return files;
}

/** The element files that register the `<artui-…>` tags in `code`, as project paths. */
export function findElementFiles(index: RegistryIndex, code: string): string[] {
  const paths = new Set<string>();
  for (const [, tag] of code.matchAll(/<(artui-[a-z-]+)/g)) {
    const entry = index.tags.get(tag ?? '');
    if (entry) paths.add(routeRegistryFile(entry.path));
  }
  return [...paths].sort();
}

function toPascalCase(kebab: string): string {
  return kebab.replace(/(^|-)([a-z0-9])/g, (_match, _dash, letter: string) => letter.toUpperCase());
}

// `defineElement('artui-x', …)`, or `defineElement(X_TAG, …)` with the constant in another file
// of the component, as the toaster does.
function findDefinedTags(content: string, component: RegistryComponent): string[] {
  const tags: string[] = [];
  for (const [, literal, constant] of content.matchAll(
    /defineElement\(\s*(?:'(artui-[a-z-]+)'|([A-Z_]+))/g,
  )) {
    if (literal) {
      tags.push(literal);
      continue;
    }
    for (const file of component.fileContents) {
      const match = file.content.match(new RegExp(`const ${constant} = '(artui-[a-z-]+)'`));
      if (match?.[1]) tags.push(match[1]);
    }
  }
  return tags;
}

function findExports(content: string): Map<string, boolean> {
  const names = new Map<string, boolean>();
  for (const [, keyword, name] of content.matchAll(
    /^export\s+(?:declare\s+)?(?:async\s+)?(function|const|let|class|type|interface|enum)\s+([A-Za-z_$][\w$]*)/gm,
  )) {
    if (name) names.set(name, keyword === 'type' || keyword === 'interface');
  }
  for (const [, typeOnly, list] of content.matchAll(/^export\s+(type\s+)?\{([^}]*)\}/gm)) {
    for (const part of list?.split(',') ?? []) {
      const name = part
        .trim()
        .split(/\s+as\s+/)
        .at(-1)
        ?.replace(/^type\s+/, '');
      if (name) names.set(name, Boolean(typeOnly) || part.trim().startsWith('type '));
    }
  }
  return names;
}

import { readFile } from 'node:fs/promises';
import { isAbsolute, resolve } from 'node:path';

import type { Framework } from './framework.js';
import { suggestName, toKebabCase } from './names.js';

export interface RegistryFile {
  path: string;
  content: string;
  /** Present on files that are only for projects using this framework. */
  framework?: Framework;
}

export interface RegistryComponent {
  name: string;
  description: string;
  status: string;
  files: string[];
  fileContents: RegistryFile[];
  dependencies?: Record<string, string>;
  registryDependencies?: string[];
  props: unknown[];
  accessibility: unknown[];
  examples: unknown[];
  related?: string[];
}

export interface Registry {
  $schema: string;
  version: string;
  generatedAt: string;
  components: RegistryComponent[];
}

/**
 * Rewrites a source that points at `registry.json` to its versioned snapshot
 * sibling at `registry/v<version>/registry.json`. The substitution is purely
 * textual so it works for both URLs and local paths. If `source` doesn't end
 * in `registry.json` we leave it alone — the caller picked a custom layout.
 */
export function resolveRegistryUrl(source: string, version?: string): string {
  if (!version) return source;
  const suffix = 'registry.json';
  if (!source.endsWith(suffix)) return source;
  const base = source.slice(0, -suffix.length);
  return `${base}registry/v${version}/registry.json`;
}

/**
 * Loads `registry.json` from a URL or a local file path.
 * Source order: explicit override → config value → bail out.
 */
export async function loadRegistry(source: string): Promise<Registry> {
  if (/^https?:/i.test(source)) {
    const res = await fetch(source);
    if (!res.ok) {
      throw new Error(`Failed to fetch ${source}: HTTP ${res.status}`);
    }
    return (await res.json()) as Registry;
  }

  const abs = isAbsolute(source) ? source : resolve(process.cwd(), source);
  const raw = await readFile(abs, 'utf8');
  return JSON.parse(raw) as Registry;
}

export function assertVersionMatch(registry: Registry, pinned: string | undefined): void {
  if (!pinned) return;
  if (registry.version !== pinned) {
    throw new Error(
      `Pinned to registry v${pinned} but fetched v${registry.version}. ` +
        `Check the "version" field in components.json or your registry URL.`,
    );
  }
}

export function findComponent(registry: Registry, name: string): RegistryComponent {
  const key = toLookupKey(name);
  const match = registry.components.find((c) => toLookupKey(c.name) === key);
  if (!match) {
    const available = registry.components.map((c) => toKebabCase(c.name));
    const suggestion = suggestName(name, available);
    throw new Error(
      suggestion
        ? `There is no component "${name}". Did you mean "${suggestion}"?`
        : `There is no component "${name}". Available: ${available.join(', ')}`,
    );
  }
  return match;
}

// The registry names components in PascalCase (`DropdownMenu`); the docs and
// the file names use kebab-case (`dropdown-menu`). Both must find it.
function toLookupKey(name: string): string {
  return name.toLowerCase().replaceAll('-', '');
}

/** The files a project on `framework` receives: shared ones plus its own layer. */
export function selectFiles(component: RegistryComponent, framework: Framework): RegistryFile[] {
  return component.fileContents.filter(
    (file) => file.framework === undefined || file.framework === framework,
  );
}

/** The files for several components at once; a file two of them share is listed once. */
export function collectFiles(
  components: readonly RegistryComponent[],
  framework: Framework,
): RegistryFile[] {
  const byPath = new Map<string, RegistryFile>();
  for (const component of components) {
    for (const file of selectFiles(component, framework)) {
      if (!byPath.has(file.path)) byPath.set(file.path, file);
    }
  }
  return [...byPath.values()];
}

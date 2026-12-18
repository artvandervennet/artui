/**
 * Works out, from the source files themselves, what each component's
 * `meta.ts` has to list so `artui add` copies everything the files import.
 */

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';

const REGISTRY_ROOT = resolve(import.meta.dirname, '../..');
const COMPONENTS_DIR = join(REGISTRY_ROOT, 'components');
const IMPORT_PATTERN = /(?:from\s+|import\s+)['"](\.{1,2}\/[^'"]+)['"]/g;
const SOURCE_EXTENSIONS = ['', '.ts', '.tsx'];
const LAYER_EXTENSIONS = ['.tsx', '.vue'];
const LAYER_FOLDERS = ['react', 'vue'];

export interface ShippedFiles {
  files: string[];
  registryDependencies: string[];
  reactFiles: string[];
  reactRegistryDependencies: string[];
  vueFiles: string[];
  vueRegistryDependencies: string[];
}

export function listComponents(): string[] {
  return readdirSync(COMPONENTS_DIR, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name);
}

/**
 * What the sources of `component` require, each list sorted. The folder
 * decides the layer: `react/` is the React layer, `vue/` the Vue layer, and
 * every file at the component root is framework-neutral.
 */
export function getShippedFiles(component: string): ShippedFiles {
  const componentDir = join(COMPONENTS_DIR, component);
  const files = listRootFiles(componentDir).filter((file) => file !== 'meta.ts');
  const reactFiles = listLayerFiles(componentDir, 'react');
  const vueFiles = listLayerFiles(componentDir, 'vue');

  const registryDependencies = getLibDependencies(files.map((file) => join(componentDir, file)));
  const getLayerDependencies = (layerFiles: string[]): string[] =>
    getLibDependencies(layerFiles.map((file) => join(componentDir, file))).filter(
      (dependency) => !registryDependencies.includes(dependency),
    );

  return {
    files,
    registryDependencies,
    reactFiles,
    reactRegistryDependencies: getLayerDependencies(reactFiles),
    vueFiles,
    vueRegistryDependencies: getLayerDependencies(vueFiles),
  };
}

/** React or Vue files at the component root, outside their layer folder. */
export function listStrayLayerFiles(component: string): string[] {
  return listRootFiles(join(COMPONENTS_DIR, component)).filter((file) =>
    LAYER_EXTENSIONS.some((extension) => file.endsWith(extension)),
  );
}

// Any other folder stays in the list, so the meta check fails on it instead
// of skipping the files inside.
function listRootFiles(componentDir: string): string[] {
  return readdirSync(componentDir)
    .filter((entry) => !LAYER_FOLDERS.includes(entry))
    .sort();
}

function listLayerFiles(componentDir: string, layer: string): string[] {
  const layerDir = join(componentDir, layer);
  if (!existsSync(layerDir)) return [];
  return readdirSync(layerDir)
    .map((file) => `${layer}/${file}`)
    .sort();
}

/** Every `lib/*` file reachable from `entries` through relative imports. */
function getLibDependencies(entries: string[]): string[] {
  const seen = new Set<string>();
  const queue = [...entries];
  while (queue.length > 0) {
    const file = queue.pop() as string;
    if (seen.has(file)) continue;
    seen.add(file);
    if (!file.endsWith('.css')) queue.push(...getImports(file));
  }
  return [...seen]
    .map((file) => relative(REGISTRY_ROOT, file))
    .filter((file) => file.startsWith('lib/'))
    .sort();
}

function getImports(file: string): string[] {
  const source = readFileSync(file, 'utf8');
  return [...source.matchAll(IMPORT_PATTERN)].map((match) =>
    resolveSource(resolve(dirname(file), match[1] as string)),
  );
}

function resolveSource(path: string): string {
  const extension = SOURCE_EXTENSIONS.find((candidate) => isFile(path + candidate));
  if (extension === undefined) throw new Error(`Cannot resolve import ${path}`);
  return path + extension;
}

function isFile(path: string): boolean {
  try {
    readFileSync(path);
    return true;
  } catch {
    return false;
  }
}

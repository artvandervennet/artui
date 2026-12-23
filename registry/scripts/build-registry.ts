/**
 * Walks `registry/components/*`, loads each component's `meta.ts`, reads the
 * referenced source files, and emits `registry.json` at the registry root.
 *
 * `registry.json` is the single source of truth for:
 *   - `artui add <name>` (the CLI copies file contents from here)
 *   - the MCP server (every tool reads this file)
 *   - the docs site (component pages are generated from these entries)
 */

import { readdir, readFile, stat, writeFile } from 'node:fs/promises';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import type { ComponentMeta, Framework } from '../lib/meta-types.ts';

const __dirname = dirname(fileURLToPath(import.meta.url));
const REGISTRY_ROOT = resolve(__dirname, '..');
const COMPONENTS_DIR = join(REGISTRY_ROOT, 'components');
const PACKAGE_JSON = join(REGISTRY_ROOT, 'package.json');
const OUTPUT = join(REGISTRY_ROOT, 'registry.json');
// Every component's CSS reads these custom properties, so each one ships them
// and `artui add` installs them with the first component.
const TOKENS = 'styles/artui-tokens.css';

interface FileEntry {
  path: string;
  content: string;
  /** Set on files that belong to one framework's layer. */
  framework?: Framework;
}

interface RegistryEntry extends ComponentMeta {
  /** Sourced from disk at build time, not from the meta file. */
  fileContents: FileEntry[];
}

async function exists(p: string): Promise<boolean> {
  try {
    await stat(p);
    return true;
  } catch {
    return false;
  }
}

async function loadComponent(name: string): Promise<RegistryEntry | null> {
  const componentDir = join(COMPONENTS_DIR, name);
  const metaPath = join(componentDir, 'meta.ts');

  if (!(await exists(metaPath))) {
    console.warn(`[build-registry] skipping ${name}: no meta.ts`);
    return null;
  }

  const mod = (await import(pathToFileURL(metaPath).href)) as { meta: ComponentMeta };
  const meta = mod.meta;

  const fileContents: FileEntry[] = [
    ...(await readLayer(name, componentDir, meta.files, [...(meta.registryDependencies ?? []), TOKENS])),
  ];

  for (const [framework, layer] of Object.entries(meta.frameworks ?? {})) {
    const files = await readLayer(name, componentDir, layer.files, layer.registryDependencies);
    fileContents.push(...files.map((file) => ({ ...file, framework: framework as Framework })));
  }

  return { ...meta, fileContents };
}

/**
 * Reads a set of component files (relative to the component dir) and registry
 * dependencies (`lib/*`, `hooks/*`, `styles/*`, relative to the registry root).
 */
async function readLayer(
  name: string,
  componentDir: string,
  files: string[],
  registryDependencies: string[] = [],
): Promise<FileEntry[]> {
  const sources = [
    ...files.map((file) => ({ label: file, abs: join(componentDir, file) })),
    ...registryDependencies.map((dep) => ({ label: dep, abs: join(REGISTRY_ROOT, dep) })),
  ];

  const entries: FileEntry[] = [];
  for (const { label, abs } of sources) {
    if (!(await exists(abs))) {
      throw new Error(`[build-registry] ${name}: meta lists ${label} but ${abs} is missing`);
    }
    entries.push({
      path: relative(REGISTRY_ROOT, abs).replace(/\\/g, '/'),
      content: await readFile(abs, 'utf8'),
    });
  }
  return entries;
}

async function readVersion(): Promise<string> {
  const raw = await readFile(PACKAGE_JSON, 'utf8');
  const { version } = JSON.parse(raw) as { version?: string };
  if (!version) {
    throw new Error(`[build-registry] ${PACKAGE_JSON} has no "version" field`);
  }
  return version;
}

async function main(): Promise<void> {
  if (!(await exists(COMPONENTS_DIR))) {
    throw new Error(`No components/ directory at ${COMPONENTS_DIR}`);
  }

  const entries = await readdir(COMPONENTS_DIR, { withFileTypes: true });
  const componentNames = entries.filter((e) => e.isDirectory()).map((e) => e.name);

  const components: RegistryEntry[] = [];
  for (const name of componentNames) {
    const entry = await loadComponent(name);
    if (entry) components.push(entry);
  }

  components.sort((a, b) => a.name.localeCompare(b.name));

  const registry = {
    $schema: 'https://artui.vandervennet.art/registry-schema.json',
    version: await readVersion(),
    generatedAt: new Date().toISOString(),
    components,
  };

  await writeFile(OUTPUT, `${JSON.stringify(registry, null, 2)}\n`, 'utf8');
  console.log(
    `[build-registry] wrote ${OUTPUT} with ${components.length} component(s): ${components
      .map((c) => c.name)
      .join(', ')}`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

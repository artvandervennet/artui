import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';

import type { ArtuiConfig } from './config.js';
import { rewriteImports, route } from './file-router.js';
import { DEFAULT_FRAMEWORK } from './framework.js';
import { collectFiles, type Registry, type RegistryComponent } from './registry.js';
import { classifyWrite, type WriteKind } from './write-plan.js';

/** The design tokens every component's CSS reads; the registry adds them to each component. */
export const TOKENS_PATH = 'styles/artui-tokens.css';

export interface PlannedFile {
  /** Path in the registry, such as `lib/dom.ts`. */
  path: string;
  outPath: string;
  destRelative: string;
  content: string;
  /** What is on disk now; missing for a new file. */
  existing?: string;
  kind: WriteKind;
}

/** Every file the components need in this project, compared with what is on disk. Writes nothing. */
export async function planFiles(
  components: readonly RegistryComponent[],
  cwd: string,
  config: ArtuiConfig,
): Promise<PlannedFile[]> {
  const files = collectFiles(components, config.framework ?? DEFAULT_FRAMEWORK);
  return Promise.all(
    files.map(async (file) => {
      const { outPath, destRelative } = route(file.path, cwd, config);
      const content = rewriteImports(file.content, file.path, config);
      const existing = await readIfPresent(outPath);
      const kind = classifyWrite(existing, content);
      return { path: file.path, outPath, destRelative, content, existing, kind };
    }),
  );
}

/** The tokens file when this plan writes it for the first time, so `add` can say where to import it. */
export function findNewTokens(files: readonly PlannedFile[]): PlannedFile | undefined {
  return files.find((file) => file.path === TOKENS_PATH && file.kind === 'new');
}

export async function writeFiles(files: readonly PlannedFile[]): Promise<void> {
  for (const file of files) {
    await mkdir(dirname(file.outPath), { recursive: true });
    await writeFile(file.outPath, file.content, 'utf8');
  }
}

/** The components whose element file is in the project: what `add` has copied before. */
export async function findInstalled(
  registry: Registry,
  cwd: string,
  config: ArtuiConfig,
): Promise<RegistryComponent[]> {
  const found = await Promise.all(
    registry.components.map(async (component) => {
      const element = component.fileContents.find(
        (file) => file.framework === undefined && file.path.startsWith('components/'),
      );
      if (!element) return false;
      return (await readIfPresent(route(element.path, cwd, config).outPath)) !== undefined;
    }),
  );
  return registry.components.filter((_, index) => found[index]);
}

async function readIfPresent(path: string): Promise<string | undefined> {
  try {
    return await readFile(path, 'utf8');
  } catch {
    return undefined;
  }
}

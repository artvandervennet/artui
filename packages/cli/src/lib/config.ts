import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import type { Framework } from './framework.js';

export const CONFIG_FILE = 'components.json';

export interface ArtuiConfig {
  $schema?: string;
  /** URL or local path to the registry.json file. */
  registry: string;
  /** Pin to a specific registry release (e.g. "0.1.1"). Omit for "always latest". */
  version?: string;
  paths: {
    components: string;
    lib: string;
    hooks: string;
    /** Where the design tokens go. A config without it puts them in `lib`. */
    styles?: string;
  };
  /** Decides which framework layer `add` copies next to the elements. */
  framework?: Framework;
  /** SHA-256 of the tokens file the CLI last wrote, so `update` can tell an edited file from an old one. */
  tokensHash?: string;
  /** @deprecated Never read. Older versions wrote it; a config that has it still works. */
  style?: string;
}

// Typed against ArtuiConfig, so a new field fails the type check until it is
// listed here, and then the schema test until schema.json describes it.
export const CONFIG_FIELDS = Object.keys({
  $schema: true,
  registry: true,
  version: true,
  paths: true,
  framework: true,
  tokensHash: true,
  style: true,
} satisfies Record<keyof ArtuiConfig, true>);

export const PATH_FIELDS = Object.keys({
  components: true,
  lib: true,
  hooks: true,
  styles: true,
} satisfies Record<keyof ArtuiConfig['paths'], true>);

export const DEFAULT_CONFIG: ArtuiConfig = {
  $schema: 'https://artui.vandervennet.art/schema.json',
  registry: 'https://artui.vandervennet.art/registry.json',
  paths: {
    components: 'components/ui',
    lib: 'lib/artui',
    hooks: 'hooks/artui',
  },
};

/** The project's config, or nothing when it has not run `init` yet. A broken file still throws. */
export async function readConfigIfPresent(cwd: string): Promise<ArtuiConfig | undefined> {
  let raw: string;
  try {
    raw = await readFile(join(cwd, CONFIG_FILE), 'utf8');
  } catch {
    return undefined;
  }
  try {
    return JSON.parse(raw) as ArtuiConfig;
  } catch {
    throw new Error(`${CONFIG_FILE} is not valid JSON. Fix it, or run "artui init --force".`);
  }
}

export async function writeConfig(
  config: ArtuiConfig,
  cwd: string = process.cwd(),
): Promise<string> {
  const path = join(cwd, CONFIG_FILE);
  await writeFile(path, `${JSON.stringify(config, null, 2)}\n`, 'utf8');
  return path;
}

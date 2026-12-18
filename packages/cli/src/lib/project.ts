import { resolve } from 'node:path';

import { type ArtuiConfig, CONFIG_FILE, readConfigIfPresent } from './config.js';
import { assertVersionMatch, loadRegistry, type Registry, resolveRegistryUrl } from './registry.js';

export interface ProjectOptions {
  cwd?: string;
  registry?: string;
}

export function resolveCwd(options: ProjectOptions): string {
  return resolve(options.cwd ?? process.cwd());
}

export async function loadProjectRegistry(
  config: ArtuiConfig,
  options: ProjectOptions,
): Promise<Registry> {
  const source = resolveRegistryUrl(options.registry ?? config.registry, config.version);
  const registry = await loadRegistry(source);
  assertVersionMatch(registry, config.version);
  return registry;
}

/** For commands that only make sense after `init`. */
export async function requireConfig(cwd: string): Promise<ArtuiConfig> {
  const config = await readConfigIfPresent(cwd);
  if (!config) throw new Error(`No ${CONFIG_FILE} in ${cwd}. Run "artui init" first.`);
  return config;
}

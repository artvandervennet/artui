import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';

import { type ArtuiConfig, CONFIG_FILE, DEFAULT_CONFIG, writeConfig } from '../lib/config.js';
import {
  detectFramework,
  FRAMEWORKS,
  type Framework,
  getDefaultPaths,
  isFramework,
  type PackageJson,
} from '../lib/framework.js';
import { log } from '../lib/log.js';
import { ask, isInteractive } from '../lib/prompt.js';

export interface SetupOptions {
  yes?: boolean;
  registry?: string;
  framework?: string;
}

const FRAMEWORK_TITLES: Record<Framework, string> = {
  react: 'React',
  vue: 'Vue',
  svelte: 'Svelte',
  angular: 'Angular',
  html: 'Plain HTML',
};

/** Asks for the framework and the paths (or detects and defaults them) and writes the config. */
export async function createConfig(cwd: string, options: SetupOptions = {}): Promise<ArtuiConfig> {
  const packageJson = await readPackageJson(cwd);
  const detected = options.framework
    ? parseFramework(options.framework)
    : detectFramework(packageJson);
  const registry = options.registry ?? DEFAULT_CONFIG.registry;
  const paths = getDefaultPaths(packageJson, await listDirectories(cwd));

  let config: ArtuiConfig = { ...DEFAULT_CONFIG, registry, framework: detected, paths };
  if (!options.yes && isInteractive()) {
    const answers = await ask([
      {
        type: options.framework ? null : 'select',
        name: 'framework',
        message: 'Which framework is this project?',
        choices: FRAMEWORKS.map((framework) => ({
          title:
            framework === detected
              ? `${FRAMEWORK_TITLES[framework]} (detected)`
              : FRAMEWORK_TITLES[framework],
          value: framework,
        })),
        initial: FRAMEWORKS.indexOf(detected),
      },
      {
        type: 'text',
        name: 'components',
        message: 'Where do components go?',
        initial: paths.components,
      },
      {
        type: 'text',
        name: 'lib',
        message: 'Where do the shared helpers go?',
        initial: paths.lib,
      },
    ]);
    config = {
      ...config,
      framework: (answers.framework as Framework | undefined) ?? detected,
      paths: {
        ...paths,
        components: answers.components as string,
        lib: answers.lib as string,
        styles: answers.lib as string,
      },
    };
  }

  await writeConfig(config, cwd);
  log.success(`Wrote ${CONFIG_FILE} for ${FRAMEWORK_TITLES[config.framework ?? detected]}.`);
  return config;
}

function parseFramework(value: string): Framework {
  if (isFramework(value)) return value;
  throw new Error(`Unknown framework "${value}". Use one of: ${FRAMEWORKS.join(', ')}`);
}

async function readPackageJson(cwd: string): Promise<PackageJson> {
  try {
    return JSON.parse(await readFile(join(cwd, 'package.json'), 'utf8')) as PackageJson;
  } catch {
    // No readable package.json: a plain HTML project, with no framework to detect.
    return {};
  }
}

async function listDirectories(cwd: string): Promise<string[]> {
  const entries = await readdir(cwd, { withFileTypes: true });
  return entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name);
}

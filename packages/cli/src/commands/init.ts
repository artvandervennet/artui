import { access, readFile } from 'node:fs/promises';
import { join } from 'node:path';

import type { Command } from 'commander';
import prompts from 'prompts';

import { type ArtuiConfig, CONFIG_FILE, DEFAULT_CONFIG, writeConfig } from '../lib/config.js';
import { detectFramework, type Framework } from '../lib/framework.js';
import { log } from '../lib/log.js';

export interface InitOptions {
  yes?: boolean;
  registry?: string;
}

export async function runInit(cwd: string, options: InitOptions = {}): Promise<ArtuiConfig> {
  let config: ArtuiConfig;
  const framework = await readFramework(cwd);

  if (options.yes) {
    config = {
      ...DEFAULT_CONFIG,
      framework,
      ...(options.registry ? { registry: options.registry } : {}),
    };
  } else {
    const answers = await prompts(
      [
        {
          type: 'text',
          name: 'registry',
          message: 'Registry URL or local path',
          initial: options.registry ?? DEFAULT_CONFIG.registry,
        },
        {
          type: 'text',
          name: 'version',
          message: 'Pin to a specific registry version? (leave blank for latest)',
          initial: '',
        },
        {
          type: 'text',
          name: 'components',
          message: 'Where should components be written?',
          initial: DEFAULT_CONFIG.paths.components,
        },
        {
          type: 'text',
          name: 'lib',
          message: 'Where should shared lib helpers go?',
          initial: DEFAULT_CONFIG.paths.lib,
        },
        {
          type: 'text',
          name: 'hooks',
          message: 'Where should hooks go?',
          initial: DEFAULT_CONFIG.paths.hooks,
        },
        {
          type: 'text',
          name: 'style',
          message: 'Path to your global CSS file (for Tailwind imports)',
          initial: DEFAULT_CONFIG.style,
        },
      ],
      { onCancel: () => process.exit(1) },
    );

    const pinned = (answers.version as string).trim();
    config = {
      $schema: DEFAULT_CONFIG.$schema,
      registry: answers.registry as string,
      ...(pinned ? { version: pinned } : {}),
      framework,
      paths: {
        components: answers.components as string,
        lib: answers.lib as string,
        hooks: answers.hooks as string,
      },
      style: answers.style as string,
    };
  }

  const path = await writeConfig(config, cwd);
  log.success(`Wrote ${path}`);
  return config;
}

async function readFramework(cwd: string): Promise<Framework> {
  try {
    return detectFramework(JSON.parse(await readFile(join(cwd, 'package.json'), 'utf8')));
  } catch {
    // No readable package.json: a plain HTML project.
    return 'html';
  }
}

export function registerInit(program: Command): void {
  program
    .command('init')
    .description('Create components.json and set up paths for artui.')
    .option('-y, --yes', 'skip interactive prompts and accept defaults')
    .option('--registry <url>', 'registry URL or local file path')
    .action(async (options: InitOptions) => {
      const cwd = process.cwd();

      const configExists = await access(join(cwd, CONFIG_FILE)).then(
        () => true,
        () => false,
      );
      if (configExists) {
        throw new Error(`${CONFIG_FILE} already exists. Delete it first if you want to re-init.`);
      }

      await runInit(cwd, options);
    });
}

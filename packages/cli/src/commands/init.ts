import type { Command } from 'commander';

import { CONFIG_FILE, readConfigIfPresent } from '../lib/config.js';
import { FRAMEWORKS } from '../lib/framework.js';
import { log } from '../lib/log.js';
import { type ProjectOptions, resolveCwd } from '../lib/project.js';
import { isInteractive } from '../lib/prompt.js';
import { type AddOptions, addComponents } from './add.js';
import { createConfig, type SetupOptions } from './setup.js';

export interface InitOptions extends SetupOptions, ProjectOptions, AddOptions {
  force?: boolean;
}

export function registerInit(program: Command): void {
  program
    .command('init [components...]')
    .description('Set up artui here: asks your framework, the paths, and which components to add.')
    .option('-y, --yes', 'ask nothing: detect the framework, use the default paths')
    .option('--framework <name>', `skip detection: ${FRAMEWORKS.join(', ')}`)
    .option('-a, --all', 'add every component')
    .option('-f, --force', `replace an existing ${CONFIG_FILE}`)
    .option('--registry <source>', 'registry URL or local path')
    .option('-c, --cwd <dir>', 'the project directory', process.cwd())
    .action((names: string[], options: InitOptions) => runInit(names, options));
}

export async function runInit(names: readonly string[], options: InitOptions): Promise<void> {
  const cwd = resolveCwd(options);
  if (!options.force && (await readConfigIfPresent(cwd))) {
    throw new Error(`${CONFIG_FILE} already exists. Run "artui init --force" to replace it.`);
  }

  const config = await createConfig(cwd, options);
  const shouldAskForComponents = !options.yes && isInteractive();
  if (names.length === 0 && !options.all && !shouldAskForComponents) {
    log.info('Next: artui add <component>, or artui list to see them all.');
    return;
  }
  await addComponents(cwd, config, names, { ...options, isOptional: true });
}

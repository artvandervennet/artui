import type { Command } from 'commander';

import { log } from '../lib/log.js';
import { toKebabCase } from '../lib/names.js';
import { findInstalled } from '../lib/plan.js';
import { loadProjectRegistry, requireConfig, resolveCwd } from '../lib/project.js';
import { findComponent } from '../lib/registry.js';
import { type AddOptions, installComponents } from './add.js';

export function registerUpdate(program: Command): void {
  program
    .command('update [components...]')
    .description('Bring installed components up to date with the registry. Default: all of them.')
    .option('-y, --yes', 'replace files that differ without asking')
    .option('-o, --overwrite', 'the same as --yes')
    .option('--dry-run', 'show what would be written, write nothing')
    .option('--registry <source>', 'registry URL or local path for this run')
    .option('-c, --cwd <dir>', 'the project directory', process.cwd())
    .action((names: string[], options: AddOptions) =>
      // For `update`, --yes means "yes, replace": taking the new version is the whole request.
      runUpdate(names, { ...options, overwrite: options.yes || options.overwrite }),
    );

  program
    .command('diff [components...]')
    .description('Show how installed components differ from the registry. Writes nothing.')
    .option('--registry <source>', 'registry URL or local path for this run')
    .option('-c, --cwd <dir>', 'the project directory', process.cwd())
    .action((names: string[], options: AddOptions) => runUpdate(names, { ...options, diff: true }));
}

export async function runUpdate(names: readonly string[], options: AddOptions): Promise<void> {
  const cwd = resolveCwd(options);
  const config = await requireConfig(cwd);
  const registry = await loadProjectRegistry(config, options);

  const components =
    names.length > 0
      ? names.map((name) => findComponent(registry, name))
      : await findInstalled(registry, cwd, config);
  if (components.length === 0) {
    log.info('No components installed yet. Add one with: artui add');
    return;
  }

  log.info(
    `Checking ${components.map((c) => toKebabCase(c.name)).join(', ')} against registry v${registry.version}.`,
  );
  await installComponents(components, cwd, config, { ...options, isUpdate: true });
}

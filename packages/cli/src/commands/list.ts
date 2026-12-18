import type { Command } from 'commander';
import pc from 'picocolors';

import { DEFAULT_CONFIG, readConfigIfPresent } from '../lib/config.js';
import { firstSentence, toKebabCase } from '../lib/names.js';
import { type ProjectOptions, resolveCwd } from '../lib/project.js';
import { loadRegistry, resolveRegistryUrl } from '../lib/registry.js';

export function registerList(program: Command): void {
  program
    .command('list')
    .alias('ls')
    .description('Show every component you can add.')
    .option('--registry <source>', 'registry URL or local path for this run')
    .option('-c, --cwd <dir>', 'the project directory', process.cwd())
    .action(async (options: ProjectOptions) => {
      const config = (await readConfigIfPresent(resolveCwd(options))) ?? DEFAULT_CONFIG;
      const source = resolveRegistryUrl(options.registry ?? config.registry, config.version);
      const registry = await loadRegistry(source);

      const names = registry.components.map((component) => toKebabCase(component.name));
      const width = Math.max(...names.map((name) => name.length));
      registry.components.forEach((component, index) => {
        const name = (names[index] ?? '').padEnd(width);
        process.stdout.write(`${pc.cyan(name)}  ${firstSentence(component.description)}\n`);
      });
      process.stdout.write(`\n${pc.dim(`Add one with: artui add ${names[0] ?? '<name>'}`)}\n`);
    });
}

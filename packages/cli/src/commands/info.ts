import type { Command } from 'commander';

import { CONFIG_FILE } from '../lib/config.js';
import { DEFAULT_FRAMEWORK } from '../lib/framework.js';
import { toKebabCase } from '../lib/names.js';
import { findInstalled, planFiles, TOKENS_PATH } from '../lib/plan.js';
import {
  loadProjectRegistry,
  type ProjectOptions,
  requireConfig,
  resolveCwd,
} from '../lib/project.js';
import { getTokensState, TOKENS_STATE_LABELS } from '../lib/tokens.js';

export function registerInfo(program: Command): void {
  program
    .command('info')
    .description('Show this project: framework, paths, and which components are installed.')
    .option('--registry <source>', 'registry URL or local path for this run')
    .option('-c, --cwd <dir>', 'the project directory', process.cwd())
    .action(async (options: ProjectOptions) => {
      const cwd = resolveCwd(options);
      const config = await requireConfig(cwd);
      const registry = await loadProjectRegistry(config, options);
      const installed = await findInstalled(registry, cwd, config);

      const rows: Array<[label: string, value: string]> = [
        ['config', `${cwd}/${CONFIG_FILE}`],
        ['framework', config.framework ?? `${DEFAULT_FRAMEWORK} (not set)`],
        ['components', config.paths.components],
        ['helpers', config.paths.lib],
        ['registry', `v${registry.version}${config.version ? ' (pinned)' : ''}`],
      ];
      for (const component of installed) {
        // The tokens file is shared, so it gets its own row below.
        const plan = (await planFiles([component], cwd, config)).filter(
          (file) => file.path !== TOKENS_PATH,
        );
        const outdated = plan.filter((file) => file.kind !== 'unchanged').length;
        rows.push([
          toKebabCase(component.name),
          outdated === 0 ? 'up to date' : `${outdated} of ${plan.length} files differ`,
        ]);
      }
      if (installed.length === 0) rows.push(['installed', 'nothing yet']);
      const tokens = (await planFiles(installed, cwd, config)).find(
        (file) => file.path === TOKENS_PATH,
      );
      if (tokens) {
        rows.push(['tokens', TOKENS_STATE_LABELS[getTokensState(tokens, config.tokensHash)]]);
      }

      const width = Math.max(...rows.map(([label]) => label.length));
      for (const [label, value] of rows) {
        process.stdout.write(`${label.padEnd(width)}  ${value}\n`);
      }
    });
}

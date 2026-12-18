import type { Command } from 'commander';

import { readConfigIfPresent } from '../lib/config.js';
import { suggestName } from '../lib/names.js';
import { ask, isInteractive } from '../lib/prompt.js';
import { addComponents } from './add.js';
import { runInit } from './init.js';
import { runUpdate } from './update.js';

/** `artui` with no command: a guided start in a terminal, the help text anywhere else. */
export function registerMenu(program: Command): void {
  program.action(async () => {
    const [unknown] = program.args;
    if (unknown) {
      const suggestion = suggestName(
        unknown,
        program.commands.map((command) => command.name()),
      );
      throw new Error(
        `Unknown command "${unknown}".${suggestion ? ` Did you mean "${suggestion}"?` : ''} See: artui --help`,
      );
    }
    if (!isInteractive()) {
      program.help();
      return;
    }

    const cwd = process.cwd();
    const config = await readConfigIfPresent(cwd);
    if (!config) {
      await runInit([], {});
      return;
    }

    const { task } = await ask({
      type: 'select',
      name: 'task',
      message: 'What do you want to do?',
      choices: [
        { title: 'Add components', value: 'add' },
        { title: 'Update installed components', value: 'update' },
        { title: 'See what an update would change', value: 'diff' },
      ],
    });
    if (task === 'add') await addComponents(cwd, config, [], {});
    else await runUpdate([], { diff: task === 'diff' });
  });
}

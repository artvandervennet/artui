#!/usr/bin/env node
import { createRequire } from 'node:module';

import { Command } from 'commander';
import pc from 'picocolors';

import { registerAdd } from './commands/add.js';
import { registerInfo } from './commands/info.js';
import { registerInit } from './commands/init.js';
import { registerList } from './commands/list.js';
import { registerMenu } from './commands/menu.js';
import { registerUpdate } from './commands/update.js';

// Read at run time, so the number is the published package's and never a copy that drifts.
const { version } = createRequire(import.meta.url)('../package.json') as { version: string };

const program = new Command();

program
  .name('artui')
  .description('Install accessible Artui components into your project.')
  .version(version)
  .showSuggestionAfterError();

registerInit(program);
registerAdd(program);
registerUpdate(program);
registerList(program);
registerInfo(program);
registerMenu(program);

program.parseAsync(process.argv).catch((err: unknown) => {
  const msg = err instanceof Error ? err.message : String(err);
  process.stderr.write(`${pc.red('✗')} ${msg}\n`);
  process.exit(1);
});

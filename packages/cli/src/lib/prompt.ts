import prompts from 'prompts';

import { log } from './log.js';

/** False in CI and when output is piped: no question can be answered there. */
export function isInteractive(): boolean {
  return Boolean(process.stdin.isTTY && process.stdout.isTTY);
}

/** Asks one or more questions; Ctrl+C or Esc stops the command without a stack trace. */
export function ask<Name extends string>(
  questions: prompts.PromptObject<Name> | prompts.PromptObject<Name>[],
): Promise<prompts.Answers<Name>> {
  return prompts(questions, {
    onCancel: () => {
      log.warn('Cancelled. Nothing was written.');
      process.exit(1);
    },
  });
}

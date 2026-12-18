import { createHash } from 'node:crypto';

import type { PlannedFile } from './plan.js';
import { normalizeLineEndings } from './write-plan.js';

/**
 * How the project's tokens file compares with the registry's. Users theme by
 * editing it, so a differing file is only replaced on `update --yes` when it
 * still matches what the CLI last wrote (`tokensHash` in components.json).
 */
export type TokensState = 'missing' | 'up-to-date' | 'newer-in-registry' | 'changed-locally';

export const TOKENS_STATE_LABELS: Record<TokensState, string> = {
  missing: 'not installed',
  'up-to-date': 'up to date',
  'newer-in-registry': 'newer in registry',
  'changed-locally': 'changed locally',
};

export function getTokensState(tokens: PlannedFile, recordedHash: string | undefined): TokensState {
  if (tokens.kind === 'new') return 'missing';
  if (tokens.kind === 'unchanged') return 'up-to-date';
  // Without a recorded hash nothing shows the file is untouched, so it counts as edited.
  const isUntouched =
    recordedHash !== undefined && hashTokens(tokens.existing ?? '') === recordedHash;
  return isUntouched ? 'newer-in-registry' : 'changed-locally';
}

export function hashTokens(content: string): string {
  return createHash('sha256').update(normalizeLineEndings(content)).digest('hex');
}

import { describe, expect, it } from 'vitest';

import type { PlannedFile } from './plan.js';
import { getTokensState, hashTokens } from './tokens.js';

const REGISTRY = ':root { --artui-bg: white; }\n';
const OLDER = ':root { --artui-bg: #fff; }\n';
const EDITED = ':root { --artui-bg: red; }\n';

function planTokens(existing: string | undefined, kind: PlannedFile['kind']): PlannedFile {
  return {
    path: 'styles/artui-tokens.css',
    outPath: '/app/lib/artui/artui-tokens.css',
    destRelative: 'lib/artui/artui-tokens.css',
    content: REGISTRY,
    existing,
    kind,
  };
}

describe('getTokensState', () => {
  it('calls a tokens file that is not on disk missing', () => {
    expect(getTokensState(planTokens(undefined, 'new'), undefined)).toBe('missing');
  });

  it('calls a tokens file equal to the registry up to date', () => {
    expect(getTokensState(planTokens(REGISTRY, 'unchanged'), undefined)).toBe('up-to-date');
  });

  it('calls a file the CLI wrote and nobody edited newer in the registry', () => {
    expect(getTokensState(planTokens(OLDER, 'changed'), hashTokens(OLDER))).toBe(
      'newer-in-registry',
    );
  });

  it('calls a file edited since the CLI wrote it changed locally', () => {
    expect(getTokensState(planTokens(EDITED, 'changed'), hashTokens(OLDER))).toBe(
      'changed-locally',
    );
  });

  it('calls a differing file changed locally when the config records no hash', () => {
    expect(getTokensState(planTokens(OLDER, 'changed'), undefined)).toBe('changed-locally');
  });
});

describe('hashTokens', () => {
  it('ignores a difference in line endings', () => {
    expect(hashTokens('a\r\nb')).toBe(hashTokens('a\nb'));
  });
});

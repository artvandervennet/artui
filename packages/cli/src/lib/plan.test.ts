import { describe, expect, it } from 'vitest';

import { findNewTokens, type PlannedFile } from './plan.js';

function createPlannedFile(path: string, kind: PlannedFile['kind']): PlannedFile {
  return { path, outPath: `/app/${path}`, destRelative: path, content: '', kind };
}

describe('findNewTokens', () => {
  it('finds the tokens file when this run writes it for the first time', () => {
    const tokens = createPlannedFile('styles/artui-tokens.css', 'new');

    expect(findNewTokens([createPlannedFile('lib/dom.ts', 'new'), tokens])).toBe(tokens);
  });

  it('finds nothing when the tokens file is already in the project', () => {
    const files = [createPlannedFile('styles/artui-tokens.css', 'unchanged')];

    expect(findNewTokens(files)).toBeUndefined();
  });

  it('finds nothing when the tokens file in the project was edited', () => {
    const files = [createPlannedFile('styles/artui-tokens.css', 'changed')];

    expect(findNewTokens(files)).toBeUndefined();
  });
});

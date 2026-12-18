import { describe, expect, it } from 'vitest';

import { classifyWrite } from './write-plan.js';

describe('classifyWrite', () => {
  it('calls a file that is not on disk new', () => {
    expect(classifyWrite(undefined, 'a')).toBe('new');
  });

  it('calls a file with the same content unchanged', () => {
    expect(classifyWrite('a', 'a')).toBe('unchanged');
  });

  it('calls a file with other content changed', () => {
    expect(classifyWrite('edited', 'a')).toBe('changed');
  });

  it('ignores a difference in line endings', () => {
    expect(classifyWrite('a\r\nb', 'a\nb')).toBe('unchanged');
  });
});

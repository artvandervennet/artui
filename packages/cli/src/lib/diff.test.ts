import { describe, expect, it } from 'vitest';

import { diffLines, formatDiff } from './diff.js';

describe('diffLines', () => {
  it('marks a line only the new text has as added', () => {
    expect(diffLines('a\nc', 'a\nb\nc')).toEqual([
      { kind: 'same', text: 'a' },
      { kind: 'added', text: 'b' },
      { kind: 'same', text: 'c' },
    ]);
  });

  it('marks a line only the old text has as removed', () => {
    expect(diffLines('a\nb', 'a')).toEqual([
      { kind: 'same', text: 'a' },
      { kind: 'removed', text: 'b' },
    ]);
  });

  it('shows a changed line as removed, then added', () => {
    expect(diffLines('old', 'new')).toEqual([
      { kind: 'removed', text: 'old' },
      { kind: 'added', text: 'new' },
    ]);
  });
});

describe('formatDiff', () => {
  const lines = diffLines('1\n2\n3\n4\n5\n6\n7\n8\n9', '1\n2\n3\n4\nfive\n6\n7\n8\n9');

  it('keeps two lines of context around a change', () => {
    expect(formatDiff(lines)).toEqual(['  3', '  4', '- 5', '+ five', '  6', '  7']);
  });

  it('puts a marker between two changes that are far apart', () => {
    const far = diffLines('a\n1\n2\n3\n4\n5\n6\nb', 'A\n1\n2\n3\n4\n5\n6\nB');
    expect(formatDiff(far)).toContain('  …');
  });
});

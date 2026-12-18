export interface DiffLine {
  kind: 'same' | 'added' | 'removed';
  text: string;
}

const CONTEXT_LINES = 2;

/** A line-by-line diff of two texts, from their longest common subsequence. */
export function diffLines(before: string, after: string): DiffLine[] {
  const a = before.replaceAll('\r\n', '\n').split('\n');
  const b = after.replaceAll('\r\n', '\n').split('\n');

  // shared(i, j): how many lines a[i..] and b[j..] have in common, in order.
  const width = b.length + 1;
  const table = new Uint32Array((a.length + 1) * width);
  const shared = (i: number, j: number): number => table[i * width + j] ?? 0;
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      table[i * width + j] =
        a[i] === b[j] ? shared(i + 1, j + 1) + 1 : Math.max(shared(i + 1, j), shared(i, j + 1));
    }
  }

  const lines: DiffLine[] = [];
  let i = 0;
  let j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) {
      lines.push({ kind: 'same', text: a[i] ?? '' });
      i++;
      j++;
    } else if (j >= b.length || (i < a.length && shared(i + 1, j) >= shared(i, j + 1))) {
      lines.push({ kind: 'removed', text: a[i] ?? '' });
      i++;
    } else {
      lines.push({ kind: 'added', text: b[j] ?? '' });
      j++;
    }
  }
  return lines;
}

const PREFIX: Record<DiffLine['kind'], string> = { same: '  ', added: '+ ', removed: '- ' };

/** The changed lines with two lines of context each, and `…` where unchanged lines are left out. */
export function formatDiff(lines: readonly DiffLine[]): string[] {
  const isShown = lines.map((_, index) =>
    lines
      .slice(Math.max(0, index - CONTEXT_LINES), index + CONTEXT_LINES + 1)
      .some((line) => line.kind !== 'same'),
  );

  const output: string[] = [];
  lines.forEach((line, index) => {
    if (!isShown[index]) return;
    if (output.length > 0 && !isShown[index - 1]) output.push('  …');
    output.push(`${PREFIX[line.kind]}${line.text}`);
  });
  return output;
}

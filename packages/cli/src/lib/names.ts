/** `DropdownMenu` → `dropdown-menu`: the registry's name as the docs and the files spell it. */
export function toKebabCase(name: string): string {
  return name.replace(/(?<!^)([A-Z])/g, '-$1').toLowerCase();
}

/** The first sentence of a registry description: what fits on one line of a list. */
export function firstSentence(description: string): string {
  const end = description.indexOf('. ');
  return end === -1 ? description : description.slice(0, end + 1);
}

const MAX_TYPOS = 2;

/** The name `input` was most likely meant to be, or nothing when none comes close. */
export function suggestName(input: string, names: readonly string[]): string | undefined {
  const typed = input.toLowerCase();
  const byPrefix = names.find((name) => name.startsWith(typed));
  if (byPrefix) return byPrefix;

  const [closest] = names
    .map((name) => ({ name, distance: editDistance(typed, name) }))
    .filter(({ distance }) => distance <= MAX_TYPOS)
    .sort((a, b) => a.distance - b.distance);
  return closest?.name;
}

// Levenshtein distance, one row at a time.
function editDistance(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) {
      const substitution = (row[j - 1] ?? 0) + (a[i - 1] === b[j - 1] ? 0 : 1);
      next[j] = Math.min((row[j] ?? 0) + 1, (next[j - 1] ?? 0) + 1, substitution);
    }
    row = next;
  }
  return row[b.length] ?? 0;
}

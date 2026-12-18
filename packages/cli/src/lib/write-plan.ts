export type WriteKind = 'new' | 'unchanged' | 'changed';

/** Compares a registry file with what is on disk, so `add` never replaces an edited file unasked. */
export function classifyWrite(existing: string | undefined, incoming: string): WriteKind {
  if (existing === undefined) return 'new';
  return normalizeLineEndings(existing) === normalizeLineEndings(incoming)
    ? 'unchanged'
    : 'changed';
}

// Git on Windows may check files out with CRLF; that is not an edit.
export function normalizeLineEndings(content: string): string {
  return content.replaceAll('\r\n', '\n');
}

import type { Framework } from '../framework';

/** The shape of /registry.json this feature reads. */
export interface RegistryFile {
  path: string;
  content: string;
  /** Missing for a file every framework gets. */
  framework?: string;
}

export interface RegistryComponent {
  name: string;
  fileContents: RegistryFile[];
}

export interface Registry {
  components: RegistryComponent[];
}

/** One code block of an example, as the page shows it. */
export interface SampleBlock {
  code: string;
  /** The file name over the block, such as `index.html`. */
  title?: string;
  /** The frameworks of the `<Only>` variant around the block; null when it is shown for all. */
  frameworks: Framework[] | null;
}

export type RunnableFramework = 'html' | 'react' | 'vue';

export function isRunnableFramework(framework: Framework): framework is RunnableFramework {
  return framework === 'html' || framework === 'react' || framework === 'vue';
}

/** The frameworks that use the custom elements as they are, in HTML markup. */
export function usesPlainElements(framework: Framework): boolean {
  return framework === 'html' || framework === 'svelte' || framework === 'angular';
}

/**
 * The blocks written for `framework`. A block outside any variant is shown for every framework,
 * but it is code for some of them: only HTML markup counts, and only where the elements are
 * written as markup. A variant shown as the fallback for a framework it does not list is not that
 * framework's code either.
 */
export function selectBlocks(blocks: readonly SampleBlock[], framework: Framework): SampleBlock[] {
  return blocks.filter((block) =>
    block.frameworks === null
      ? usesPlainElements(framework) && block.code.trimStart().startsWith('<')
      : block.frameworks.includes(framework),
  );
}

/**
 * The code StackBlitz runs for an example: the complete file when the example has one, and
 * otherwise the one block the page shows for the framework. Null when the page shows none, or
 * several.
 */
export function pickSource(
  blocks: readonly SampleBlock[],
  framework: Framework,
  fullSource: string | undefined,
): SampleBlock | null {
  if (fullSource !== undefined) return { code: fullSource, frameworks: [framework] };
  const own = selectBlocks(blocks, framework);
  return own.length === 1 ? (own[0] ?? null) : null;
}

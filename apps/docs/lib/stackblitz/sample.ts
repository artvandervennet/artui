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

/**
 * The blocks written for `framework`. A block outside any variant is shown for every framework,
 * but it is code for one of them: only HTML markup counts, and only for HTML. A variant shown as
 * the fallback for a framework it does not list is not that framework's code either.
 */
export function selectBlocks(blocks: readonly SampleBlock[], framework: Framework): SampleBlock[] {
  return blocks.filter((block) =>
    block.frameworks === null
      ? framework === 'html' && block.code.trimStart().startsWith('<')
      : block.frameworks.includes(framework),
  );
}

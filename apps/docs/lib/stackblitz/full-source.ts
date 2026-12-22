import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { isFramework } from '../framework';
import type { ExampleSources } from './sample';

/** Per demo name, the complete file of an example for the frameworks that have one. */
export type FullSources = Record<string, ExampleSources>;

const ROOT = join(process.cwd(), 'content/stackblitz');

/** Every component page: one without complete files answers an empty object, not a 404. */
export function listComponentSlugs(): string[] {
  return readdirSync(join(process.cwd(), 'content/docs/components'))
    .filter((name) => name.endsWith('.mdx'))
    .map((name) => name.slice(0, -'.mdx'.length));
}

/**
 * The complete files of one component page. A file is named after the demo and the framework,
 * such as `DialogUsageDemo.react.tsx`: what the page shows is a fragment of it, and StackBlitz
 * needs the whole file to run it.
 */
export function loadFullSources(slug: string): FullSources {
  const sources: FullSources = {};
  let names: string[];
  try {
    names = readdirSync(join(ROOT, slug));
  } catch {
    return sources;
  }
  for (const name of names) {
    const [demo, framework] = name.split('.');
    if (!demo || !framework || !isFramework(framework)) continue;
    sources[demo] = {
      ...sources[demo],
      [framework]: readFileSync(join(ROOT, slug, name), 'utf8').replace(/\n$/, ''),
    };
  }
  return sources;
}

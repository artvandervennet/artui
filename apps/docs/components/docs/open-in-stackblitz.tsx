import { OpenInStackblitzButton } from '@/components/docs/open-in-stackblitz-button';
import { loadRegistry } from '@/lib/mcp/registry-loader';
import { getKnownNames, indexRegistry, type KnownNames } from '@/lib/stackblitz/collect-components';

let knownNames: Promise<KnownNames> | undefined;

/**
 * The "Open in StackBlitz" button of an example. Whether the example's code can run is decided
 * in the browser, for the framework the reader picked; the names artui exports come from here,
 * so that check needs no download. The registry itself is fetched only on click.
 */
export async function OpenInStackblitz({ title }: { title: string }) {
  knownNames ??= loadRegistry().then((registry) => getKnownNames(indexRegistry(registry)));
  return <OpenInStackblitzButton title={title} known={await knownNames} />;
}

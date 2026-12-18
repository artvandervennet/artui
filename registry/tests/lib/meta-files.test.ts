import { describe, expect, it } from 'vitest';

import { getShippedFiles, listComponents, listStrayLayerFiles } from './meta-files';

import type { ComponentMeta } from '../../lib/meta-types';

async function loadMeta(component: string): Promise<ComponentMeta> {
  const module = (await import(`../../components/${component}/meta.ts`)) as { meta: ComponentMeta };
  return module.meta;
}

function sorted(list: readonly string[] | undefined): string[] {
  return [...(list ?? [])].sort();
}

describe.each(listComponents())('%s meta', (component) => {
  it('keeps React and Vue files in their react/ and vue/ folders', () => {
    expect(listStrayLayerFiles(component)).toEqual([]);
  });

  it('lists every framework-neutral file of the component', async () => {
    const meta = await loadMeta(component);

    expect(sorted(meta.files)).toEqual(getShippedFiles(component).files);
  });

  it('lists every lib file the element imports', async () => {
    const meta = await loadMeta(component);

    expect(sorted(meta.registryDependencies)).toEqual(getShippedFiles(component).registryDependencies);
  });

  it('lists the React layer under frameworks.react', async () => {
    const meta = await loadMeta(component);

    expect(sorted(meta.frameworks?.react?.files)).toEqual(getShippedFiles(component).reactFiles);
  });

  it('lists the lib files only the React layer imports', async () => {
    const meta = await loadMeta(component);

    expect(sorted(meta.frameworks?.react?.registryDependencies)).toEqual(
      getShippedFiles(component).reactRegistryDependencies,
    );
  });

  // A component without a vue/ folder lists no Vue layer, so this holds before
  // and after its layer is written.
  it('lists the Vue layer under frameworks.vue', async () => {
    const meta = await loadMeta(component);

    expect(sorted(meta.frameworks?.vue?.files)).toEqual(getShippedFiles(component).vueFiles);
  });

  it('lists the lib files only the Vue layer imports', async () => {
    const meta = await loadMeta(component);

    expect(sorted(meta.frameworks?.vue?.registryDependencies)).toEqual(
      getShippedFiles(component).vueRegistryDependencies,
    );
  });
});

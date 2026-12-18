import { describe, expect, it } from 'vitest';

import type { ArtuiConfig } from './config.js';
import { rewriteImports, route } from './file-router.js';

const config: ArtuiConfig = {
  registry: 'registry.json',
  paths: { components: 'components/ui', lib: 'lib/artui', hooks: 'hooks/artui' },
};

describe('route', () => {
  it('writes an element file to the components path', () => {
    expect(route('components/accordion/accordion-element.ts', '/app', config).destRelative).toBe(
      'components/ui/accordion-element.ts',
    );
  });

  it('keeps the layer folder of a framework file', () => {
    expect(route('components/accordion/react/accordion.tsx', '/app', config).destRelative).toBe(
      'components/ui/react/accordion.tsx',
    );
  });
});

describe('rewriteImports', () => {
  it('points a layer file at the lib path from inside its layer folder', () => {
    const source = "import { useElementEvent } from '../../../lib/use-element-event';";

    expect(rewriteImports(source, 'components/accordion/react/accordion.tsx', config)).toBe(
      "import { useElementEvent } from '../../../lib/artui/use-element-event';",
    );
  });

  it('leaves the import of the element next to the layer folder alone', () => {
    const source = "import '../accordion-element';";

    expect(rewriteImports(source, 'components/accordion/react/accordion.tsx', config)).toBe(source);
  });
});

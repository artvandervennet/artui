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

  it('writes a stylesheet to the styles path', () => {
    const withStyles = { ...config, paths: { ...config.paths, styles: 'app/assets/css' } };

    expect(route('styles/artui-tokens.css', '/app', withStyles).destRelative).toBe(
      'app/assets/css/artui-tokens.css',
    );
  });

  it('writes a stylesheet next to the helpers when the config has no styles path', () => {
    expect(route('styles/artui-tokens.css', '/app', config).destRelative).toBe(
      'lib/artui/artui-tokens.css',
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

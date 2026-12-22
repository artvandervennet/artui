import type { ProjectInput, StackblitzFiles } from './build-project';
import { collectComponents, collectFiles, findElementFiles } from './collect-components';

const VERSIONS = {
  svelte: '^5.63.0',
  '@sveltejs/vite-plugin-svelte': '^7.4.0',
  vite: '^8.4.5',
  typescript: '^6.0.3',
} as const;

const PAGE_STYLE =
  'body { margin: 0; padding: 1.5rem; font-family: ui-sans-serif, system-ui, sans-serif; line-height: 1.5; }';

/** False for a whole HTML document: its `<head>` has no place in a component. */
export function canWrapHtml(code: string): boolean {
  return !/<!doctype|<html[\s>]|<head[\s>]/i.test(code);
}

/**
 * A Vite project that mounts the example as a Svelte 5 component. The elements are the plain
 * custom elements, as in an HTML project; Svelte needs no setting for them.
 */
export function buildSvelte({ registry, index, slug, block }: ProjectInput): StackblitzFiles {
  const code = block.code.trim();
  const components = collectComponents(registry, index, {
    slug,
    framework: 'html',
    code,
    names: [],
  });
  const isSharedHtml = block.frameworks === null || block.frameworks.includes('html');
  const fileName =
    !isSharedHtml && block.title?.match(/^[\w-]+\.svelte$/) ? block.title : 'Example.svelte';

  return {
    files: {
      ...collectFiles(components, 'html'),
      ...shell(),
      'index.html': `<!doctype html>\n<html lang="en">\n<head>\n  <meta charset="utf-8">\n  <meta name="viewport" content="width=device-width, initial-scale=1">\n  <title>artui example</title>\n  <style>${PAGE_STYLE}</style>\n  <script type="module" src="/src/main.ts"></script>\n</head>\n<body>\n  <div id="app"></div>\n</body>\n</html>\n`,
      [`src/${fileName}`]: `${isSharedHtml ? toComponent(code) : code}\n`,
      'src/main.ts': [
        "import { mount } from 'svelte';",
        '',
        "import './styles/artui-tokens.css';",
        ...findElementFiles(index, code).map(
          (path) => `import './${path.slice('src/'.length).replace(/\.ts$/, '')}';`,
        ),
        `import Example from './${fileName}';`,
        '',
        "mount(Example, { target: document.getElementById('app')! });",
        '',
      ].join('\n'),
    },
    openFile: `src/${fileName}`,
  };
}

/**
 * Plain HTML as a component. Braces would be Svelte expressions, so they become character
 * references. Svelte reads every attribute that starts with `on` as an event handler, even in a
 * spread, so an attachment sets one such as `one-result-message`. An inline script runs in
 * `onMount`, where the markup is in the page as it is when a module script runs; a `<style>` stays
 * global, as it is in the HTML page.
 */
function toComponent(html: string): string {
  const scripts: string[] = [];
  const styles: string[] = [];
  const markup = html
    .replace(/^<body[^>]*>([\s\S]*)<\/body>$/i, (_match, inner: string) => dedent(inner))
    .replace(/<script\b[^>]*>([\s\S]*?)<\/script>\n?/gi, (_match, body: string) => {
      scripts.push(dedent(body));
      return '';
    })
    .replace(/<style\b[^>]*>([\s\S]*?)<\/style>\n?/gi, (_match, body: string) => {
      styles.push(dedent(body));
      return '';
    })
    .replace(/(\s)(on[\w-]*)="([^"]*)"|[{}]/g, (match, space, name, value) =>
      name
        ? `${space}{@attach (node) => node.setAttribute(${JSON.stringify(name)}, ${JSON.stringify(value)})}`
        : match === '{'
          ? '&#123;'
          : '&#125;',
    )
    .trim();

  const parts: string[] = [];
  if (scripts.length > 0) {
    const source = scripts.join('\n\n');
    const imports = source.match(/^import\s[^;]+;$/gm) ?? [];
    const body = source.replace(/^import\s[^;]+;\n?/gm, '').trim();
    const isAsync = /\bawait\b/.test(body);
    parts.push(
      [
        '<script>',
        "  import { onMount } from 'svelte';",
        ...imports.map((line) => `  ${line}`),
        '',
        `  onMount(${isAsync ? 'async ' : ''}() => {`,
        indent(body, 4),
        '  });',
        '</script>',
      ].join('\n'),
    );
  }
  parts.push(markup);
  if (styles.length > 0) {
    parts.push(`<style>\n  :global {\n${indent(styles.join('\n\n'), 4)}\n  }\n</style>`);
  }
  return parts.join('\n\n');
}

function shell(): Record<string, string> {
  const packageJson = {
    name: 'artui-example',
    private: true,
    type: 'module',
    scripts: { dev: 'vite', build: 'vite build' },
    dependencies: { svelte: VERSIONS.svelte },
    devDependencies: {
      '@sveltejs/vite-plugin-svelte': VERSIONS['@sveltejs/vite-plugin-svelte'],
      typescript: VERSIONS.typescript,
      vite: VERSIONS.vite,
    },
  };
  const tsconfig = {
    compilerOptions: {
      target: 'ES2022',
      module: 'ESNext',
      moduleResolution: 'bundler',
      lib: ['ES2022', 'DOM', 'DOM.Iterable'],
      types: ['svelte', 'vite/client'],
      verbatimModuleSyntax: true,
      strict: true,
      skipLibCheck: true,
      noEmit: true,
      paths: { '@/*': ['./src/*'] },
    },
    include: ['src'],
  };
  const viteConfig = [
    "import { fileURLToPath, URL } from 'node:url';",
    '',
    "import { svelte } from '@sveltejs/vite-plugin-svelte';",
    "import { defineConfig } from 'vite';",
    '',
    'export default defineConfig({',
    '  plugins: [svelte()],',
    '  resolve: {',
    "    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },",
    '  },',
    '});',
    '',
  ].join('\n');

  return {
    'package.json': `${JSON.stringify(packageJson, null, 2)}\n`,
    'tsconfig.json': `${JSON.stringify(tsconfig, null, 2)}\n`,
    'vite.config.ts': viteConfig,
  };
}

function dedent(text: string): string {
  const lines = text.replace(/^\n+|\s+$/g, '').split('\n');
  const margin = Math.min(
    ...lines.filter((line) => line.trim() !== '').map((line) => line.match(/^ */)?.[0].length ?? 0),
  );
  return lines.map((line) => line.slice(margin)).join('\n');
}

function indent(text: string, spaces: number): string {
  const pad = ' '.repeat(spaces);
  return text
    .split('\n')
    .map((line) => (line.trim() === '' ? '' : `${pad}${line}`))
    .join('\n');
}

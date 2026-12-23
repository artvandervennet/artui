import type { Framework } from '../framework';
import { analyzeReact, analyzeVue } from './analyze-sample';
import { buildAngular } from './build-angular';
import { buildSvelte } from './build-svelte';
import {
  collectComponents,
  collectFiles,
  findElementFiles,
  type RegistryIndex,
} from './collect-components';
import { getIconDependencies } from './icons';
import type { Registry, RunnableFramework, SampleBlock } from './sample';

export interface StackblitzFiles {
  files: Record<string, string>;
  openFile: string;
}

export interface ProjectInput {
  registry: Registry;
  index: RegistryIndex;
  /** The kebab-case component name in the page URL. */
  slug: string;
  framework: Framework;
  /** The code `pickSource` chose and `getRefusal` accepted. */
  block: SampleBlock;
}

const VERSIONS = {
  vite: '^8.4.5',
  // TypeScript 7 no longer ships the JavaScript API that @vitejs/plugin-vue reads prop types with.
  typescript: '^6.0.3',
  react: '^19.3.1',
  'react-dom': '^19.3.1',
  '@types/react': '^19.3.4',
  '@types/react-dom': '^19.3.0',
  '@vitejs/plugin-react': '^6.3.1',
  vue: '^3.5.48',
  '@vitejs/plugin-vue': '^6.1.2',
} as const;

// As plain as a preview frame (app/(preview)/preview.css): the system font and some room.
const PAGE_STYLE =
  'body { margin: 0; padding: 1.5rem; font-family: ui-sans-serif, system-ui, sans-serif; line-height: 1.5; }';

export function buildProject(input: ProjectInput): StackblitzFiles {
  if (input.framework === 'html') return buildHtml(input);
  if (input.framework === 'react') return buildReact(input);
  if (input.framework === 'svelte') return buildSvelte(input);
  if (input.framework === 'angular') return buildAngular(input);
  return buildVue(input);
}

function buildHtml({ registry, index, slug, block }: ProjectInput): StackblitzFiles {
  const code = block.code.trim();
  const components = collectComponents(registry, index, {
    slug,
    framework: 'html',
    code,
    names: [],
  });
  const head = `${headTags('/src/main.ts')}\n`;

  let document: string;
  if (/<!doctype|<html[\s>]/i.test(code)) {
    document = /<\/head>/i.test(code)
      ? code.replace(/<\/head>/i, `${head}</head>`)
      : code.replace(/<html[^>]*>/i, (tag) => `${tag}\n<head>\n${head}</head>`);
  } else {
    const body = /^<body[\s>]/i.test(code) ? code : `<body>\n${indent(code, 2)}\n</body>`;
    document = `<!doctype html>\n<html lang="en">\n<head>\n${head}</head>\n${body}\n</html>\n`;
  }

  return {
    files: {
      ...collectFiles(components, 'html'),
      ...shell('html', code),
      'index.html': document,
      'src/main.ts': `${mainImports(index, code).join('\n')}\n`,
    },
    openFile: 'index.html',
  };
}

function buildReact({ registry, index, slug, block }: ProjectInput): StackblitzFiles {
  const sample = analyzeReact(block.code);
  const names = sample.exportedComponent
    ? []
    : [...sample.componentTags, ...sample.used].filter(
        (name) => !sample.declared.has(name) && index.reactExports.has(name),
      );
  const components = collectComponents(registry, index, {
    slug,
    framework: 'react',
    code: block.code,
    names,
  });
  const fileName = block.title?.match(/^[\w-]+\.(tsx|jsx)$/) ? block.title : 'example.tsx';
  const modulePath = `./${fileName.replace(/\.(tsx|jsx)$/, '')}`;

  let source: string;
  let component: string;
  if (sample.exportedComponent) {
    source = block.code.trim();
    component = sample.exportedComponent;
  } else {
    component = 'Example';
    const hooks = [...sample.used].filter(
      (name) =>
        /^use[A-Z]/.test(name) && !sample.declared.has(name) && !index.reactExports.has(name),
    );
    const imports = [
      ...(hooks.length > 0 ? [`import { ${hooks.sort().join(', ')} } from 'react';`] : []),
      ...registryImports(index, names),
    ];
    const body = sample.statements ? `${indent(sample.statements, 2)}\n\n` : '';
    source = `${imports.length > 0 ? `${imports.join('\n')}\n\n` : ''}export function Example() {\n${body}  return (\n    <>\n${indent(sample.markup, 6)}\n    </>\n  );\n}\n`;
  }

  const importLine =
    component === 'default'
      ? `import Example from '${modulePath}';`
      : `import { ${component} } from '${modulePath}';`;
  const tag = component === 'default' ? 'Example' : component;

  return {
    files: {
      ...collectFiles(components, 'react'),
      ...shell('react', block.code),
      'index.html': appHtml('root', '/src/main.tsx'),
      [`src/${fileName}`]: source,
      'src/main.tsx': [
        "import { createRoot } from 'react-dom/client';",
        '',
        ...mainImports(index, block.code),
        importLine,
        '',
        `createRoot(document.getElementById('root')!).render(<${tag} />);`,
        '',
      ].join('\n'),
    },
    openFile: `src/${fileName}`,
  };
}

function buildVue({ registry, index, slug, block }: ProjectInput): StackblitzFiles {
  const sample = analyzeVue(block.code);
  const missing = [...sample.componentTags].filter(
    (name) => !sample.declared.has(name) && index.vueFiles.has(name),
  );
  const components = collectComponents(registry, index, {
    slug,
    framework: 'vue',
    code: block.code,
    names: missing,
  });
  const fileName = block.title?.match(/^[\w-]+\.vue$/) ? block.title : 'Example.vue';

  let source = sample.isBareTemplate
    ? `<template>\n${indent(block.code.trim(), 2)}\n</template>`
    : block.code.trim();
  if (missing.length > 0) {
    const imports = missing
      .sort()
      .map((name) => `import ${name} from '${aliasOf(index.vueFiles.get(name)?.path ?? '')}';`)
      .join('\n');
    source = sample.hasScriptSetup
      ? source.replace(/<script\b[^>]*\bsetup\b[^>]*>\n?/, (tag) => `${tag}${imports}\n`)
      : `<script setup lang="ts">\n${imports}\n</script>\n\n${source}`;
  }

  return {
    files: {
      ...collectFiles(components, 'vue'),
      ...shell('vue', block.code),
      'index.html': appHtml('app', '/src/main.ts'),
      [`src/${fileName}`]: `${source}\n`,
      'src/main.ts': [
        "import { createApp } from 'vue';",
        '',
        ...mainImports(index, block.code),
        `import Example from './${fileName}';`,
        '',
        "createApp(Example).mount('#app');",
        '',
      ].join('\n'),
    },
    openFile: `src/${fileName}`,
  };
}

/** The tokens, then the element of every `<artui-…>` tag the sample writes itself. */
function mainImports(index: RegistryIndex, code: string): string[] {
  return [
    "import './styles/artui-tokens.css';",
    ...findElementFiles(index, code).map(
      (path) => `import './${path.slice('src/'.length).replace(/\.ts$/, '')}';`,
    ),
  ];
}

function registryImports(index: RegistryIndex, names: readonly string[]): string[] {
  const byFile = new Map<string, { values: string[]; types: string[] }>();
  for (const name of [...new Set(names)].sort()) {
    const entry = index.reactExports.get(name);
    if (!entry) continue;
    const group = byFile.get(entry.path) ?? { values: [], types: [] };
    (entry.isType ? group.types : group.values).push(name);
    byFile.set(entry.path, group);
  }
  return [...byFile].flatMap(([path, { values, types }]) => [
    ...(values.length > 0 ? [`import { ${values.join(', ')} } from '${aliasOf(path)}';`] : []),
    ...(types.length > 0 ? [`import type { ${types.join(', ')} } from '${aliasOf(path)}';`] : []),
  ]);
}

function aliasOf(registryPath: string): string {
  const rest = registryPath.replace(/^components\/[^/]+\//, '').replace(/\.(ts|tsx)$/, '');
  return `@/components/ui/${rest}`;
}

function shell(framework: RunnableFramework, code: string): Record<string, string> {
  const plugin =
    framework === 'react'
      ? { name: 'react', module: '@vitejs/plugin-react', call: 'react(),' }
      : framework === 'vue'
        ? {
            name: 'vue',
            module: '@vitejs/plugin-vue',
            call: "vue({\n      template: {\n        compilerOptions: {\n          isCustomElement: (tag) => tag.startsWith('artui-'),\n        },\n      },\n    }),",
          }
        : null;

  const viteConfig = [
    "import { fileURLToPath, URL } from 'node:url';",
    '',
    ...(plugin ? [`import ${plugin.name} from '${plugin.module}';`] : []),
    "import { defineConfig } from 'vite';",
    '',
    'export default defineConfig({',
    ...(plugin ? ['  plugins: [', `    ${plugin.call}`, '  ],'] : []),
    '  resolve: {',
    "    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },",
    '  },',
    '});',
    '',
  ].join('\n');

  const dependencies: Record<string, string> = {
    ...(framework === 'react'
      ? { react: VERSIONS.react, 'react-dom': VERSIONS['react-dom'] }
      : framework === 'vue'
        ? { vue: VERSIONS.vue }
        : {}),
    ...getIconDependencies(framework, code),
  };
  const devDependencies: Record<string, string> = {
    ...(framework === 'react'
      ? {
          '@types/react': VERSIONS['@types/react'],
          '@types/react-dom': VERSIONS['@types/react-dom'],
          '@vitejs/plugin-react': VERSIONS['@vitejs/plugin-react'],
        }
      : {}),
    ...(framework === 'vue' ? { '@vitejs/plugin-vue': VERSIONS['@vitejs/plugin-vue'] } : {}),
    typescript: VERSIONS.typescript,
    vite: VERSIONS.vite,
  };

  const packageJson = {
    name: 'artui-example',
    private: true,
    type: 'module',
    scripts: { dev: 'vite', build: 'vite build' },
    dependencies,
    devDependencies,
  };

  const tsconfig = {
    compilerOptions: {
      target: 'ES2022',
      module: 'ESNext',
      moduleResolution: 'bundler',
      lib: ['ES2022', 'DOM', 'DOM.Iterable'],
      ...(framework === 'react' ? { jsx: 'react-jsx' } : {}),
      types: ['vite/client'],
      strict: true,
      skipLibCheck: true,
      noEmit: true,
      paths: { '@/*': ['./src/*'] },
    },
    include: ['src'],
  };

  return {
    'package.json': `${JSON.stringify(packageJson, null, 2)}\n`,
    'tsconfig.json': `${JSON.stringify(tsconfig, null, 2)}\n`,
    'vite.config.ts': viteConfig,
  };
}

function headTags(entry: string): string {
  return [
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    '<title>artui example</title>',
    `<style>${PAGE_STYLE}</style>`,
    `<script type="module" src="${entry}"></script>`,
  ]
    .map((line) => `  ${line}`)
    .join('\n');
}

function appHtml(rootId: string, entry: string): string {
  return `<!doctype html>\n<html lang="en">\n<head>\n${headTags(entry)}\n</head>\n<body>\n  <div id="${rootId}"></div>\n</body>\n</html>\n`;
}

function indent(text: string, spaces: number): string {
  const pad = ' '.repeat(spaces);
  return text
    .split('\n')
    .map((line) => (line.trim() === '' ? '' : `${pad}${line}`))
    .join('\n');
}

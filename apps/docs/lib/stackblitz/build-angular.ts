import type { ProjectInput, StackblitzFiles } from './build-project';
import { collectComponents, collectFiles, findElementFiles } from './collect-components';

const VERSIONS = {
  '@angular/common': '^22.3.4',
  '@angular/compiler': '^22.3.4',
  '@angular/core': '^22.3.4',
  '@angular/platform-browser': '^22.3.4',
  rxjs: '^7.8.2',
  tslib: '^2.9.1',
  '@angular/build': '^22.3.2',
  '@angular/cli': '^22.3.2',
  '@angular/compiler-cli': '^22.3.4',
  // Angular 22 accepts TypeScript >=6.0 <6.1 only.
  typescript: '~6.0.3',
  // The CLI loads lru-cache at start. In a StackBlitz WebContainer, its node build (in 11.3.2 and
  // later; 11.6.6 tried) stops `ng` before it starts: "Cannot write private member". 11.2 has none.
  'lru-cache': '~11.2.7',
} as const;

const PAGE_STYLE =
  'body { margin: 0; padding: 1.5rem; font-family: ui-sans-serif, system-ui, sans-serif; line-height: 1.5; }';

// What a component file may use from @angular/core without importing it, as a sample that
// leaves the imports out does.
const CORE_NAMES = [
  'Component',
  'CUSTOM_ELEMENTS_SCHEMA',
  'computed',
  'effect',
  'input',
  'model',
  'output',
  'signal',
];

/** False for a whole HTML document: its `<head>` has no place in a component. */
export function canWrapHtml(code: string): boolean {
  return !/<!doctype|<html[\s>]|<head[\s>]/i.test(code);
}

/**
 * An Angular CLI project that bootstraps the example as a standalone component, zoneless as
 * Angular 22 is by default. The elements are the plain custom elements, as in an HTML project.
 */
export function buildAngular({ registry, index, slug, block }: ProjectInput): StackblitzFiles {
  const code = block.code.trim();
  const components = collectComponents(registry, index, {
    slug,
    framework: 'html',
    code,
    names: [],
  });
  const registryFiles = collectFiles(components, 'html');
  const isSharedHtml = block.frameworks === null || block.frameworks.includes('html');
  const app = isSharedHtml ? wrapHtml(code) : ownComponent(code, block.title);

  return {
    files: {
      ...registryFiles,
      ...shell(Object.keys(registryFiles)),
      ...app.files,
      'src/index.html': `<!doctype html>\n<html lang="en">\n<head>\n  <meta charset="utf-8">\n  <meta name="viewport" content="width=device-width, initial-scale=1">\n  <title>artui example</title>\n  <style>${PAGE_STYLE}</style>\n</head>\n<body>\n  <${app.selector}></${app.selector}>\n</body>\n</html>\n`,
      'src/main.ts': [
        "import { bootstrapApplication } from '@angular/platform-browser';",
        '',
        ...findElementFiles(index, code).map(
          (path) => `import './${path.slice('src/'.length).replace(/\.ts$/, '')}';`,
        ),
        `import { ${app.className} } from './${app.module}';`,
        '',
        `bootstrapApplication(${app.className}).catch((error) => console.error(error));`,
        '',
      ].join('\n'),
    },
    openFile: app.openFile,
  };
}

interface App {
  files: Record<string, string>;
  selector: string;
  className: string;
  module: string;
  openFile: string;
}

function ownComponent(code: string, title: string | undefined): App {
  const fileName = title?.match(/^[\w-]+\.ts$/) ? title : 'example.ts';
  const used = CORE_NAMES.filter((name) => new RegExp(`\\b${name}\\b`).test(code));
  const source = /from\s+['"]@angular\/core['"]/.test(code)
    ? code
    : `import { ${used.join(', ')} } from '@angular/core';\n\n${code}`;
  return {
    files: { [`src/${fileName}`]: `${source}\n` },
    selector: code.match(/selector:\s*['"]([\w-]+)['"]/)?.[1] ?? 'app-root',
    className: code.match(/export\s+class\s+(\w+)/)?.[1] ?? 'App',
    module: fileName.replace(/\.ts$/, ''),
    openFile: `src/${fileName}`,
  };
}

/**
 * Plain HTML as the template of a component. In text, a brace, or an `@` before a block name such
 * as `@if`, would be Angular template syntax, so it becomes a character reference; an attribute
 * value keeps its braces, such as `{count}`, which Angular reads as text. The markup stays in its
 * own file: in a template literal, a backslash such as the one in `pattern="\+?…"` would be lost.
 * Angular drops a `<script>` from a template, so it runs from its own file once the view is in the
 * page, as a module script runs after the markup; it is unchecked JavaScript, as on the HTML page.
 * A `<style>` stays global.
 */
function wrapHtml(html: string): App {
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
    .replace(
      /(<[^>]*>)|[{}]|@(?=(?:if|else|for|empty|switch|case|default|defer|let)\b)/g,
      (match, tag) => tag ?? `&#${match.charCodeAt(0)};`,
    )
    .trim();

  const hasScript = scripts.length > 0;
  const hasStyle = styles.length > 0;
  const coreImports = [
    ...(hasScript ? ['AfterViewInit'] : []),
    'Component',
    'CUSTOM_ELEMENTS_SCHEMA',
    ...(hasStyle ? ['ViewEncapsulation'] : []),
  ];
  const component = [
    `import { ${coreImports.join(', ')} } from '@angular/core';`,
    '',
    '@Component({',
    "  selector: 'app-example',",
    '  schemas: [CUSTOM_ELEMENTS_SCHEMA],',
    "  templateUrl: './example.html',",
    ...(hasStyle
      ? ["  styleUrl: './example.css',", '  encapsulation: ViewEncapsulation.None,']
      : []),
    '})',
    `export class Example${hasScript ? ' implements AfterViewInit' : ''} {`,
    ...(hasScript ? ['  ngAfterViewInit(): void {', "    import('./example-script');", '  }'] : []),
    '}',
    '',
  ].join('\n');

  return {
    files: {
      'src/example.ts': component,
      'src/example.html': `${markup}\n`,
      ...(hasScript
        ? { 'src/example-script.ts': `// @ts-nocheck\n${scripts.join('\n\n')}\n` }
        : {}),
      ...(hasStyle ? { 'src/example.css': `${styles.join('\n\n')}\n` } : {}),
    },
    selector: 'app-example',
    className: 'Example',
    module: 'example',
    openFile: 'src/example.html',
  };
}

/**
 * The Angular CLI ignores CSS that TypeScript imports, so `angular.json` lists every stylesheet:
 * the tokens first, as an installed project lists them.
 */
function shell(registryPaths: readonly string[]): Record<string, string> {
  const styles = registryPaths
    .filter((path) => path.endsWith('.css'))
    .sort(
      (a, b) => Number(!a.endsWith('/artui-tokens.css')) - Number(!b.endsWith('/artui-tokens.css')),
    );

  const packageJson = {
    name: 'artui-example',
    private: true,
    scripts: { dev: 'ng serve', build: 'ng build' },
    dependencies: {
      '@angular/common': VERSIONS['@angular/common'],
      '@angular/compiler': VERSIONS['@angular/compiler'],
      '@angular/core': VERSIONS['@angular/core'],
      '@angular/platform-browser': VERSIONS['@angular/platform-browser'],
      rxjs: VERSIONS.rxjs,
      tslib: VERSIONS.tslib,
    },
    devDependencies: {
      '@angular/build': VERSIONS['@angular/build'],
      '@angular/cli': VERSIONS['@angular/cli'],
      '@angular/compiler-cli': VERSIONS['@angular/compiler-cli'],
      typescript: VERSIONS.typescript,
    },
    overrides: { 'lru-cache': VERSIONS['lru-cache'] },
  };

  const angularJson = {
    $schema: './node_modules/@angular/cli/lib/config/schema.json',
    version: 1,
    // A first `ng serve` would otherwise stop to ask about usage data.
    cli: { analytics: false },
    projects: {
      'artui-example': {
        projectType: 'application',
        root: '',
        sourceRoot: 'src',
        architect: {
          build: {
            builder: '@angular/build:application',
            options: {
              browser: 'src/main.ts',
              index: 'src/index.html',
              tsConfig: 'tsconfig.json',
              styles,
            },
            configurations: {
              production: { outputHashing: 'all' },
              development: { optimization: false, extractLicenses: false, sourceMap: true },
            },
            defaultConfiguration: 'production',
          },
          serve: {
            builder: '@angular/build:dev-server',
            configurations: {
              production: { buildTarget: 'artui-example:build:production' },
              development: { buildTarget: 'artui-example:build:development' },
            },
            defaultConfiguration: 'development',
          },
        },
      },
    },
  };

  const tsconfig = {
    compilerOptions: {
      target: 'ES2022',
      module: 'preserve',
      moduleResolution: 'bundler',
      lib: ['ES2022', 'DOM', 'DOM.Iterable'],
      strict: true,
      skipLibCheck: true,
      isolatedModules: true,
      // The example's script has no import or export, and may await at the top.
      moduleDetection: 'force',
      experimentalDecorators: true,
      paths: { '@/*': ['./src/*'] },
    },
    angularCompilerOptions: { strictTemplates: true },
    files: ['src/main.ts', 'src/artui.d.ts'],
  };

  return {
    'package.json': `${JSON.stringify(packageJson, null, 2)}\n`,
    'angular.json': `${JSON.stringify(angularJson, null, 2)}\n`,
    'tsconfig.json': `${JSON.stringify(tsconfig, null, 2)}\n`,
    'src/artui.d.ts': "declare module '*.css';\n",
  };
}

function dedent(text: string): string {
  const lines = text.replace(/^\n+|\s+$/g, '').split('\n');
  const margin = Math.min(
    ...lines.filter((line) => line.trim() !== '').map((line) => line.match(/^ */)?.[0].length ?? 0),
  );
  return lines.map((line) => line.slice(margin)).join('\n');
}

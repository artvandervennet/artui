/**
 * Checks that every example on the component pages opens a StackBlitz project that runs, in every
 * framework. The code of a project is the example's complete file (content/stackblitz) when it
 * has one, and otherwise the block the page shows.
 *
 *   node scripts/check-stackblitz.mjs                 the code alone: fast, no install
 *   node scripts/check-stackblitz.mjs <out-dir>       also builds every project and loads it
 *
 * Options: --only=<slug>[,<slug>] and --frameworks=<name>[,<name>] narrow the run.
 * The out dir receives the projects and one shared node_modules; it must be outside the repo.
 * Exits with 1 when an example cannot run, a complete file has drifted from the page, or a
 * project fails to build or load.
 */
import { execFileSync, spawn } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { createServer } from 'node:http';
import { registerHooks } from 'node:module';
import { availableParallelism } from 'node:os';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

// The lib files import each other without extensions, as the Next.js app expects.
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (
      specifier.startsWith('.') &&
      !/\.[a-z]+$/.test(specifier) &&
      context.parentURL?.endsWith('.ts')
    ) {
      const candidate = new URL(`${specifier}.ts`, context.parentURL);
      if (existsSync(fileURLToPath(candidate))) return nextResolve(candidate.href, context);
    }
    return nextResolve(specifier, context);
  },
});

const docs = resolve(dirname(fileURLToPath(import.meta.url)), '..');
process.chdir(docs);
const lib = (name) => import(pathToFileURL(join(docs, 'lib/stackblitz', `${name}.ts`)).href);
const { getRefusal, hasPlaceholder, REFUSAL_LABELS } = await lib('can-run');
const { buildProject } = await lib('build-project');
const { getKnownNames, indexRegistry } = await lib('collect-components');
const { pickSource, usesPlainElements } = await lib('sample');
const { loadFullSources } = await lib('full-source');

const FRAMEWORKS = ['html', 'react', 'vue', 'svelte', 'angular'];

const args = process.argv.slice(2);
const option = (name) =>
  args
    .find((arg) => arg.startsWith(`--${name}=`))
    ?.slice(name.length + 3)
    .split(',');
const outArgument = args.find((arg) => !arg.startsWith('--'));
const out = outArgument ? resolve(outArgument) : null;
const onlySlugs = option('only');
const frameworks = option('frameworks') ?? FRAMEWORKS;

const registry = JSON.parse(readFileSync(join(docs, 'public/registry.json'), 'utf8'));
const index = indexRegistry(registry);
const known = getKnownNames(index);
const examples = readExamples(join(docs, 'content/docs/components')).filter(
  (example) => !onlySlugs || onlySlugs.includes(example.slug),
);

const problems = [];
const results = [];
for (const example of examples) {
  const fullSources = loadFullSources(example.slug)[example.demo] ?? {};
  for (const framework of frameworks) {
    const fullSource = fullSources[framework];
    const result = { ...example, framework, hasFullSource: fullSource !== undefined };
    results.push(result);
    const refusal = getRefusal(framework, example.blocks, known, fullSource);
    if (refusal) {
      problems.push(`${describe(result)}: ${REFUSAL_LABELS[refusal]}`);
      continue;
    }
    if (fullSource !== undefined) {
      const missing = findDrift(example.blocks, framework, fullSource);
      if (missing)
        problems.push(`${describe(result)}: the complete file lacks the page's line "${missing}"`);
    }
    const block = pickSource(example.blocks, framework, fullSource);
    result.project = buildProject({ registry, index, slug: example.slug, framework, block });
  }
}
problems.push(...findStrayFiles());

console.log('framework  examples  from the page  complete file  cannot run');
for (const framework of frameworks) {
  const own = results.filter((result) => result.framework === framework);
  const runnable = own.filter((result) => result.project);
  const full = runnable.filter((result) => result.hasFullSource).length;
  console.log(
    `${framework.padEnd(10)} ${String(own.length).padStart(8)}  ${String(runnable.length - full).padStart(13)}  ${String(full).padStart(13)}  ${String(own.length - runnable.length).padStart(10)}`,
  );
}

if (out) await buildAndLoad(results.filter((result) => result.project));

if (problems.length > 0) {
  console.log(`\n${problems.length} problems`);
  for (const problem of problems) console.log(`  ${problem}`);
  process.exitCode = 1;
} else {
  console.log(
    `\nNo problems${out ? '' : ' in the code. Pass an out dir to build and load the projects.'}`,
  );
}

function describe(result) {
  return `${result.framework.padEnd(7)} ${result.slug} / ${result.title}`;
}

/**
 * The first line the page shows for the framework that the complete file does not have, in
 * order. Lines with left-out code cannot match, and neither can the inline script of markup that
 * a Svelte or Angular file has to write its own way.
 */
function findDrift(blocks, framework, fullSource) {
  const fullLines = fullSource.split('\n').map((line) => line.trim());
  let from = 0;
  for (const block of blocks) {
    const isShown = block.frameworks === null || block.frameworks.includes(framework);
    if (!isShown) continue;
    // Markup shown to everyone is no React or Vue code: those write the same thing their own way.
    const isMarkup = block.code.trimStart().startsWith('<');
    if (block.frameworks === null && isMarkup && !usesPlainElements(framework)) continue;
    const isOwn = block.frameworks?.length === 1 || framework === 'html';
    const code =
      !isOwn && usesPlainElements(framework)
        ? block.code.replace(/<script\b[\s\S]*?<\/script>/g, '')
        : block.code;
    for (const line of code.split('\n').map((item) => item.trim())) {
      if (line === '' || hasPlaceholder(line)) continue;
      const at = fullLines.indexOf(line, from);
      if (at === -1) return line;
      from = at + 1;
    }
  }
  return null;
}

/** Complete files that no example on the pages names. */
function findStrayFiles() {
  const root = join(docs, 'content/stackblitz');
  const stray = [];
  for (const slug of readdirSync(root)) {
    if (onlySlugs && !onlySlugs.includes(slug)) continue;
    for (const name of readdirSync(join(root, slug))) {
      const [demo, framework] = name.split('.');
      const example = examples.find((item) => item.slug === slug && item.demo === demo);
      if (!example || !FRAMEWORKS.includes(framework)) {
        stray.push(`content/stackblitz/${slug}/${name}: no example on the page has this name`);
      }
    }
  }
  return stray;
}

async function buildAndLoad(runnable) {
  rmSync(join(out, 'projects'), { recursive: true, force: true });
  for (const result of runnable) {
    result.dir = join(out, 'projects', result.framework, `${result.slug}--${result.number}`);
    for (const [path, content] of Object.entries(result.project.files)) {
      mkdirSync(dirname(join(result.dir, path)), { recursive: true });
      writeFileSync(join(result.dir, path), content);
    }
  }
  installShared(runnable);

  await inParallel(runnable, async (result) => {
    symlinkSync(join(out, 'shared/node_modules'), join(result.dir, 'node_modules'), 'dir');
    // The types catch what the page never runs into on load: a handler nobody defined. The build
    // is a development one, as StackBlitz runs it, so the frameworks' own warnings are logged.
    const checker = { react: 'tsc', vue: 'vue-tsc' }[result.framework];
    const steps = [
      ...(checker ? [{ name: 'types', command: [checker, '--noEmit'] }] : []),
      { name: 'build', command: ['vite', 'build', '--base', './', '--logLevel', 'error'] },
    ];
    for (const step of steps) {
      const run = await execute('npx', step.command, result.dir);
      if (run.status === 0) continue;
      problems.push(
        `${describe(result)}: ${step.name} failed\n${run.output.trim().slice(0, 1200)}`,
      );
      result.project = null;
      return;
    }
  });
  const built = runnable.filter((result) => result.project);
  console.log(`\nBuilt ${built.length} of ${runnable.length} projects in ${join(out, 'projects')}`);

  const loaded = await loadAll(built);
  console.log(`Loaded ${loaded} of ${built.length} built projects without an error`);
}

/** One install for every framework: the projects share it through a link. */
function installShared(runnable) {
  const shared = join(out, 'shared');
  const all = {};
  for (const result of runnable) {
    const manifest = JSON.parse(result.project.files['package.json']);
    Object.assign(all, manifest.dependencies, manifest.devDependencies);
  }
  all['vue-tsc'] = '^3.4.4';
  const manifest = `${JSON.stringify({ name: 'artui-stackblitz-check', private: true, type: 'module', dependencies: all }, null, 2)}\n`;
  const path = join(shared, 'package.json');
  if (
    existsSync(path) &&
    readFileSync(path, 'utf8') === manifest &&
    existsSync(join(shared, 'node_modules'))
  )
    return;
  mkdirSync(shared, { recursive: true });
  writeFileSync(path, manifest);
  execFileSync('npm', ['install', '--no-audit', '--no-fund', '--loglevel', 'error'], {
    cwd: shared,
    stdio: 'inherit',
  });
}

/**
 * Opens every built project in a browser, with artui's development checks on. A build passes
 * code that uses a name nobody defined; loading it does not.
 */
async function loadAll(built) {
  const { chromium } = await import(process.env.PLAYWRIGHT ?? 'playwright');
  const server = createServer((request, response) => {
    const path = join(out, decodeURIComponent(new URL(request.url, 'http://x').pathname));
    // A browser asks for it by itself; a 404 would count as the project's error.
    if (request.url === '/favicon.ico') {
      response.writeHead(204).end();
      return;
    }
    if (!path.startsWith(out) || !existsSync(path)) {
      response.writeHead(404).end();
      return;
    }
    const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
    response.writeHead(200, { 'content-type': types[extname(path)] ?? 'application/octet-stream' });
    response.end(readFileSync(path));
  });
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  const { port } = server.address();
  const browser = await chromium.launch({ channel: 'chrome' });
  const context = await browser.newContext();
  await context.addInitScript(() => {
    globalThis.ARTUI_DEV = true;
  });

  let clean = 0;
  await inParallel(built, async (result) => {
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });
    const relative = result.dir.slice(out.length);
    await page.goto(`http://127.0.0.1:${port}${relative}/dist/index.html`, { waitUntil: 'load' });
    await page.waitForTimeout(400);
    errors.push(
      ...(await page.evaluate(() => {
        const found = [];
        for (const element of document.querySelectorAll('[data-artui-error]')) {
          found.push(
            `artui reports: ${element.getAttribute('data-artui-error') || element.tagName.toLowerCase()}`,
          );
        }
        const tags = new Set(
          [...document.querySelectorAll('*')]
            .map((element) => element.localName)
            .filter((name) => name.startsWith('artui-') && !customElements.get(name)),
        );
        for (const tag of tags) found.push(`<${tag}> is not defined`);
        const isDrawn = [...document.body.querySelectorAll('*')].some(
          (element) => element.getBoundingClientRect().height > 0,
        );
        if (!isDrawn) found.push('the page is empty');
        return found;
      })),
    );
    await page.close();
    if (errors.length === 0) clean += 1;
    else problems.push(`${describe(result)}: ${[...new Set(errors)].join(' | ').slice(0, 600)}`);
  });
  await browser.close();
  server.close();
  return clean;
}

function execute(command, commandArgs, cwd) {
  return new Promise((done) => {
    const child = spawn(command, commandArgs, {
      cwd,
      env: { ...process.env, NODE_ENV: 'development' },
    });
    let output = '';
    child.stdout.on('data', (chunk) => {
      output += chunk;
    });
    child.stderr.on('data', (chunk) => {
      output += chunk;
    });
    child.on('close', (status) => done({ status, output }));
  });
}

async function inParallel(items, work) {
  const queue = [...items];
  const workers = Array.from({ length: Math.min(8, availableParallelism()) }, async () => {
    for (let item = queue.shift(); item; item = queue.shift()) await work(item);
  });
  await Promise.all(workers);
}

/** Every <Example> on the component pages with its code blocks and their <Only> variants. */
function readExamples(dir) {
  const found = [];
  for (const file of readdirSync(dir)
    .filter((name) => name.endsWith('.mdx'))
    .sort()) {
    const slug = file.slice(0, -'.mdx'.length);
    const source = readFileSync(join(dir, file), 'utf8');
    let number = 0;
    for (const [, title, demo, body] of source.matchAll(
      /<Example\s+title="([^"]*)"\s+demo="(\w+)"[^>]*>([\s\S]*?)<\/Example>/g,
    )) {
      number += 1;
      const variants = [...body.matchAll(/<Only framework="([^"]+)">([\s\S]*?)<\/Only>/g)];
      // As the button reads them: every block, with the <Only> variant around it.
      const blocks =
        variants.length > 0
          ? variants.flatMap(([, list, content]) => readBlocks(content, list.split(/\s+/)))
          : readBlocks(body, null);
      found.push({ slug, title, demo, number, blocks });
    }
  }
  return found;
}

function readBlocks(content, frameworks) {
  return [...content.matchAll(/^```\w+([^\n]*)\n([\s\S]*?)^```/gm)].map(([, meta, code]) => ({
    code: code.replace(/\n$/, ''),
    title: meta.match(/title="([^"]+)"/)?.[1],
    frameworks,
  }));
}

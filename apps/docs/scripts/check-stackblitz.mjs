/**
 * Checks the "Open in StackBlitz" projects without a browser. Reads every example on the
 * component pages, decides per framework whether it gets a button (lib/stackblitz/can-run.ts),
 * builds the project for each that does, and runs `vite build` on a sample of them (on all of
 * them with --all). Prints how many examples get a button, why the others do not, and the builds.
 *
 *   node scripts/check-stackblitz.mjs <out-dir> [--all]
 *
 * The out dir receives the projects and one shared node_modules; it must be outside the repo.
 */
import { execFileSync, spawnSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { registerHooks } from 'node:module';
import { dirname, join, resolve } from 'node:path';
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
const lib = (name) => import(pathToFileURL(join(docs, 'lib/stackblitz', `${name}.ts`)).href);
const { getRefusal, REFUSAL_LABELS } = await lib('can-run');
const { buildProject } = await lib('build-project');
const { getKnownNames, indexRegistry } = await lib('collect-components');
const { selectBlocks } = await lib('sample');

const FRAMEWORKS = ['html', 'react', 'vue', 'svelte', 'angular'];
const SAMPLE_SIZE = 8;

const [outArgument, ...flags] = process.argv.slice(2);
if (!outArgument) throw new Error('Usage: node scripts/check-stackblitz.mjs <out-dir> [--all]');
const out = resolve(outArgument);
const shouldBuildAll = flags.includes('--all');

const registry = JSON.parse(readFileSync(join(docs, 'public/registry.json'), 'utf8'));
const index = indexRegistry(registry);
const known = getKnownNames(index);
const examples = readExamples(join(docs, 'content/docs/components'));

const results = [];
for (const example of examples) {
  for (const framework of FRAMEWORKS) {
    const { blocks } = example;
    const refusal = getRefusal(framework, blocks, known);
    const result = { ...example, framework, refusal, project: null };
    if (!refusal) {
      const [block] = selectBlocks(blocks, framework);
      result.project = buildProject({ registry, index, slug: example.slug, framework, block });
    }
    results.push(result);
  }
}

rmSync(join(out, 'projects'), { recursive: true, force: true });
const accepted = results.filter((result) => result.project);
for (const result of accepted) {
  result.dir = join(out, 'projects', result.framework, `${result.slug}--${result.number}`);
  for (const [path, content] of Object.entries(result.project.files)) {
    mkdirSync(dirname(join(result.dir, path)), { recursive: true });
    writeFileSync(join(result.dir, path), content);
  }
}

const sampled = shouldBuildAll ? accepted : pickSample(accepted);
installShared(out);
for (const result of sampled) {
  symlinkSync(join(out, 'shared/node_modules'), join(result.dir, 'node_modules'), 'dir');
  const run = spawnSync('npx', ['vite', 'build', '--logLevel', 'error'], {
    cwd: result.dir,
    encoding: 'utf8',
  });
  result.build =
    run.status === 0 ? 'ok' : `FAILED\n${(run.stderr || run.stdout).trim().slice(0, 1500)}`;
}

printSummary();

function printSummary() {
  console.log('\nButtons per framework');
  console.log('framework  examples  button  refused  reasons');
  for (const framework of FRAMEWORKS) {
    const own = results.filter((result) => result.framework === framework);
    const refused = own.filter((result) => result.refusal);
    const reasons = Object.entries(countBy(refused, (result) => result.refusal))
      .map(([reason, count]) => `${REFUSAL_LABELS[reason]}: ${count}`)
      .join('; ');
    console.log(
      `${framework.padEnd(10)} ${String(own.length).padStart(8)}  ${String(own.length - refused.length).padStart(6)}  ${String(refused.length).padStart(7)}  ${reasons}`,
    );
  }

  console.log('\nRefused for HTML, React or Vue');
  for (const result of results.filter(
    (result) => result.refusal && result.refusal !== 'framework',
  )) {
    console.log(
      `  ${result.framework.padEnd(6)} ${result.slug} / ${result.title}: ${REFUSAL_LABELS[result.refusal]}`,
    );
  }

  console.log(
    `\nvite build (${shouldBuildAll ? 'every project' : 'sample'}), projects in ${join(out, 'projects')}`,
  );
  for (const result of sampled) {
    const components = Object.keys(result.project.files).filter((path) =>
      /-element\.ts$/.test(path),
    ).length;
    console.log(
      `  ${result.framework.padEnd(6)} ${`${result.slug} / ${result.title}`.padEnd(55)} ${String(components).padStart(2)} element files  ${result.build}`,
    );
  }
  const failed = sampled.filter((result) => result.build !== 'ok').length;
  console.log(`\n${sampled.length - failed} of ${sampled.length} builds passed.`);
  if (failed > 0) process.exitCode = 1;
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
    for (const [, title, body] of source.matchAll(
      /<Example\s+title="([^"]*)"[^>]*>([\s\S]*?)<\/Example>/g,
    )) {
      number += 1;
      const variants = [...body.matchAll(/<Only framework="([^"]+)">([\s\S]*?)<\/Only>/g)];
      // As the button reads them: every block, with the <Only> variant around it.
      const blocks =
        variants.length > 0
          ? variants.flatMap(([, list, content]) => readBlocks(content, list.split(/\s+/)))
          : readBlocks(body, null);
      found.push({ slug, title, number, blocks });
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

/** Per framework: different components, plus the cases most likely to break. */
function pickSample(candidates) {
  const picked = new Set();
  for (const framework of ['html', 'react', 'vue']) {
    const own = candidates.filter((result) => result.framework === framework);
    const elementCount = (result) =>
      Object.keys(result.project.files).filter((path) => /-element\.ts$/.test(path)).length;
    const pageElements = (result) =>
      registry.components
        .find((component) =>
          component.fileContents.some((file) => file.path.startsWith(`components/${result.slug}/`)),
        )
        ?.fileContents.filter((file) => /-element\.ts$/.test(file.path)).length ?? 0;
    const special = [
      own.find((result) => elementCount(result) > pageElements(result)),
      own.find((result) => framework === 'react' && !/^export /m.test(sampleCode(result))),
      own.find(
        (result) =>
          framework === 'react' &&
          !/^export /m.test(sampleCode(result)) &&
          /^const /m.test(sampleCode(result)),
      ),
      own.find((result) => framework === 'vue' && !/<script/.test(sampleCode(result))),
      own.find(
        (result) =>
          framework === 'vue' && /<script/.test(sampleCode(result)) && hasAddedImports(result),
      ),
      own.find(
        (result) => framework === 'html' && /<script type="module">/.test(sampleCode(result)),
      ),
    ];
    for (const result of special) if (result) picked.add(result);
    const seen = new Set(
      [...picked].filter((result) => result.framework === framework).map((result) => result.slug),
    );
    for (const result of own) {
      if ([...picked].filter((item) => item.framework === framework).length >= SAMPLE_SIZE) break;
      if (seen.has(result.slug)) continue;
      seen.add(result.slug);
      picked.add(result);
    }
  }
  return [...picked];
}

function sampleCode(result) {
  return selectBlocks(result.blocks, result.framework)[0]?.code ?? '';
}

function hasAddedImports(result) {
  return result.project.files[result.project.openFile].trim() !== sampleCode(result).trim();
}

function installShared(root) {
  const shared = join(root, 'shared');
  if (existsSync(join(shared, 'node_modules/.package-lock.json'))) return;
  mkdirSync(shared, { recursive: true });
  const all = {};
  for (const framework of ['react', 'vue']) {
    const result = accepted.find((item) => item.framework === framework);
    const manifest = JSON.parse(result.project.files['package.json']);
    Object.assign(all, manifest.dependencies, manifest.devDependencies);
  }
  writeFileSync(
    join(shared, 'package.json'),
    `${JSON.stringify({ name: 'artui-stackblitz-check', private: true, type: 'module', dependencies: all }, null, 2)}\n`,
  );
  execFileSync('npm', ['install', '--no-audit', '--no-fund', '--loglevel', 'error'], {
    cwd: shared,
    stdio: 'inherit',
  });
}

function countBy(items, key) {
  const counts = {};
  for (const item of items) counts[key(item)] = (counts[key(item)] ?? 0) + 1;
  return counts;
}

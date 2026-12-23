import type { Command } from 'commander';
import pc from 'picocolors';

import { type ArtuiConfig, CONFIG_FILE, readConfigIfPresent, writeConfig } from '../lib/config.js';
import { diffLines, formatDiff } from '../lib/diff.js';
import { DEFAULT_FRAMEWORK } from '../lib/framework.js';
import { log } from '../lib/log.js';
import { firstSentence, toKebabCase } from '../lib/names.js';
import { detectPackageManager } from '../lib/package-manager.js';
import {
  findInstalled,
  findNewTokens,
  type PlannedFile,
  planFiles,
  TOKENS_PATH,
  writeFiles,
} from '../lib/plan.js';
import { loadProjectRegistry, type ProjectOptions, resolveCwd } from '../lib/project.js';
import { ask, isInteractive } from '../lib/prompt.js';
import { findComponent, type Registry, type RegistryComponent } from '../lib/registry.js';
import {
  getTokensState,
  hashTokens,
  TOKENS_STATE_LABELS,
  type TokensState,
} from '../lib/tokens.js';
import { createConfig } from './setup.js';

const DOCS_URL = 'https://artui.vandervennet.art/docs/components';

export interface AddOptions extends ProjectOptions {
  all?: boolean;
  overwrite?: boolean;
  yes?: boolean;
  dryRun?: boolean;
  diff?: boolean;
  /** In `init`, picking no component is a valid answer. */
  isOptional?: boolean;
  /**
   * In `update` and `diff`: the shared tokens file is reported on its own line,
   * and `--yes` or `--overwrite` keep it when it was changed locally.
   */
  isUpdate?: boolean;
}

export function registerAdd(program: Command): void {
  program
    .command('add [components...]')
    .description('Copy components into your project. Without a name, pick from a list.')
    .option('-a, --all', 'add every component')
    .option('-o, --overwrite', 'replace files that differ from the registry without asking')
    .option('-y, --yes', 'ask nothing: run init if needed, keep files that differ')
    .option('--dry-run', 'show what would be written, write nothing')
    .option('--diff', 'show the changes to files that differ, write nothing')
    .option('--registry <source>', 'registry URL or local path for this run')
    .option('-c, --cwd <dir>', 'the project directory', process.cwd())
    .action(async (names: string[], options: AddOptions) => {
      const cwd = resolveCwd(options);
      const existing = await readConfigIfPresent(cwd);
      if (!existing) log.info(`No ${CONFIG_FILE} yet, setting up first.`);
      const config = existing ?? (await createConfig(cwd, options));
      await addComponents(cwd, config, names, options);
    });
}

/** Resolves the names (or asks for them), then copies the files. Shared by `add` and `init`. */
export async function addComponents(
  cwd: string,
  config: ArtuiConfig,
  names: readonly string[],
  options: AddOptions,
): Promise<void> {
  const registry = await loadProjectRegistry(config, options);
  const requested = options.all
    ? registry.components.map((component) => component.name)
    : names.length > 0
      ? names
      : await pickComponents(registry, cwd, config, options.isOptional ?? false);
  if (requested.length === 0) {
    log.info('No components added. Add one later with: artui add');
    return;
  }
  // Resolve every name before writing anything, so a typo in the last one writes nothing.
  const components = requested.map((name) => findComponent(registry, name));
  await installComponents(components, cwd, config, options);
}

/** Copies the components' files, asking before it replaces one that differs. Shared with `update`. */
export async function installComponents(
  components: RegistryComponent[],
  cwd: string,
  config: ArtuiConfig,
  options: AddOptions,
): Promise<void> {
  const planned = await planFiles(components, cwd, config);
  const tokens = planned.find((file) => file.path === TOKENS_PATH);
  const tokensState = tokens && getTokensState(tokens, config.tokensHash);
  const label = components.map((component) => toKebabCase(component.name)).join(', ');

  if (options.diff || options.dryRun) {
    const listed = options.isUpdate ? planned.filter((file) => file !== tokens) : planned;
    const separateTokens = options.isUpdate && tokens && tokensState ? tokens : undefined;
    printPreview(listed, Boolean(options.diff), separateTokens, tokensState);
    log.info(`${label}: nothing written.`);
    return;
  }

  const shouldKeepTokens =
    options.isUpdate && options.overwrite && tokensState === 'changed-locally';
  const plan = shouldKeepTokens ? planned.filter((file) => file !== tokens) : planned;
  const fresh = plan.filter((file) => file.kind === 'new');
  const changed = plan.filter((file) => file.kind === 'changed');
  const unchangedCount = plan.length - fresh.length - changed.length;

  const shouldOverwrite = changed.length > 0 && (await confirmOverwrite(changed, options));
  const toWrite = shouldOverwrite ? [...fresh, ...changed] : fresh;
  await writeFiles(toWrite);
  for (const file of toWrite) log.step(file.destRelative);

  const framework = config.framework ?? DEFAULT_FRAMEWORK;
  if (toWrite.length > 0) {
    log.success(`${label}: wrote ${countFiles(toWrite.length)} for ${framework}.`);
  } else if (changed.length === 0) {
    log.success(`${label}: already up to date.`);
  }
  if (toWrite.length > 0 && unchangedCount > 0) {
    log.info(`${countFiles(unchangedCount)} already up to date.`);
  }
  if (changed.length > 0 && !shouldOverwrite) {
    log.warn(
      `Kept ${countFiles(changed.length)} with content that differs from the registry. See the changes with --diff, replace with --overwrite.`,
    );
  }

  if (shouldKeepTokens && tokens) {
    log.warn(
      `Kept ${tokens.destRelative}: it was changed locally. See what changed with: artui diff`,
    );
  }
  if (tokens && (tokens.kind === 'unchanged' || toWrite.includes(tokens))) {
    await recordTokensHash(tokens, cwd, config);
  }

  const newTokens = findNewTokens(fresh);
  if (newTokens) log.info(`Import ${newTokens.destRelative} once from your global stylesheet.`);
  printDependencies(components);
  for (const component of components) {
    log.info(`Docs: ${DOCS_URL}/${toKebabCase(component.name)}`);
  }
}

async function pickComponents(
  registry: Registry,
  cwd: string,
  config: ArtuiConfig,
  isOptional: boolean,
): Promise<string[]> {
  const available = registry.components.map((component) => toKebabCase(component.name));
  if (!isInteractive()) {
    throw new Error(`Name a component: artui add <name>. Available: ${available.join(', ')}`);
  }
  const installed = new Set((await findInstalled(registry, cwd, config)).map((c) => c.name));
  const { picked } = await ask({
    type: 'multiselect',
    name: 'picked',
    message: isOptional
      ? 'Which components do you want to add now?'
      : 'Which components do you want to add?',
    choices: registry.components.map((component, index) => ({
      title: installed.has(component.name)
        ? `${available[index]} ${pc.dim('(installed)')}`
        : (available[index] ?? component.name),
      description: firstSentence(component.description),
      value: component.name,
    })),
    min: isOptional ? 0 : 1,
    instructions: false,
    hint: 'space to select, a for all, enter to confirm',
  });
  return picked as string[];
}

async function confirmOverwrite(changed: PlannedFile[], options: AddOptions): Promise<boolean> {
  if (options.overwrite) return true;
  if (options.yes || !isInteractive()) return false;

  log.warn(`Changed in your project (${countFiles(changed.length)}):`);
  for (const file of changed) log.step(file.destRelative);
  const { action } = await ask({
    type: 'select',
    name: 'action',
    message: 'What should happen to them?',
    choices: [
      { title: 'Keep my versions', value: 'keep' },
      { title: "Replace with the registry's versions (my edits are lost)", value: 'replace' },
      { title: 'Show the changes first', value: 'diff' },
    ],
    initial: 0,
  });
  if (action !== 'diff') return action === 'replace';

  printPreview(changed, true);
  const { replace } = await ask({
    type: 'confirm',
    name: 'replace',
    message: "Replace with the registry's versions? Your edits are lost.",
    initial: false,
  });
  return Boolean(replace);
}

// The tokens file matches the registry now, so a later `update --yes` may replace it.
async function recordTokensHash(
  tokens: PlannedFile,
  cwd: string,
  config: ArtuiConfig,
): Promise<void> {
  const tokensHash = hashTokens(tokens.content);
  if (config.tokensHash === tokensHash) return;
  await writeConfig({ ...config, tokensHash }, cwd);
}

function printPreview(
  files: PlannedFile[],
  withDiff: boolean,
  tokens?: PlannedFile,
  tokensState?: TokensState,
): void {
  const fresh = files.filter((file) => file.kind === 'new');
  const changed = files.filter((file) => file.kind === 'changed');
  for (const file of fresh) log.step(`${file.destRelative} ${pc.green('(new)')}`);
  for (const file of changed) {
    log.step(`${file.destRelative} ${pc.yellow('(differs)')}`);
    if (withDiff) printDiff(file);
  }
  if (tokens && tokensState) {
    log.info(`tokens: ${TOKENS_STATE_LABELS[tokensState]} (${tokens.destRelative})`);
    if (withDiff && tokens.kind === 'changed') printDiff(tokens);
  }
  const isTokensCurrent = !tokensState || tokensState === 'up-to-date';
  if (fresh.length + changed.length === 0 && isTokensCurrent) {
    log.success('Everything is up to date.');
  }
}

function printDiff(file: PlannedFile): void {
  for (const line of formatDiff(diffLines(file.existing ?? '', file.content))) {
    const paint = line.startsWith('+') ? pc.green : line.startsWith('-') ? pc.red : pc.dim;
    process.stdout.write(`    ${paint(line)}\n`);
  }
}

function printDependencies(components: RegistryComponent[]): void {
  const dependencies = Object.entries(
    Object.assign({}, ...components.map((component) => component.dependencies ?? {})) as Record<
      string,
      string
    >,
  );
  if (dependencies.length === 0) return;

  const manager = detectPackageManager(process.env.npm_config_user_agent);
  const install = manager === 'npm' ? 'npm install' : `${manager} add`;
  const packages = dependencies.map(([name, version]) => `${name}@${version}`).join(' ');
  log.info(`Install what they need: ${install} ${packages}`);
}

function countFiles(count: number): string {
  return count === 1 ? '1 file' : `${count} files`;
}

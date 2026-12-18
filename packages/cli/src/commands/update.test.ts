import { mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { type ArtuiConfig, CONFIG_FILE, readConfigIfPresent } from '../lib/config.js';
import type { Registry } from '../lib/registry.js';
import { hashTokens } from '../lib/tokens.js';
import { installComponents } from './add.js';
import { runUpdate } from './update.js';

const OLD_TOKENS = ':root { --artui-bg: #fff; }\n';
const NEW_TOKENS = ':root { --artui-bg: white; }\n';
const EDITED_TOKENS = ':root { --artui-bg: red; }\n';
const TOKENS_ON_DISK = 'lib/artui/artui-tokens.css';

let cwd: string;

beforeEach(async () => {
  vi.spyOn(process.stdout, 'write').mockReturnValue(true);
  vi.spyOn(process.stderr, 'write').mockReturnValue(true);
  cwd = await mkdtemp(join(tmpdir(), 'artui-update-'));
  const registry: Registry = {
    $schema: '',
    version: '1.0.0',
    generatedAt: '',
    components: [
      {
        name: 'Dialog',
        description: '',
        status: 'stable',
        files: ['dialog-element.ts'],
        fileContents: [
          { path: 'components/dialog/dialog-element.ts', content: 'export {};\n' },
          { path: 'styles/artui-tokens.css', content: NEW_TOKENS },
        ],
        props: [],
        accessibility: [],
        examples: [],
      },
    ],
  };
  await writeFile(join(cwd, 'registry.json'), JSON.stringify(registry));
});

async function install(tokensOnDisk: string, tokensHash?: string): Promise<ArtuiConfig> {
  const config: ArtuiConfig = {
    registry: join(cwd, 'registry.json'),
    paths: { components: 'components/ui', lib: 'lib/artui', hooks: 'hooks/artui' },
    framework: 'html',
    tokensHash,
  };
  const registry = JSON.parse(await readFile(config.registry, 'utf8')) as Registry;
  await installComponents(registry.components, cwd, config, {});
  // Written after the install, which records its own hash, to set the state under test.
  await writeFile(join(cwd, TOKENS_ON_DISK), tokensOnDisk);
  await writeFile(join(cwd, CONFIG_FILE), JSON.stringify(config));
  return config;
}

describe('update --yes', () => {
  it('keeps a tokens file changed since the CLI wrote it', async () => {
    await install(EDITED_TOKENS, hashTokens(OLD_TOKENS));

    await runUpdate([], { cwd, overwrite: true });

    expect(await readFile(join(cwd, TOKENS_ON_DISK), 'utf8')).toBe(EDITED_TOKENS);
  });

  it('keeps a differing tokens file when the config records no hash', async () => {
    await install(OLD_TOKENS);

    await runUpdate([], { cwd, overwrite: true });

    expect(await readFile(join(cwd, TOKENS_ON_DISK), 'utf8')).toBe(OLD_TOKENS);
  });

  it('takes the newer tokens when nobody edited the file', async () => {
    await install(OLD_TOKENS, hashTokens(OLD_TOKENS));

    await runUpdate([], { cwd, overwrite: true });

    expect(await readFile(join(cwd, TOKENS_ON_DISK), 'utf8')).toBe(NEW_TOKENS);
  });

  it('records the hash of the tokens it wrote', async () => {
    await install(OLD_TOKENS, hashTokens(OLD_TOKENS));

    await runUpdate([], { cwd, overwrite: true });

    expect((await readConfigIfPresent(cwd))?.tokensHash).toBe(hashTokens(NEW_TOKENS));
  });
});

describe('add --overwrite', () => {
  it('still replaces an edited tokens file', async () => {
    const config = await install(EDITED_TOKENS, hashTokens(OLD_TOKENS));
    const registry = JSON.parse(await readFile(config.registry, 'utf8')) as Registry;

    await installComponents(registry.components, cwd, config, { overwrite: true });

    expect(await readFile(join(cwd, TOKENS_ON_DISK), 'utf8')).toBe(NEW_TOKENS);
  });
});

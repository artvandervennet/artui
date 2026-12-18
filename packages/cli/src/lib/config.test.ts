import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { CONFIG_FIELDS, DEFAULT_CONFIG, PATH_FIELDS } from './config.js';

interface JsonSchema {
  properties: Record<string, JsonSchema>;
}

// The docs site serves this file at the `$schema` URL every components.json names.
const schema = JSON.parse(
  readFileSync(new URL('../../../../apps/docs/public/schema.json', import.meta.url), 'utf8'),
) as JsonSchema;

function sorted(list: readonly string[]): string[] {
  return [...list].sort();
}

describe('schema.json', () => {
  it('describes every field of the config', () => {
    expect(sorted(Object.keys(schema.properties))).toEqual(sorted(CONFIG_FIELDS));
  });

  it('describes every path of the config', () => {
    expect(sorted(Object.keys(schema.properties.paths?.properties ?? {}))).toEqual(
      sorted(PATH_FIELDS),
    );
  });
});

describe('DEFAULT_CONFIG', () => {
  it('leaves out the global stylesheet nothing reads', () => {
    expect(DEFAULT_CONFIG).not.toHaveProperty('style');
  });
});

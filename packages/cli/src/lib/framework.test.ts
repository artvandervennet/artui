import { describe, expect, it } from 'vitest';

import { detectFramework, isFramework } from './framework.js';

describe('detectFramework', () => {
  it('finds React in dependencies', () => {
    expect(detectFramework({ dependencies: { react: '^19.0.0' } })).toBe('react');
  });

  it('finds Vue in dependencies', () => {
    expect(detectFramework({ dependencies: { vue: '^3.5.0' } })).toBe('vue');
  });

  it('finds Svelte in devDependencies', () => {
    expect(detectFramework({ devDependencies: { svelte: '^5.0.0' } })).toBe('svelte');
  });

  it('finds Angular by its core package', () => {
    expect(detectFramework({ dependencies: { '@angular/core': '^20.0.0' } })).toBe('angular');
  });

  it('falls back to html when no framework is installed', () => {
    expect(detectFramework({ dependencies: { lodash: '^4.0.0' } })).toBe('html');
  });

  it('falls back to html for an empty package.json', () => {
    expect(detectFramework({})).toBe('html');
  });
});

describe('isFramework', () => {
  it('accepts a framework the registry has a layer or elements for', () => {
    expect(isFramework('svelte')).toBe(true);
  });

  it('rejects any other word', () => {
    expect(isFramework('solid')).toBe(false);
  });
});

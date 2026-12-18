import { describe, expect, it } from 'vitest';

import { detectFramework, getDefaultPaths, isFramework } from './framework.js';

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

  it('finds Vue in a Nuxt project that does not list vue', () => {
    expect(detectFramework({ dependencies: { nuxt: '^4.0.0' } })).toBe('vue');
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

describe('getDefaultPaths', () => {
  it('puts components in app/ in a Nuxt 4 project', () => {
    expect(
      getDefaultPaths({ dependencies: { nuxt: '^4.0.0' } }, ['app', 'public']).components,
    ).toBe('app/components/ui');
  });

  it('puts the helpers in app/ in a Nuxt 4 project', () => {
    expect(getDefaultPaths({ dependencies: { nuxt: '^4.0.0' } }, ['app', 'public']).lib).toBe(
      'app/lib/artui',
    );
  });

  it('keeps the root paths in a Nuxt project without app/', () => {
    expect(getDefaultPaths({ dependencies: { nuxt: '^3.0.0' } }, ['pages']).components).toBe(
      'components/ui',
    );
  });

  it('puts components in src/ when the project has one', () => {
    expect(getDefaultPaths({ dependencies: { react: '^19.0.0' } }, ['src']).components).toBe(
      'src/components/ui',
    );
  });

  it('puts the helpers in src/ when the project has one', () => {
    expect(getDefaultPaths({ dependencies: { react: '^19.0.0' } }, ['src']).lib).toBe(
      'src/lib/artui',
    );
  });

  it('ignores app/ in a project that is not Nuxt', () => {
    expect(getDefaultPaths({ dependencies: { next: '^16.0.0' } }, ['app']).components).toBe(
      'components/ui',
    );
  });

  it('keeps the root paths without a source folder', () => {
    expect(getDefaultPaths({}, []).lib).toBe('lib/artui');
  });
});

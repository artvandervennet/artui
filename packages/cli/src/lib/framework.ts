import { posix } from 'node:path';

import type { ArtuiConfig } from './config.js';

export const FRAMEWORKS = ['react', 'vue', 'svelte', 'angular', 'html'] as const;

export type Framework = (typeof FRAMEWORKS)[number];

/** Assumed when `components.json` predates the `framework` field. */
export const DEFAULT_FRAMEWORK: Framework = 'react';

export function isFramework(value: string): value is Framework {
  return (FRAMEWORKS as readonly string[]).includes(value);
}

export interface PackageJson {
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
}

const FRAMEWORK_PACKAGES: ReadonlyArray<[packageName: string, framework: Framework]> = [
  ['react', 'react'],
  ['vue', 'vue'],
  // Nuxt brings Vue in itself, so its package.json need not list vue.
  ['nuxt', 'vue'],
  ['svelte', 'svelte'],
  ['@angular/core', 'angular'],
];

/** Picks the framework from a project's dependencies; `html` when none is found. */
export function detectFramework(packageJson: PackageJson): Framework {
  const installed = getInstalled(packageJson);
  const match = FRAMEWORK_PACKAGES.find(([packageName]) => packageName in installed);
  return match ? match[1] : 'html';
}

/**
 * The paths `init` proposes, inside the folder that holds the project's
 * source: `app/` in Nuxt 4, else `src/` when there is one, else the root.
 * `directories` are the names of the folders at the project root.
 */
export function getDefaultPaths(
  packageJson: PackageJson,
  directories: readonly string[],
): ArtuiConfig['paths'] {
  const root = getSourceRoot(packageJson, directories);
  const lib = posix.join(root, 'lib/artui');
  return {
    components: posix.join(root, 'components/ui'),
    lib,
    hooks: posix.join(root, 'hooks/artui'),
    styles: lib,
  };
}

// Only Nuxt reads `app/` as its source folder; in Next.js `app/` holds routes.
function getSourceRoot(packageJson: PackageJson, directories: readonly string[]): string {
  const isNuxt = 'nuxt' in getInstalled(packageJson);
  if (isNuxt) return directories.includes('app') ? 'app' : '';
  return directories.includes('src') ? 'src' : '';
}

function getInstalled(packageJson: PackageJson): Record<string, string> {
  return { ...packageJson.dependencies, ...packageJson.devDependencies };
}

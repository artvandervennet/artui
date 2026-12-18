export const FRAMEWORKS = ['react', 'vue', 'svelte', 'angular', 'html'] as const;

export type Framework = (typeof FRAMEWORKS)[number];

/** Assumed when `components.json` predates the `framework` field. */
export const DEFAULT_FRAMEWORK: Framework = 'react';

export function isFramework(value: string): value is Framework {
  return (FRAMEWORKS as readonly string[]).includes(value);
}

interface PackageJson {
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
}

const FRAMEWORK_PACKAGES: ReadonlyArray<[packageName: string, framework: Framework]> = [
  ['react', 'react'],
  ['vue', 'vue'],
  ['svelte', 'svelte'],
  ['@angular/core', 'angular'],
];

/** Picks the framework from a project's dependencies; `html` when none is found. */
export function detectFramework(packageJson: PackageJson): Framework {
  const installed = { ...packageJson.dependencies, ...packageJson.devDependencies };
  const match = FRAMEWORK_PACKAGES.find(([packageName]) => packageName in installed);
  return match ? match[1] : 'html';
}

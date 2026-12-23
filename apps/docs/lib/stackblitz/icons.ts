import type { Framework } from '../framework';

/** The icon library the examples use: one package per framework. */
export const ICON_PACKAGES: Record<Framework, string> = {
  html: 'lucide',
  react: 'lucide-react',
  vue: '@lucide/vue',
  svelte: '@lucide/svelte',
  angular: '@lucide/angular',
};

const ICON_VERSION = '^1.95.0';

/** The icon package as a dependency, when the code imports from it. */
export function getIconDependencies(framework: Framework, code: string): Record<string, string> {
  const name = ICON_PACKAGES[framework];
  return new RegExp(`from\\s+['"]${name}(/[^'"]*)?['"]`).test(code) ? { [name]: ICON_VERSION } : {};
}

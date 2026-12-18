export type PackageManager = 'npm' | 'pnpm' | 'yarn' | 'bun';

const KNOWN: readonly PackageManager[] = ['pnpm', 'yarn', 'bun'];

/**
 * The package manager that started the CLI, from the `npm_config_user_agent`
 * it sets (`pnpm/10.4.0 npm/? node/…`). npm when the variable is missing.
 */
export function detectPackageManager(userAgent: string | undefined): PackageManager {
  const name = userAgent?.split('/')[0];
  return KNOWN.find((manager) => manager === name) ?? 'npm';
}

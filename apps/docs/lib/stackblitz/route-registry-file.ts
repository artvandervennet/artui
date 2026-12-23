/**
 * Where a registry file lands in the StackBlitz project, and the imports it needs there. Mirrors
 * `route` and `rewriteImports` in packages/cli/src/lib/file-router.ts for a project whose
 * components.json has these paths, so a sample imports the files exactly as in an installed project.
 */

const PATHS = {
  components: 'src/components/ui',
  lib: 'src/lib/artui',
  hooks: 'src/hooks/artui',
  styles: 'src/styles',
} as const;

export function routeRegistryFile(registryPath: string): string {
  if (registryPath.startsWith('components/')) {
    return joinPath(PATHS.components, registryPath.replace(/^components\/[^/]+\//, ''));
  }
  if (registryPath.startsWith('lib/')) {
    return joinPath(PATHS.lib, registryPath.slice('lib/'.length));
  }
  if (registryPath.startsWith('hooks/')) {
    return joinPath(PATHS.hooks, registryPath.slice('hooks/'.length));
  }
  if (registryPath.startsWith('styles/')) {
    return joinPath(PATHS.styles, registryPath.slice('styles/'.length));
  }
  return registryPath;
}

export function rewriteRegistryImports(content: string, registryPath: string): string {
  if (!registryPath.startsWith('components/')) return content;

  const sourceDir = routeRegistryFile(registryPath).split('/').slice(0, -1).join('/');
  return content.replace(
    /(from\s+['"])(?:\.\.\/)+(lib|hooks)\/([^'"]+)(['"])/g,
    (_match, lead: string, kind: 'lib' | 'hooks', name: string, trail: string) => {
      const relative = toRelativePath(sourceDir, joinPath(PATHS[kind], name));
      return `${lead}${relative.startsWith('.') ? relative : `./${relative}`}${trail}`;
    },
  );
}

function joinPath(base: string, rest: string): string {
  return `${base}/${rest}`;
}

function toRelativePath(fromDir: string, to: string): string {
  const from = fromDir.split('/');
  const target = to.split('/');
  let shared = 0;
  while (shared < from.length && shared < target.length && from[shared] === target[shared]) {
    shared += 1;
  }
  return [...from.slice(shared).map(() => '..'), ...target.slice(shared)].join('/');
}

import { describe, expect, it } from 'vitest';

import { detectPackageManager } from './package-manager.js';

describe('detectPackageManager', () => {
  it('reads pnpm from the user agent of pnpm dlx', () => {
    expect(detectPackageManager('pnpm/10.4.0 npm/? node/v22.0.0 darwin arm64')).toBe('pnpm');
  });

  it('reads yarn from the user agent of yarn dlx', () => {
    expect(detectPackageManager('yarn/4.5.0 npm/? node/v22.0.0 darwin arm64')).toBe('yarn');
  });

  it('reads bun from the user agent of bunx', () => {
    expect(detectPackageManager('bun/1.2.0 npm/? node/v22.0.0 darwin arm64')).toBe('bun');
  });

  it('falls back to npm when there is no user agent', () => {
    expect(detectPackageManager(undefined)).toBe('npm');
  });
});

import { renderHook } from '@testing-library/react';
import { createContext } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useRequiredContext } from '../../lib/use-required-context';

import type { ReactNode } from 'react';

const ProbeContext = createContext<{ name: string } | null>(null);
const MESSAGE = '[artui] <Probe.Part> must be rendered inside <Probe>.';

describe('useRequiredContext', () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    // React logs the error a render throws; the assertion is on the throw.
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    errorSpy.mockRestore();
  });

  it('returns the value of the nearest provider', () => {
    const value = { name: 'probe' };
    const wrapper = ({ children }: { children: ReactNode }) => (
      <ProbeContext.Provider value={value}>{children}</ProbeContext.Provider>
    );

    const { result } = renderHook(() => useRequiredContext(ProbeContext, MESSAGE), { wrapper });

    expect(result.current).toBe(value);
  });

  it('throws the message outside a provider', () => {
    expect(() => renderHook(() => useRequiredContext(ProbeContext, MESSAGE))).toThrow(MESSAGE);
  });
});

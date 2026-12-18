import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { useOpenChange } from '../../lib/use-element-event';

describe('useOpenChange', () => {
  it('passes the new open state from artui-open-change', () => {
    const element = document.createElement('artui-menu');
    const handleOpenChange = vi.fn();
    renderHook(() => useOpenChange({ current: element }, handleOpenChange));

    element.dispatchEvent(new CustomEvent('artui-open-change', { detail: { open: true } }));

    expect(handleOpenChange).toHaveBeenCalledWith(true);
  });
});

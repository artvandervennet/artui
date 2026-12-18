import { describe, expect, it } from 'vitest';

import { withClassName } from '../../lib/class-name';

describe('withClassName', () => {
  it('appends the consumer class', () => {
    expect(withClassName('artui-dialog', 'wide')).toBe('artui-dialog wide');
  });

  it('keeps the base class alone without one', () => {
    expect(withClassName('artui-dialog', undefined)).toBe('artui-dialog');
  });

  it('ignores an empty class', () => {
    expect(withClassName('artui-dialog', '')).toBe('artui-dialog');
  });
});

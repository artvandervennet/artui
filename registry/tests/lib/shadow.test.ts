import { describe, expect, it } from 'vitest';

import { adoptStyles, attachSlottedShadow } from '../../lib/shadow';

describe('shadow', () => {
  describe('attachSlottedShadow', () => {
    it('puts a slot in the new root', () => {
      const host = document.createElement('div');

      const root = attachSlottedShadow(host);

      expect(root.querySelector('slot')).not.toBeNull();
    });

    it('returns the existing root on a second call', () => {
      const host = document.createElement('div');
      const root = attachSlottedShadow(host);

      expect(attachSlottedShadow(host)).toBe(root);
    });
  });

  describe('adoptStyles', () => {
    it('adopts a sheet with the css text', () => {
      const root = document.createElement('div').attachShadow({ mode: 'open' });

      adoptStyles(root, '.probe { color: red; }');

      expect(root.adoptedStyleSheets[0]?.cssRules[0]?.cssText).toBe('.probe { color: red; }');
    });

    it('shares one sheet between roots with the same css text', () => {
      const first = document.createElement('div').attachShadow({ mode: 'open' });
      const second = document.createElement('div').attachShadow({ mode: 'open' });

      adoptStyles(first, '.shared { color: blue; }');
      adoptStyles(second, '.shared { color: blue; }');

      expect(second.adoptedStyleSheets[0]).toBe(first.adoptedStyleSheets[0]);
    });
  });
});

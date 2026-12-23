import { beforeEach, describe, expect, it } from 'vitest';

import { getNavigationTarget } from '../../lib/roving-focus';

describe('roving-focus', () => {
  describe('getNavigationTarget', () => {
    let items: HTMLButtonElement[];

    beforeEach(() => {
      items = ['Apple', 'Banana', 'Blueberry'].map((text) => {
        const button = document.createElement('button');
        button.textContent = text;
        return button;
      });
    });

    it('moves to the next item on ArrowDown', () => {
      expect(getNavigationTarget(items, items[0] ?? null, new KeyboardEvent('keydown', { key: 'ArrowDown' }))).toBe(
        items[1],
      );
    });

    it('stays on the last item when looping is off', () => {
      const last = items[2] ?? null;

      expect(getNavigationTarget(items, last, new KeyboardEvent('keydown', { key: 'ArrowDown' }), { shouldLoop: false })).toBe(
        last,
      );
    });

    it('moves to the previous item on ArrowRight in a right-to-left row', () => {
      const event = new KeyboardEvent('keydown', { key: 'ArrowRight' });

      const target = getNavigationTarget(items, items[1] ?? null, event, { orientation: 'horizontal', isRtl: true });

      expect(target).toBe(items[0]);
    });

    it('keeps ArrowDown moving forward in a right-to-left list', () => {
      const event = new KeyboardEvent('keydown', { key: 'ArrowDown' });

      const target = getNavigationTarget(items, items[0] ?? null, event, { orientation: 'both', isRtl: true });

      expect(target).toBe(items[1]);
    });

    it('moves to the next item that starts with a typed letter', () => {
      expect(getNavigationTarget(items, items[1] ?? null, new KeyboardEvent('keydown', { key: 'b' }))).toBe(items[2]);
    });

    it('does not search on Space', () => {
      expect(getNavigationTarget(items, items[0] ?? null, new KeyboardEvent('keydown', { key: ' ' }))).toBeNull();
    });

    it('does not search on a shortcut with Ctrl', () => {
      expect(getNavigationTarget(items, items[0] ?? null, new KeyboardEvent('keydown', { key: 'b', ctrlKey: true }))).toBeNull();
    });
  });
});

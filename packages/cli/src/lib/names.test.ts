import { describe, expect, it } from 'vitest';

import { firstSentence, suggestName, toKebabCase } from './names.js';

describe('toKebabCase', () => {
  it('splits a PascalCase registry name at each capital', () => {
    expect(toKebabCase('DropdownMenu')).toBe('dropdown-menu');
  });

  it('lowercases a one-word name', () => {
    expect(toKebabCase('Image')).toBe('image');
  });
});

describe('suggestName', () => {
  const names = ['accordion', 'dialog', 'dropdown-menu'];

  it('finds the name a typo was meant to be', () => {
    expect(suggestName('acordion', names)).toBe('accordion');
  });

  it('finds a name from its first letters', () => {
    expect(suggestName('drop', names)).toBe('dropdown-menu');
  });

  it('suggests nothing for a word that resembles no name', () => {
    expect(suggestName('tooltip', names)).toBeUndefined();
  });
});

describe('firstSentence', () => {
  it('keeps only the first sentence of a description', () => {
    expect(firstSentence('Wraps one <img>. In React a missing alt is a type error.')).toBe(
      'Wraps one <img>.',
    );
  });

  it('keeps a description of one sentence whole', () => {
    expect(firstSentence('Wraps one <img>.')).toBe('Wraps one <img>.');
  });
});

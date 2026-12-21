import { describe, expect, it } from 'vitest';

import {
  formatNumber,
  getInputMode,
  getStepped,
  isOnStepGrid,
  parseNumber,
} from '../../components/number-field/number-field-format';

describe('parseNumber', () => {
  it('reads a decimal comma in nl-BE', () => {
    expect(parseNumber('1,5', 'nl-BE')).toEqual({ value: 1.5 });
  });

  it('reads a decimal point in en-US', () => {
    expect(parseNumber('1.5', 'en-US')).toEqual({ value: 1.5 });
  });

  it('reads group separators in nl-BE', () => {
    expect(parseNumber('1.234,5', 'nl-BE')).toEqual({ value: 1234.5 });
  });

  it('reads group separators in en-US', () => {
    expect(parseNumber('1,234.5', 'en-US')).toEqual({ value: 1234.5 });
  });

  it('reads a separator that cannot be a group separator as the decimal one', () => {
    expect(parseNumber('1.5', 'nl-BE')).toEqual({ value: 1.5 });
  });

  it('reads a comma as the decimal separator in en-US when it cannot group', () => {
    expect(parseNumber('1,5', 'en-US')).toEqual({ value: 1.5 });
  });

  it('reads a separator before exactly three digits as a group separator', () => {
    expect(parseNumber('1.500', 'nl-BE')).toEqual({ value: 1500 });
  });

  it('reads the narrow no-break space French groups with', () => {
    expect(parseNumber('1\u202f234,5', 'fr-FR')).toEqual({ value: 1234.5 });
  });

  it('reads a plain space as a group separator', () => {
    expect(parseNumber('1 234,5', 'fr-FR')).toEqual({ value: 1234.5 });
  });

  it('reads a minus sign', () => {
    expect(parseNumber('-2,5', 'nl-BE')).toEqual({ value: -2.5 });
  });

  it('reads the typographic minus sign', () => {
    expect(parseNumber('\u22122', 'en-US')).toEqual({ value: -2 });
  });

  it('reads a plus sign', () => {
    expect(parseNumber('+2', 'en-US')).toEqual({ value: 2 });
  });

  it('reads a leading decimal separator', () => {
    expect(parseNumber(',5', 'nl-BE')).toEqual({ value: 0.5 });
  });

  it('reads a trailing decimal separator, as typing leaves it', () => {
    expect(parseNumber('1,', 'nl-BE')).toEqual({ value: 1 });
  });

  it('reads the digits of the locale', () => {
    expect(parseNumber('١٢', 'ar-EG')).toEqual({ value: 12 });
  });

  it('ignores spaces around the number', () => {
    expect(parseNumber('  7 ', 'en-US')).toEqual({ value: 7 });
  });

  it('reads empty text as no value', () => {
    expect(parseNumber('', 'en-US')).toEqual({ value: null });
  });

  it('rejects letters', () => {
    expect(parseNumber('12abc', 'en-US')).toEqual({ value: null, isBad: true });
  });

  it('rejects exponent notation', () => {
    expect(parseNumber('1e3', 'en-US')).toEqual({ value: null, isBad: true });
  });

  it('rejects a lone sign', () => {
    expect(parseNumber('-', 'en-US')).toEqual({ value: null, isBad: true });
  });

  it('rejects two decimal separators', () => {
    expect(parseNumber('1,2,5', 'nl-BE')).toEqual({ value: null, isBad: true });
  });

  it('rejects a group separator after the decimal one', () => {
    expect(parseNumber('1,234.5', 'nl-BE')).toEqual({ value: null, isBad: true });
  });

  it('rejects groups of the wrong size', () => {
    expect(parseNumber('12.34.567', 'nl-BE')).toEqual({ value: null, isBad: true });
  });

  it('rejects a number too large to hold exactly', () => {
    expect(parseNumber('12345678901234567890', 'en-US')).toEqual({ value: null, isBad: true });
  });
});

describe('formatNumber', () => {
  it('writes a decimal comma in nl-BE', () => {
    expect(formatNumber(1.5, 'nl-BE')).toBe('1,5');
  });

  it('groups thousands', () => {
    expect(formatNumber(1234.5, 'en-US')).toBe('1,234.5');
  });

  it('keeps every decimal of the value', () => {
    expect(formatNumber(0.125, 'en-US')).toBe('0.125');
  });

  it('writes as many decimals as the step has', () => {
    expect(formatNumber(12.5, 'nl-BE', 0.01)).toBe('12,50');
  });

  it('writes no float noise', () => {
    expect(formatNumber(0.1 + 0.2, 'en-US', 0.1)).toBe('0.3');
  });
});

describe('getStepped', () => {
  it('adds one step', () => {
    expect(getStepped(2, 1, { step: 1 })).toBe(3);
  });

  it('subtracts a decimal step without float noise', () => {
    expect(getStepped(0.3, -1, { step: 0.1 })).toBe(0.2);
  });

  it('snaps a value off the grid up to the next step', () => {
    expect(getStepped(2.3, 1, { step: 1 })).toBe(3);
  });

  it('snaps a value off the grid down to the previous step', () => {
    expect(getStepped(2.3, -1, { step: 1 })).toBe(2);
  });

  it('counts steps from min', () => {
    expect(getStepped(1, 1, { min: 1, step: 5 })).toBe(6);
  });

  it('stops at max', () => {
    expect(getStepped(9, 10, { max: 10, step: 1 })).toBe(10);
  });

  it('stops at min', () => {
    expect(getStepped(1, -10, { min: 0, step: 1 })).toBe(0);
  });

  it('starts an empty field at 0', () => {
    expect(getStepped(null, 1, { step: 1 })).toBe(0);
  });

  it('starts an empty field at min when 0 is below it', () => {
    expect(getStepped(null, 1, { min: 5, step: 1 })).toBe(5);
  });

  it('starts an empty field at max when 0 is above it', () => {
    expect(getStepped(null, -1, { max: -5, step: 1 })).toBe(-5);
  });
});

describe('isOnStepGrid', () => {
  it('accepts a decimal multiple of the step', () => {
    expect(isOnStepGrid(0.3, { step: 0.1 })).toBe(true);
  });

  it('rejects a value between two steps', () => {
    expect(isOnStepGrid(7, { min: 0, step: 5 })).toBe(false);
  });

  it('counts the grid from min', () => {
    expect(isOnStepGrid(6, { min: 1, step: 5 })).toBe(true);
  });
});

describe('getInputMode', () => {
  it('asks for a keypad of digits for whole numbers from 0', () => {
    expect(getInputMode(0, 1)).toBe('numeric');
  });

  it('asks for a keypad with a decimal separator for a decimal step', () => {
    expect(getInputMode(0, 0.5)).toBe('decimal');
  });

  it('asks for the text keyboard when the number can be negative, which has a minus key', () => {
    expect(getInputMode(-10, 1)).toBeUndefined();
  });

  it('asks for the text keyboard without min', () => {
    expect(getInputMode(undefined, 1)).toBeUndefined();
  });
});

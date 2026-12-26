/** "12,5" typed in a number box must read as 12.5 and not as 125, while "1,234" stays 1234. */

import { expect, it } from 'vitest';
import { readNumber } from '../../src/lib/readNumber';

it.each([
  ['1234', '1234'],
  ['12.5', '12.5'],
  ['1.234', '1.234'],
  ['.5', '.5'],
  ['12.', '12'],
  // One comma and exactly three digits after 1 to 999: thousands
  ['1,234', '1234'],
  ['12,500', '12500'],
  ['-1,234', '-1234'],
  // Any other single comma: decimal
  ['12,5', '12.5'],
  ['0,75', '0.75'],
  ['0,750', '0.750'],
  ['1,2345', '1.2345'],
  ['1234,567', '1234.567'],
  [',5', '.5'],
  ['12,', '12'],
  // Two or more commas: thousands, also the Indian groups
  ['1,234,567', '1234567'],
  ['1,00,000', '100000'],
  // Both signs: the last one is the decimal
  ['1,234.5', '1234.5'],
  ['1.234,5', '1234.5'],
  ['1.234.567', '1234567'],
  ['1 234,5', '1234.5'],
  ['£1,234.50', '1234.50'],
  ['\u22125', '-5'],
  // No number yet
  ['', ''],
  ['-', ''],
  [',', ''],
  ['abc', ''],
  ['1.2.3', ''],
])('reads "%s" as "%s"', (typed, number) => {
  expect(readNumber(typed)).toBe(number);
});

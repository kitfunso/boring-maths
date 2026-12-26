/** A big amount ran over the edge of its card: the text size now follows the longest word. */

import { expect, it } from 'vitest';
import { fitPercent } from '../../src/components/ui/calculator/FitText';

it.each([
  ['$1,567', 25],
  ['$12,345,678,901', 10],
  ['Blue-Green (low-medium)', 21.4],
])('sizes "%s" by its longest word', (text, percent) => {
  expect(fitPercent(text)).toBe(percent);
});

/** The formulas and limits come from adults, so each tool must say who it is not for. */

import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/preact';
import type { ComponentType } from 'preact';
import BMICalculator from '../../src/components/calculators/BMICalculator/BMICalculator';
import CalorieCalculator from '../../src/components/calculators/CalorieCalculator/CalorieCalculator';
import MacroCalculator from '../../src/components/calculators/MacroCalculator/MacroCalculator';
import TDEECalculator from '../../src/components/calculators/TDEECalculator/TDEECalculator';

describe('health tools for adults', () => {
  it.each<[string, ComponentType, string]>([
    ['BMI', BMICalculator, 'adults aged 18 and over'],
    ['Calorie', CalorieCalculator, 'adults who are not pregnant or breastfeeding'],
    ['TDEE', TDEECalculator, 'adults who are not pregnant or breastfeeding'],
    ['Macro', MacroCalculator, 'adults who are not pregnant or breastfeeding'],
  ])('%s says who it is for', (_name, Calculator, text) => {
    const { container } = render(<Calculator />);
    expect(container.textContent?.replace(/\s+/g, ' ')).toContain(text);
  });
});

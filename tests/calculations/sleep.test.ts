import { describe, it, expect } from 'vitest';
import {
  bestOption,
  calculateNapTimes,
  calculateSleepTimes,
} from '../../src/components/calculators/SleepCalculator/calculations';
import {
  getDefaultInputs,
  type SleepInputs,
} from '../../src/components/calculators/SleepCalculator/types';

const run = (change: Partial<SleepInputs> = {}) =>
  calculateSleepTimes({ ...getDefaultInputs(), ...change }).recommendations;

describe('SleepCalculator', () => {
  it('counts back from 7:00 AM over midnight', () => {
    expect(run().map((r) => [r.cycles, r.bedTime, r.quality])).toEqual([
      [6, '9:45 PM', 'good'],
      [5, '11:15 PM', 'optimal'],
      [4, '12:45 AM', 'fair'],
    ]);
  });

  it('shares the optimal option, not the 6 hours that the tool calls fair', () => {
    const best = bestOption(run({ mode: 'bedTime' }));
    expect([best?.wakeTime, best?.sleepDuration, best?.quality]).toEqual([
      '6:45 AM',
      '7h 30m',
      'optimal',
    ]);
    expect(bestOption(run())?.bedTime).toBe('11:15 PM');
    expect(bestOption(run({ ageGroup: 'teen' }))?.sleepDuration).toBe('9h');
    expect(bestOption([])).toBeUndefined();
  });

  it('says that a 45-minute nap can end in deep sleep, as the page does', () => {
    const naps = calculateNapTimes('13:00', 15);
    expect(naps.map((n) => n.wakeTime)).toEqual(['1:35 PM', '2:00 PM', '2:45 PM']);
    expect(naps[1].benefit).toContain('deep sleep');
  });

  it('gives no options while the time is empty', () => {
    expect(run({ wakeTime: '' })).toEqual([]);
    expect(run({ mode: 'bedTime', bedTime: '' })).toEqual([]);
  });
});

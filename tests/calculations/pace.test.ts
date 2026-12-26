import { describe, it, expect } from 'vitest';
import {
  calculatePace,
  convertUnits,
} from '../../src/components/calculators/PaceCalculator/calculations';
import {
  getDefaultInputs,
  type PaceCalculatorInputs,
} from '../../src/components/calculators/PaceCalculator/types';

const run = (change: Partial<PaceCalculatorInputs> = {}) =>
  calculatePace({ ...getDefaultInputs(), ...change });

describe('PaceCalculator', () => {
  it('gives 5:00 per km for 10 km in 50 minutes', () => {
    const r = run();
    expect([r.pacePerKm, r.pacePerMile, r.speedKmh, r.speedMph]).toEqual([
      '5:00',
      '8:03',
      '12',
      '7.5',
    ]);
    expect(r.splits.map((s) => s.time)).toEqual(['5:00', '25:00', '50:00', '1:45:29', '3:30:59']);
  });

  it('shows 5:00, not 4:60, for 10 km in 49:59', () => {
    const r = run({ minutes: 49, seconds: 59 });
    expect(r.pacePerKm).toBe('5:00');
    expect(r.splits.map((s) => s.time).slice(0, 3)).toEqual(['5:00', '25:00', '49:59']);
  });

  it('never shows 60 seconds or 60 minutes for any time up to 5 hours', () => {
    for (let t = 1; t <= 18000; t += 7) {
      const r = run({ hours: Math.floor(t / 3600), minutes: 0, seconds: t % 3600 });
      const all = [r.pacePerKm, r.pacePerMile, r.totalTime, ...r.splits.map((s) => s.time)];
      expect(all.join(' ')).not.toContain(':60');
    }
  });

  it('gives the page examples: marathon under 4 hours, and 6:00 per km', () => {
    const marathon = run({ distance: 42.195, hours: 4, minutes: 0 });
    expect([marathon.pacePerKm, marathon.pacePerMile]).toEqual(['5:41', '9:09']);
    const easy = run({ mode: 'time', distance: 5, paceMinutes: 6 });
    expect([easy.totalTime, easy.splits[2].time]).toEqual(['30:00', '1:00:00']);
  });

  it('uses the pace per mile when the unit is miles', () => {
    const r = run({
      mode: 'distance',
      distanceUnit: 'miles',
      hours: 1,
      minutes: 0,
      paceMinutes: 8,
    });
    expect([r.totalDistance, r.pacePerMile]).toEqual(['7.5', '8:00']);
  });

  it.each([
    ['pace', 10, 6.2137],
    ['time', 42.195, 26.219],
    ['distance', 5, 3.10686],
  ] as const)('keeps the run when the unit changes in %s mode', (mode, distance, miles) => {
    const km = { ...getDefaultInputs(), mode, distance };
    const mi = convertUnits(km, 'miles');
    expect([mi.distance, mi.paceMinutes, mi.paceSeconds]).toEqual([miles, 8, 2.8]);
    const [a, b] = [calculatePace(km), calculatePace(mi)];
    expect([b.pacePerKm, b.pacePerMile]).toEqual([a.pacePerKm, a.pacePerMile]);
    const back = convertUnits(mi, 'km');
    expect([back.paceMinutes, back.paceSeconds]).toEqual([5, 0]);
    expect(back.distance).toBeCloseTo(distance, 3);
  });

  it.each([
    [{ distance: 0 }],
    [{ distance: -5 }],
    [{ distance: NaN }],
    [{ minutes: 0 }],
    [{ mode: 'time', paceMinutes: 0 }],
    [{ mode: 'distance', paceMinutes: 0 }],
  ] as const)('%j gives no result', (change) => {
    expect(run(change).valid).toBe(false);
  });
});

/**
 * Ovulation Calculator - Calculation Logic
 *
 * Ovulation typically occurs 14 days before the next period.
 * Fertile window: 5 days before ovulation through the day after, since the egg lives up to 24 hours.
 */

import { addDays, parseIsoDate, toIsoDate } from '../../../lib/calendarDate';
import type { OvulationInputs, OvulationResult, FertileWindow } from './types';
import { getDefaultInputs } from './types';

const MIN_CYCLE = 21;
const MAX_CYCLE = 45;

const shiftDate = (isoDate: string, days: number): string =>
  toIsoDate(addDays(new Date(isoDate), days));

function calculateCycle(periodDate: string, cycleLength: number): FertileWindow {
  const ovulationDay = cycleLength - 14;
  const ovulationDate = shiftDate(periodDate, ovulationDay);
  const fertileStart = shiftDate(ovulationDate, -5);
  const fertileEnd = shiftDate(ovulationDate, 1);
  const nextPeriod = shiftDate(periodDate, cycleLength);

  return {
    start: fertileStart,
    end: fertileEnd,
    ovulationDate,
    nextPeriodDate: nextPeriod,
  };
}

export function calculateOvulation(inputs: OvulationInputs): OvulationResult {
  // A cleared date field or a stored bad value must not throw on every render
  const lastPeriodDate = parseIsoDate(inputs.lastPeriodDate)
    ? inputs.lastPeriodDate
    : getDefaultInputs().lastPeriodDate;
  const cycleLength = Number.isFinite(inputs.cycleLength)
    ? Math.min(MAX_CYCLE, Math.max(MIN_CYCLE, Math.round(inputs.cycleLength)))
    : 28;

  const cycles: FertileWindow[] = [];
  let periodDate = lastPeriodDate;

  for (let i = 0; i < 4; i++) {
    const cycle = calculateCycle(periodDate, cycleLength);
    cycles.push(cycle);
    periodDate = cycle.nextPeriodDate;
  }

  const current = cycles[0];

  return {
    lastPeriodDate,
    cycleLength,
    ovulationDate: current.ovulationDate,
    fertileWindowStart: current.start,
    fertileWindowEnd: current.end,
    nextPeriodDate: current.nextPeriodDate,
    upcomingCycles: cycles.slice(1),
  };
}

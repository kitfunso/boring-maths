/**
 * Ovulation Calculator - Type Definitions
 */

import { addDays, localToday, toIsoDate } from '../../../lib/calendarDate';

export interface OvulationInputs {
  lastPeriodDate: string; // ISO date string
  cycleLength: number; // days, typically 21-35
}

export interface FertileWindow {
  start: string;
  end: string;
  ovulationDate: string;
  nextPeriodDate: string;
}

export interface OvulationResult {
  /** The date and cycle in use, which differ from the inputs when those are empty or out of range */
  lastPeriodDate: string;
  cycleLength: number;
  ovulationDate: string;
  fertileWindowStart: string;
  fertileWindowEnd: string;
  nextPeriodDate: string;
  /** Next 3 cycles */
  upcomingCycles: FertileWindow[];
}

export function getDefaultInputs(): OvulationInputs {
  return {
    // Default to ~14 days ago as last period
    lastPeriodDate: toIsoDate(addDays(localToday(), -14)),
    cycleLength: 28,
  };
}

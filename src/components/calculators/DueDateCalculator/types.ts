/**
 * Due Date Calculator - Type Definitions
 */
import { addDays, localToday, toIsoDate } from '../../../lib/calendarDate';

export type CalculationMethod = 'lmp' | 'conception' | 'ivf' | 'ultrasound';

export interface DueDateInputs {
  method: CalculationMethod;
  lmpDate: string; // Last menstrual period (YYYY-MM-DD format)
  conceptionDate: string;
  ivfDate: string;
  ivfDayType: '3day' | '5day';
  ultrasoundDate: string;
  ultrasoundWeeks: number;
  ultrasoundDays: number;
  cycleLength: number; // Default 28 days
}

export interface DueDateResult {
  message: string | null; // What the user must still enter; the rest is not shown until then
  dueDate: Date;
  dueDateFormatted: string;
  currentWeeks: number;
  currentDays: number;
  trimester: 1 | 2 | 3;
  trimesterName: string;
  daysUntilDue: number;
  daysPregnant: number;
  percentComplete: number;
  conceptionDateEstimate: string;
  milestones: Milestone[];
}

export interface Milestone {
  week: number;
  name: string;
  description: string;
  date: string;
  isPast: boolean;
}

export function getDefaultInputs(): DueDateInputs {
  return {
    method: 'lmp',
    lmpDate: toIsoDate(addDays(localToday(), -56)), // 8 weeks ago, as a demo
    conceptionDate: '',
    ivfDate: '',
    ivfDayType: '5day',
    ultrasoundDate: '',
    ultrasoundWeeks: 8,
    ultrasoundDays: 0,
    cycleLength: 28,
  };
}

export const DEFAULT_INPUTS: DueDateInputs = getDefaultInputs();

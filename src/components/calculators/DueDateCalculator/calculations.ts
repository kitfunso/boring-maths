/**
 * Due Date Calculator - Calculations
 */

import {
  addDays,
  daysBetween,
  formatDate,
  localToday,
  parseIsoDate,
} from '../../../lib/calendarDate';
import type { DueDateInputs, DueDateResult, Milestone } from './types';
import { safe } from '../../../lib/nonNegative';
import { plural } from '../../../lib/plural';

const PREGNANCY_DAYS = 280; // 40 weeks
const MILESTONES_DATA = [
  { week: 4, name: 'Implantation', description: 'Embryo implants in uterus' },
  { week: 6, name: 'Heartbeat', description: 'Heart begins beating' },
  { week: 8, name: 'First Prenatal Visit', description: 'Typically schedule first appointment' },
  { week: 10, name: 'Fingers & Toes', description: 'Fingers and toes fully formed' },
  { week: 13, name: 'End of First Trimester', description: 'Risk of miscarriage decreases' },
  { week: 16, name: 'Gender Reveal', description: 'Gender may be visible on ultrasound' },
  { week: 20, name: 'Halfway Point', description: 'Anatomy scan, feeling movement' },
  { week: 24, name: 'Viability Milestone', description: 'Baby reaches viability' },
  { week: 28, name: 'Third Trimester', description: 'Final stretch begins' },
  { week: 32, name: 'Baby Shower Time', description: 'Common time for baby showers' },
  { week: 36, name: 'Full Term Soon', description: 'Baby is almost fully developed' },
  { week: 37, name: 'Early Term', description: 'Baby considered early term' },
  { week: 39, name: 'Full Term', description: 'Baby is full term' },
  { week: 40, name: 'Due Date', description: 'Estimated due date' },
];

const DEFAULT_CYCLE = 28;
const LONGEST_PREGNANCY_DAYS = 44 * 7;

interface Pregnancy {
  /** Null until the user has entered the date for the chosen method */
  dueDate: Date | null;
  conceptionDate: Date | null;
  message: string | null;
}

function impossibleDate(date: Date, lmpEquivalent: Date): string | null {
  const today = localToday();
  if (date > today) return 'This date is in the future. Check the day and the year.';
  return daysBetween(lmpEquivalent, today) > LONGEST_PREGNANCY_DAYS
    ? 'This date gives a pregnancy of more than 44 weeks. Check the year.'
    : null;
}

function datePregnancy(inputs: DueDateInputs): Pregnancy {
  const from = (date: Date | null, toDue: number, toConception: number, message: string) => ({
    dueDate: date && addDays(date, toDue),
    conceptionDate: date && addDays(date, toConception),
    message: date ? impossibleDate(date, addDays(date, toDue - PREGNANCY_DAYS)) : message,
  });

  switch (inputs.method) {
    case 'lmp': {
      // Naegele's rule for a 28-day cycle, moved by the days the cycle is longer or shorter
      const adjustment = usableCycle(inputs.cycleLength) - DEFAULT_CYCLE;
      return from(
        parseIsoDate(inputs.lmpDate),
        PREGNANCY_DAYS + adjustment,
        14 + adjustment,
        'Enter the first day of your last period.'
      );
    }
    case 'conception':
      return from(parseIsoDate(inputs.conceptionDate), 266, 0, 'Enter the conception date.');
    case 'ivf': {
      const embryoDays = inputs.ivfDayType === '3day' ? 3 : 5;
      return from(
        parseIsoDate(inputs.ivfDate),
        266 - embryoDays,
        -embryoDays,
        'Enter the transfer date.'
      );
    }
    case 'ultrasound': {
      const weeks = safe(inputs.ultrasoundWeeks);
      const days = safe(inputs.ultrasoundDays);
      const age = weeks * 7 + days;
      const scan = from(
        parseIsoDate(inputs.ultrasoundDate),
        PREGNANCY_DAYS - age,
        14 - age,
        'Enter the date of your ultrasound.'
      );
      return weeks >= 4 && weeks <= 42 && days <= 6
        ? scan
        : {
            ...scan,
            message: 'Enter the age from your scan report: 4 to 42 weeks and 0 to 6 days.',
          };
    }
  }
}

/** An empty or impossible cycle length counts as the 28-day default. */
export function usableCycle(days: number): number {
  return days >= 21 && days <= 45 ? Math.round(days) : DEFAULT_CYCLE;
}

/** Days to the due date in words. A mother past it needs a person to call, not only a number. */
export function describeTimeLeft(daysUntilDue: number): string {
  if (daysUntilDue === 0) return 'Due today!';
  const days = plural(Math.abs(daysUntilDue), 'day');
  return daysUntilDue > 0
    ? `${days} to go`
    : `${days} past your due date. Contact your midwife or doctor.`;
}

export function calculateDueDate(inputs: DueDateInputs): DueDateResult {
  const today = localToday();
  const pregnancy = datePregnancy(inputs);
  const dueDate = pregnancy.dueDate ?? today;
  const conceptionDate = pregnancy.conceptionDate ?? today;

  // All methods count weeks back from the due date, so week 40 is always the due date
  const lmpEquivalent = addDays(dueDate, -PREGNANCY_DAYS);

  const daysSinceLMP = Math.max(0, daysBetween(lmpEquivalent, today));
  const currentWeeks = Math.floor(daysSinceLMP / 7);
  const currentDays = daysSinceLMP % 7;

  // Determine trimester
  let trimester: 1 | 2 | 3;
  let trimesterName: string;
  if (currentWeeks < 13) {
    trimester = 1;
    trimesterName = 'First Trimester';
  } else if (currentWeeks < 28) {
    trimester = 2;
    trimesterName = 'Second Trimester';
  } else {
    trimester = 3;
    trimesterName = 'Third Trimester';
  }

  // Calculate milestones
  const milestones: Milestone[] = MILESTONES_DATA.map((m) => {
    const milestoneDate = addDays(lmpEquivalent, m.week * 7);
    return {
      ...m,
      date: formatDate(milestoneDate, { month: 'short', day: 'numeric' }),
      isPast: today >= milestoneDate,
    };
  });

  const percentComplete = Math.min(100, Math.round((daysSinceLMP / PREGNANCY_DAYS) * 100));

  return {
    message: pregnancy.message,
    dueDate,
    dueDateFormatted: formatDate(dueDate, {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }),
    currentWeeks,
    currentDays,
    trimester,
    trimesterName,
    daysUntilDue: daysBetween(today, dueDate),
    daysPregnant: daysSinceLMP,
    percentComplete,
    conceptionDateEstimate: formatDate(conceptionDate, {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    }),
    milestones,
  };
}

/** Singapore Notice Period and Final Pay Calculator. MOM's statutory table applies only when the contract is silent, hence the override input. */

// Statutory notice thresholds (weeks of service), MOM "termination with notice"
export const NOTICE_THRESHOLD_26_WEEKS = 26;
export const NOTICE_THRESHOLD_2_YEARS_WEEKS = 104;
export const NOTICE_THRESHOLD_5_YEARS_WEEKS = 260;

// Annual leave entitlement (Employment Act minimum)
export const LEAVE_BASE_DAYS = 7; // year 1
export const LEAVE_MIN_SERVICE_MONTHS = 3;
export const LEAVE_MAX_DAYS = 14; // cap from year 8

export const WEEKS_PER_YEAR = 52;
export const MONTHS_PER_YEAR = 12;

export interface SingaporeNoticePeriodInputs {
  monthlyGrossSalary: number;
  serviceYears: number;
  serviceMonths: number;
  workingDaysPerWeek: number;
  unusedLeaveDays: number;
  contractualNoticeWeeks: number; // 0 = no contractual override, statute applies
  contractualNoticeUnit?: 'week' | 'month';
  paidBy?: 'employer' | 'employee'; // the side that ends the job without notice pays
}

export interface SingaporeNoticePeriodResult {
  serviceWeeks: number;
  statutoryNoticeLabel: string;
  statutoryNoticeDays: number;
  appliedNoticeLabel: string;
  appliedNoticeDays: number;
  isOverrideApplied: boolean;
  dailyRate: number;
  salaryInLieu: number;
  leaveEntitlementDays: number;
  unusedLeaveDays: number;
  leaveEncashment: number;
  totalFinalPay: number;
}

export function getDefaultInputs(): SingaporeNoticePeriodInputs {
  return {
    monthlyGrossSalary: 5000,
    serviceYears: 3,
    serviceMonths: 0,
    workingDaysPerWeek: 5,
    unusedLeaveDays: 0,
    contractualNoticeWeeks: 0,
  };
}

interface NoticeUnit {
  unit: 'day' | 'week' | 'month';
  amount: number;
}

/** MOM's default notice table; a written contract term overrides it entirely. */
function statutoryNotice(serviceWeeks: number): NoticeUnit {
  if (serviceWeeks < NOTICE_THRESHOLD_26_WEEKS) return { unit: 'day', amount: 1 };
  if (serviceWeeks < NOTICE_THRESHOLD_2_YEARS_WEEKS) return { unit: 'week', amount: 1 };
  if (serviceWeeks < NOTICE_THRESHOLD_5_YEARS_WEEKS) return { unit: 'week', amount: 2 };
  return { unit: 'week', amount: 4 };
}

function noticeLabel(notice: NoticeUnit): string {
  return `${notice.amount} ${notice.unit}${notice.amount === 1 ? '' : 's'}`;
}

function noticeToDays(notice: NoticeUnit, workingDaysPerWeek: number): number {
  if (notice.unit === 'day') return notice.amount;
  const weeks =
    notice.unit === 'month' ? (notice.amount * WEEKS_PER_YEAR) / MONTHS_PER_YEAR : notice.amount;
  return weeks * workingDaysPerWeek;
}

/** Leave starts after 3 months, then rises 1 day per completed year from 7 days, capped at 14. */
function leaveEntitlement(serviceMonths: number): number {
  if (serviceMonths < LEAVE_MIN_SERVICE_MONTHS) return 0;
  const completedYears = Math.floor(serviceMonths / MONTHS_PER_YEAR);
  return Math.min(LEAVE_MAX_DAYS, LEAVE_BASE_DAYS + completedYears);
}

export function calculateSingaporeNoticePeriod(
  inputs: SingaporeNoticePeriodInputs
): SingaporeNoticePeriodResult {
  const monthlyGrossSalary = Math.max(0, inputs.monthlyGrossSalary || 0);
  const workingDaysPerWeek = Math.max(1, inputs.workingDaysPerWeek || 5);
  const unusedLeaveDays = Math.max(0, inputs.unusedLeaveDays || 0);

  const totalServiceMonths =
    Math.max(0, inputs.serviceYears || 0) * MONTHS_PER_YEAR +
    Math.max(0, inputs.serviceMonths || 0);
  const serviceWeeks = (totalServiceMonths * WEEKS_PER_YEAR) / MONTHS_PER_YEAR;

  const statutory = statutoryNotice(serviceWeeks);
  const overrideAmount = Math.max(0, inputs.contractualNoticeWeeks || 0);
  const isOverrideApplied = overrideAmount > 0;
  const applied: NoticeUnit = isOverrideApplied
    ? { unit: inputs.contractualNoticeUnit ?? 'week', amount: overrideAmount }
    : statutory;

  // MOM's gross rate of pay per day, not a hardcoded 26-day month.
  const dailyRate = (MONTHS_PER_YEAR * monthlyGrossSalary) / (WEEKS_PER_YEAR * workingDaysPerWeek);

  const statutoryNoticeDays = noticeToDays(statutory, workingDaysPerWeek);
  const appliedNoticeDays = noticeToDays(applied, workingDaysPerWeek);
  const salaryInLieu = dailyRate * appliedNoticeDays;

  const leaveEntitlementDays = leaveEntitlement(totalServiceMonths);
  const leaveEncashment = dailyRate * unusedLeaveDays;

  const round2 = (v: number) => Math.round(v * 100) / 100;

  return {
    serviceWeeks: round2(serviceWeeks),
    statutoryNoticeLabel: noticeLabel(statutory),
    statutoryNoticeDays: round2(statutoryNoticeDays),
    appliedNoticeLabel: noticeLabel(applied),
    appliedNoticeDays: round2(appliedNoticeDays),
    isOverrideApplied,
    dailyRate: round2(dailyRate),
    salaryInLieu: round2(salaryInLieu),
    leaveEntitlementDays,
    unusedLeaveDays: round2(unusedLeaveDays),
    leaveEncashment: round2(leaveEncashment),
    totalFinalPay: round2(
      leaveEncashment + (inputs.paidBy === 'employee' ? -salaryInLieu : salaryInLieu)
    ),
  };
}

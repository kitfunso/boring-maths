type Sex = 'male' | 'female';

/** Lowest daily calories for weight loss without medical supervision, as the pages state it. */
const CALORIE_FLOOR = { male: 1500, female: 1200 } as const;
const DEFICIT = 500;

/** Mifflin-St Jeor calories at rest, or 0 while a body measurement is missing. */
export function restingCalories(weightKg: number, heightCm: number, age: number, sex: Sex): number {
  if (!(weightKg > 0 && heightCm > 0 && age > 0)) return 0;
  return Math.max(0, 10 * weightKg + 6.25 * heightCm - 5 * age + (sex === 'male' ? 5 : -161));
}

/** Adult formulas and cuts do not fit a body that still grows. */
const isMinor = (age: number): boolean => age > 0 && age < 18;

/** TDEE less 500, held at the floor, and never above TDEE because that would add weight. */
export function loseWeightTarget(tdee: number, sex: Sex, age: number): number {
  if (isMinor(age)) return tdee;
  return Math.max(tdee - DEFICIT, Math.min(tdee, CALORIE_FLOOR[sex]));
}

/** Tells the user why the target is not TDEE less 500, or null when it is. */
export function loseWeightNote(tdee: number, sex: Sex, age: number): string | null {
  const floor = CALORIE_FLOOR[sex].toLocaleString('en-US');
  if (!(tdee > 0)) return null;
  if (isMinor(age)) {
    return 'You are under 18, so no calorie cut is shown. Talk to a doctor before you cut calories.';
  }
  if (tdee <= CALORIE_FLOOR[sex]) {
    return `You burn ${floor} calories a day or less, so there is no safe calorie cut to show. Ask a doctor before you eat less.`;
  }
  if (tdee - DEFICIT < CALORIE_FLOOR[sex]) {
    return `The target stops at ${floor} calories, the lowest without medical supervision. Expect to lose less than 1 lb a week.`;
  }
  return null;
}

/** The real gap between a target and TDEE: "-264", "+300" or "0". */
export function signedGap(target: number, tdee: number): string {
  const gap = target - tdee;
  return `${gap > 0 ? '+' : ''}${gap}`;
}

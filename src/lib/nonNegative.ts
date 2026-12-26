/** Counts a blank, negative or non-finite number as 0. */
export const safe = (value: number): number => (Number.isFinite(value) ? Math.max(0, value) : 0);

/** Does the same for every number in a set of calculator inputs. */
export function nonNegative<T extends object>(inputs: T): T {
  return Object.fromEntries(
    Object.entries(inputs).map(([key, value]) => [
      key,
      typeof value === 'number' ? safe(value) : value,
    ])
  ) as T;
}

/** The shortest decimal within the tolerance, so 24 in gives 609.6 mm and the way back gives 24. */
export function tidyNumber(value: number, tolerance = 1e-5): number {
  for (let decimals = 0; decimals < 10; decimals++) {
    const short = Number(value.toFixed(decimals));
    if (Math.abs(short - value) <= Math.abs(value) * tolerance) return short;
  }
  return value;
}

/** Round to 6 significant figures, so that a unit change keeps small values (0.0181 mPa·s of air). */
export const roundSig = (value: number): number => Number(value.toPrecision(6));

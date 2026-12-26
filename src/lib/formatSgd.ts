/** "S$5,000.00", so a result has the same sign as the box above it. Some browsers print "$", some "S$". */
export function formatSgd(value: number, decimals = 2): string {
  return new Intl.NumberFormat('en-SG', {
    style: 'currency',
    currency: 'SGD',
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })
    .format(value)
    .replace(/S?\$/, 'S$');
}

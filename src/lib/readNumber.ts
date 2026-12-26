/** Keeps only what can stand in a number. Pasted minus signs and dashes count as "-". */
export function cleanNumberText(text: string): string {
  return text
    .replace(/[\u2212\u2013]/g, '-')
    .replace(/[^\d.,-]/g, '')
    .replace(/(?!^)-/g, '');
}

/**
 * Reads typed text as a plain number text, or '' when it holds no number yet.
 * A comma before full groups of three digits groups thousands (1,234); any other single comma is a decimal (12,5).
 */
export function readNumber(text: string): string {
  let clean = cleanNumberText(text);
  const commas = clean.split(',').length - 1;

  if (commas > 0 && clean.includes('.')) {
    const [group, decimal] =
      clean.lastIndexOf(',') > clean.lastIndexOf('.') ? ['.', ','] : [',', '.'];
    clean = clean.split(group).join('').replace(decimal, '.');
  } else if (commas > 1 || /^-?[1-9]\d{0,2},\d{3}$/.test(clean)) {
    clean = clean.split(',').join('');
  } else if (/^-?[1-9]\d{0,2}(\.\d{3}){2,}$/.test(clean)) {
    clean = clean.split('.').join('');
  } else {
    clean = clean.replace(',', '.');
  }

  clean = clean.replace(/\.$/, '');
  return /\d/.test(clean) && !Number.isNaN(Number(clean)) ? clean : '';
}

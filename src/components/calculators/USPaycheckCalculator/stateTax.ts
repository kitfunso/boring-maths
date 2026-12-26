/**
 * 2026 state tax on wages, read from each state's own page (source) on 2026-12-24.
 * Lists of three run single, married filing jointly, head of household.
 */

import type { FilingStatus } from './types';

export type ByStatus<T> = readonly [single: T, married: T, head: T];

export interface StateTax {
  name: string;
  source: string;
  rates?: readonly number[]; // percent; none means no tax on wages
  from?: ByStatus<readonly number[]>; // taxable income where each rate starts
  deduction?: ByStatus<number>; // standard deduction plus personal exemption
  credit?: ByStatus<number>;
  taper?: {
    of: 'deduction' | 'credit';
    start: ByStatus<number>;
    percent: ByStatus<number>;
    floor: ByStatus<number>;
  };
  deductionLost?: (income: number, statusIndex: number) => number; // taken back at high income
  recapture?: (tax: number, income: number, taxable: number, statusIndex: number) => number;
  baseTax?: { over: number; amount: number };
  federalDeduction?: (federalTax: number, income: number, statusIndex: number) => number;
  k401Taxed?: boolean;
  hsaTaxed?: boolean;
  hasLocalTax?: boolean;
  countyTax?: string; // range where every county adds an income tax
  payroll?: readonly { name: string; percent: number; cap?: number; max?: number }[];
  held2026?: string; // what is still the 2026 value in a later year
}

// RSMo 143.171: share of federal tax that Missouri lets you deduct
const missouriShare = (income: number): number => {
  if (income <= 25000) return 0.35;
  if (income <= 50000) return 0.25;
  if (income <= 100000) return 0.15;
  return income <= 125000 ? 0.05 : 0;
};

// Oregon withholding formulas: the federal tax cap ($8,750 for 2026) falls in five equal steps
export const oregonCap = (income: number, statusIndex: number, cap: number): number => {
  const scale = statusIndex === 0 ? 1 : 2;
  const steps = Math.floor((income - 125000 * scale) / (5000 * scale)) + 1;
  return Math.max(0, cap - (cap / 5) * Math.max(0, steps));
};

// State forms move in steps: each started step of `width` above `start` counts once
export const steps = (income: number, start: number, width: number, most: number): number =>
  Math.min(most, Math.max(0, Math.ceil((income - start) / width)));

type RecaptureRow = readonly [taxableOver: number, base: number, benefit: number];

// IT-2105-I (2026) worksheets 1 to 16
const NY_RECAPTURE_2026: ByStatus<readonly RecaptureRow[]> = [
  [
    [215400, 567, 2047],
    [1077550, 2614, 30172],
    [5000000, 32786, 32500],
  ],
  [
    [161550, 333, 807],
    [323200, 1140, 3071],
    [2155350, 4211, 60350],
    [5000000, 64561, 32500],
  ],
  [
    [269300, 787, 2559],
    [1616450, 3346, 45260],
    [5000000, 48606, 32500],
  ],
];

// New York takes back the lower rates over the first $50,000 of income above each start.
// `flatRates` replace the bands on taxable income below the first row
export const newYorkRecapture =
  (
    rows: ByStatus<readonly RecaptureRow[]>,
    flatRates: ByStatus<number>
  ): NonNullable<StateTax['recapture']> =>
  (tax, income, taxable, statusIndex) => {
    if (income <= 107650) return tax;
    if (income > 25000000) return taxable * 0.109;
    const share = (start: number) => Math.min(1, (income - start) / 50000);
    const row = rows[statusIndex].filter(([over]) => taxable > over).pop();
    if (row) return tax + row[1] + row[2] * share(row[0]);
    return tax + (taxable * flatRates[statusIndex] - tax) * share(107650);
  };

// 36 M.R.S. 5124-C and 5126-A: first the standard deduction goes, then the personal exemption
export const maineLoss =
  (
    deduction: ByStatus<number>,
    deductionStart: ByStatus<number>,
    exemption: ByStatus<number>,
    exemptionStart: ByStatus<number>
  ): NonNullable<StateTax['deductionLost']> =>
  (income, i) => {
    const share = (start: number, width: number) =>
      Math.min(1, Math.max(0, income - start) / width);
    return (
      deduction[i] * share(deductionStart[i], [75000, 150000, 112500][i]) +
      exemption[i] * share(exemptionStart[i], 125000)
    );
  };

// Form M1 line 4 worksheet A: 3% of income above the first limit, 10% above the second, at most 80%
export const minnesotaLoss =
  (
    deduction: ByStatus<number>,
    first: number,
    second: number
  ): NonNullable<StateTax['deductionLost']> =>
  (income, i) =>
    Math.min(
      0.8 * deduction[i],
      0.03 * Math.max(0, Math.min(income, second) - first) + 0.1 * Math.max(0, income - second)
    );

// TPG-211 tables C, D and E, the same in 2026 and 2027: 2% rate add-back, recapture, then the credit
const connecticutRecapture = (
  tax: number,
  income: number,
  _taxable: number,
  statusIndex: number
): number => {
  const pick = (single: number, married: number, head: number) =>
    [single, married, head][statusIndex];
  const unit = pick(25, 50, 40);
  const width = pick(5000, 10000, 8000);
  const extra =
    unit * steps(income, pick(56500, 100500, 78500), pick(5000, 5000, 4000), 10) +
    unit * steps(income, pick(105000, 210000, 168000), width, 10) +
    pick(90, 180, 140) * steps(income, pick(200000, 400000, 320000), width, 30) +
    pick(50, 100, 80) * steps(income, pick(500000, 1000000, 800000), width, 9);
  const creditPercent =
    75 -
    5 * steps(income, pick(18800, 30000, 24000), 500, 8) -
    5 * steps(income, pick(25000, 40000, 34000), 500, 4) -
    steps(income, pick(31300, 50000, 44000), 500, 5) -
    steps(income, pick(60000, 96000, 74000), 500, 10);
  return (tax + extra) * (1 - creditPercent / 100);
};

export const STATE_TAX_2026: Record<string, StateTax> = {
  AL: {
    name: 'Alabama',
    source: 'https://www.revenue.alabama.gov/wp-content/uploads/2026/01/whbooklet_0126.pdf',
    rates: [2, 4, 5],
    from: [
      [0, 500, 3000],
      [0, 1000, 6000],
      [0, 500, 3000],
    ],
    deduction: [4500, 11500, 8200],
    taper: {
      of: 'deduction',
      start: [25999, 25999, 25999],
      percent: [5, 35, 27],
      floor: [4000, 8000, 5500],
    },
    federalDeduction: (federalTax) => federalTax,
    hasLocalTax: true,
  },
  AK: {
    name: 'Alaska',
    source: 'https://labor.alaska.gov/estax/faq/w1.htm',
    payroll: [{ name: 'Unemployment insurance', percent: 0.5, cap: 54200 }],
  },
  AZ: {
    name: 'Arizona',
    source: 'https://azdor.gov/sites/default/files/document/FORMS_INDIVIDUAL_2026_140A_f.pdf',
    rates: [2.5],
    from: [[0], [0], [0]],
    deduction: [16100, 32200, 24150],
  },
  AR: {
    name: 'Arkansas',
    source: 'https://www.dfa.arkansas.gov/wp-content/uploads/Withholding-Tax-Formula.pdf',
    rates: [0, 2, 3, 3.4, 3.7, 13.7, 3.7],
    from: [
      [0, 5600, 11200, 16000, 26400, 94700, 97600],
      [0, 5600, 11200, 16000, 26400, 94700, 97600],
      [0, 5600, 11200, 16000, 26400, 94700, 97600],
    ],
    deduction: [2470, 4940, 2470],
    credit: [29, 58, 58],
  },
  CA: {
    name: 'California',
    source: 'https://www.ftb.ca.gov/forms/2026/2026-540-tax-rate-schedules.pdf',
    // With the 1% Behavioral Health Services Tax above $1,000,000, the same for every status
    rates: [1, 2, 4, 6, 8, 9.3, 10.3, 11.3, 12.3, 13.3],
    from: [
      [0, 11456, 27157, 42861, 59498, 75197, 384109, 460927, 768213, 1000000],
      [0, 22912, 54314, 85722, 118996, 150394, 768218, 921854, 1000000, 1536426],
      [0, 22927, 54316, 70018, 86654, 102356, 522385, 626864, 1000000, 1044771],
    ],
    deduction: [5900, 11800, 11800],
    credit: [158, 316, 158],
    hsaTaxed: true,
    payroll: [{ name: 'SDI', percent: 1.3 }],
  },
  CO: {
    name: 'Colorado',
    source:
      'https://tax.colorado.gov/sites/default/files/documents/DR_1098_Colorado_Withholding_Worksheet_for_Employees.pdf',
    rates: [4.4],
    from: [[0], [0], [0]],
    deduction: [16100, 32200, 24150],
    // Only $1,000 of the deduction ($2,000 joint) stays above $300,000 of income
    deductionLost: (income, i) => (income > 300000 ? [15100, 30200, 23150][i] : 0),
    payroll: [{ name: 'FAMLI', percent: 0.44, cap: 184500 }],
  },
  CT: {
    name: 'Connecticut',
    source: 'https://portal.ct.gov/-/media/drs/publications/pubsip/2026/ip-2026-1.pdf',
    rates: [2, 4.5, 5.5, 6, 6.5, 6.9, 6.99],
    from: [
      [0, 10000, 50000, 100000, 200000, 250000, 500000],
      [0, 20000, 100000, 200000, 400000, 500000, 1000000],
      [0, 16000, 80000, 160000, 320000, 400000, 800000],
    ],
    deduction: [15000, 24000, 19000],
    deductionLost: (income, i) =>
      1000 * steps(income, [30000, 48000, 38000][i], 1000, [15, 24, 19][i]),
    recapture: connecticutRecapture,
    payroll: [{ name: 'Paid leave', percent: 0.5, cap: 184500 }],
  },
  DE: {
    name: 'Delaware',
    source:
      'https://revenue.delaware.gov/employers-guide-withholding-regulations-employers-duties/',
    rates: [0, 2.2, 3.9, 4.8, 5.2, 5.55, 6.6],
    from: [
      [0, 2000, 5000, 10000, 20000, 25000, 60000],
      [0, 2000, 5000, 10000, 20000, 25000, 60000],
      [0, 2000, 5000, 10000, 20000, 25000, 60000],
    ],
    deduction: [3250, 6500, 3250],
    credit: [110, 220, 110],
    hasLocalTax: true,
    payroll: [{ name: 'Paid leave', percent: 0.4, cap: 184500 }],
  },
  FL: {
    name: 'Florida',
    source: 'https://floridarevenue.com/faq/Pages/FAQDetails.aspx?FAQID=1307&IsDlg=1',
  },
  GA: {
    name: 'Georgia',
    source:
      'https://dor.georgia.gov/document/document/2026-employers-tax-guide-updated-september-2026/download',
    rates: [4.99],
    from: [[0], [0], [0]],
    deduction: [15000, 30000, 15000],
  },
  HI: {
    name: 'Hawaii',
    source: 'https://files.hawaii.gov/tax/news/announce/ann24-03.pdf',
    rates: [1.4, 3.2, 5.5, 6.4, 6.8, 7.2, 7.6, 7.9, 8.25, 9, 10, 11],
    from: [
      [0, 9600, 14400, 19200, 24000, 36000, 48000, 125000, 175000, 225000, 275000, 325000],
      [0, 19200, 28800, 38400, 48000, 72000, 96000, 250000, 350000, 450000, 550000, 650000],
      [0, 14400, 21600, 28800, 36000, 54000, 72000, 187500, 262500, 337500, 412500, 487500],
    ],
    deduction: [9144, 18288, 13144],
    payroll: [{ name: 'TDI', percent: 0.5, cap: 78011 }],
  },
  ID: {
    name: 'Idaho',
    source:
      'https://tax.idaho.gov/taxes/income-tax/individual-income/individual-income-tax-rate-schedule/',
    rates: [0, 5.3],
    from: [
      [0, 4811],
      [0, 9622],
      [0, 9622],
    ],
    deduction: [16100, 32200, 24150],
    credit: [155, 310, 155],
  },
  IL: {
    name: 'Illinois',
    source:
      'https://tax.illinois.gov/content/dam/soi/en/web/tax/forms/withholding/documents/2026/il-700-t.pdf',
    rates: [4.95],
    from: [[0], [0], [0]],
    deduction: [2925, 5850, 2925],
    deductionLost: (income, i) => (income > (i === 1 ? 500000 : 250000) ? 5850 : 0),
  },
  IN: {
    name: 'Indiana',
    source: 'https://www.in.gov/dor/resources/tax-rates-and-reports/rates-fees-and-penalties/',
    rates: [2.95],
    from: [[0], [0], [0]],
    deduction: [1000, 2000, 1000],
    hasLocalTax: true,
    countyTax: '0.5% to 3%',
  },
  IA: {
    name: 'Iowa',
    source: 'https://revenue.iowa.gov/media/53/download?inline',
    rates: [3.8],
    from: [[0], [0], [0]],
    deduction: [16100, 32200, 24150],
    credit: [40, 80, 80],
    hasLocalTax: true,
  },
  KS: {
    name: 'Kansas',
    source: 'https://www.ksrevenue.gov/pdf/kw100.pdf',
    rates: [5.2, 5.58],
    from: [
      [0, 23000],
      [0, 46000],
      [0, 23000],
    ],
    deduction: [12765, 26560, 15340],
  },
  KY: {
    name: 'Kentucky',
    source: 'https://apps.legislature.ky.gov/law/statutes/statute.aspx?id=56339',
    rates: [3.5],
    from: [[0], [0], [0]],
    deduction: [3360, 3360, 3360],
    hasLocalTax: true,
  },
  LA: {
    name: 'Louisiana',
    source: 'https://legis.la.gov/Legis/Law.aspx?d=101946',
    rates: [3],
    from: [[0], [0], [0]],
    deduction: [12875, 25750, 25750],
  },
  ME: {
    name: 'Maine',
    source:
      'https://www.maine.gov/revenue/sites/maine.gov.revenue/files/2026-05/ind_tax_rate_sched_2026_rev.pdf',
    rates: [5.8, 6.75, 7.15, 9.15], // the last step is the 2% surcharge
    from: [
      [0, 27400, 64850, 1000000],
      [0, 54850, 129750, 1500000],
      [0, 41100, 97300, 1500000],
    ],
    deduction: [21000, 42000, 28850],
    deductionLost: maineLoss(
      [15700, 31400, 23550],
      [102250, 204550, 153400],
      [5300, 10600, 5300],
      [341100, 409250, 375150]
    ),
    payroll: [{ name: 'Paid leave', percent: 0.5, cap: 184500 }],
  },
  MD: {
    name: 'Maryland',
    source:
      'https://www.marylandcomptroller.gov/content/dam/mdcomp/tax/instructions/withholding/2026/pm330.pdf',
    rates: [2, 3, 4, 4.75, 5, 5.25, 5.5, 5.75, 6.25, 6.5],
    from: [
      [0, 1000, 2000, 3000, 100000, 125000, 150000, 250000, 500000, 1000000],
      [0, 1000, 2000, 3000, 150000, 175000, 225000, 300000, 600000, 1200000],
      [0, 1000, 2000, 3000, 150000, 175000, 225000, 300000, 600000, 1200000],
    ],
    deduction: [6600, 13250, 10050],
    // Exemption of $3,200 a person: $1,600, $800, then none, from $100,000 (single) or $150,000
    deductionLost: (income, i) => {
      const over = income - (i === 0 ? 100000 : 150000);
      const lost = (over > 0 ? 1600 : 0) + (over > 25000 ? 800 : 0) + (over > 50000 ? 800 : 0);
      return lost * (i === 1 ? 2 : 1);
    },
    hasLocalTax: true,
    countyTax: '2.25% to 3.3%',
  },
  MA: {
    name: 'Massachusetts',
    source: 'https://www.mass.gov/info-details/massachusetts-tax-rates',
    rates: [5, 9],
    from: [
      [0, 1107750],
      [0, 1107750],
      [0, 1107750],
    ],
    deduction: [6400, 10800, 8800],
    payroll: [{ name: 'Paid leave', percent: 0.46, cap: 184500 }],
  },
  MI: {
    name: 'Michigan',
    source:
      'https://www.michigan.gov/taxes/-/media/Project/Websites/taxes/Forms/SUW/TY2026/446_Withholding-Guide_2026.pdf',
    rates: [4.25],
    from: [[0], [0], [0]],
    deduction: [5900, 11800, 5900],
    hasLocalTax: true,
  },
  MN: {
    name: 'Minnesota',
    source: 'https://www.revenue.state.mn.us/minnesota-income-tax-rates-and-brackets',
    rates: [5.35, 6.8, 7.85, 9.85],
    from: [
      [0, 33310, 109430, 203150],
      [0, 48700, 193480, 337930],
      [0, 41010, 164800, 270060],
    ],
    deduction: [15300, 30600, 23000],
    deductionLost: minnesotaLoss([15300, 30600, 23000], 244400, 337800),
    payroll: [{ name: 'Paid leave', percent: 0.44, cap: 185000 }],
  },
  MS: {
    name: 'Mississippi',
    source: 'https://www.dor.ms.gov/individual/tax-rates',
    rates: [0, 4],
    from: [
      [0, 10000],
      [0, 10000],
      [0, 10000],
    ],
    deduction: [8300, 16600, 11400],
  },
  MO: {
    name: 'Missouri',
    source: 'https://dor.mo.gov/taxation/individual/tax-types/income/year-changes/',
    rates: [0, 2, 2.5, 3, 3.5, 4, 4.5, 4.7],
    from: [
      [0, 1348, 2696, 4044, 5392, 6740, 8088, 9436],
      [0, 1348, 2696, 4044, 5392, 6740, 8088, 9436],
      [0, 1348, 2696, 4044, 5392, 6740, 8088, 9436],
    ],
    deduction: [16100, 32200, 24150],
    federalDeduction: (federalTax, income, i) =>
      Math.min(federalTax * missouriShare(income), [5000, 10000, 5000][i]),
    hasLocalTax: true,
  },
  MT: {
    name: 'Montana',
    source:
      'https://revenuefiles.mt.gov/files/Forms/Montana_Employer_and_Information_Agent_Guide_with_Tax_Tables.pdf',
    rates: [4.7, 5.65],
    from: [
      [0, 47500],
      [0, 95000],
      [0, 71250],
    ],
    deduction: [16100, 32200, 24150],
  },
  NE: {
    name: 'Nebraska',
    source: 'https://revenue.nebraska.gov/sites/default/files/doc/tax-forms/2025/f_1040N-ES.pdf',
    rates: [2.46, 3.51, 4.55],
    from: [
      [0, 4130, 24760],
      [0, 8250, 49530],
      [0, 7700, 39620],
    ],
    deduction: [8850, 17700, 12950],
    credit: [176, 352, 176],
  },
  NV: { name: 'Nevada', source: 'https://www.leg.state.nv.us/const/nvconst.html' },
  NH: {
    name: 'New Hampshire',
    source: 'https://www.nheconomy.com/why-new-hampshire/low-tax-burden',
  },
  NJ: {
    name: 'New Jersey',
    source: 'https://www.nj.gov/treasury/taxation/pdf/current/njtaxratesch.pdf',
    rates: [1.4, 1.75, 2.45, 3.5, 5.525, 6.37, 8.97, 10.75],
    from: [
      [0, 20000, 35000, 35000, 40000, 75000, 500000, 1000000],
      [0, 20000, 50000, 70000, 80000, 150000, 500000, 1000000],
      [0, 20000, 50000, 70000, 80000, 150000, 500000, 1000000],
    ],
    deduction: [1000, 2000, 1000],
    hsaTaxed: true,
    payroll: [
      { name: 'Unemployment and workforce', percent: 0.425, cap: 44800 },
      { name: 'TDI', percent: 0.19, cap: 171100 },
      { name: 'Family leave', percent: 0.23, cap: 171100 },
    ],
  },
  NM: {
    name: 'New Mexico',
    source: 'https://www.nmlegis.gov/Sessions/24%20Regular/final/HB0252.pdf',
    rates: [1.5, 3.2, 4.3, 4.7, 4.9, 5.9],
    from: [
      [0, 5500, 16500, 33500, 66500, 210000],
      [0, 8000, 25000, 50000, 100000, 315000],
      [0, 8000, 25000, 50000, 100000, 315000],
    ],
    deduction: [16100, 32200, 24150],
  },
  NY: {
    name: 'New York',
    source: 'https://www.tax.ny.gov/pdf/current_forms/it/it2105i.pdf',
    rates: [3.9, 4.4, 5.15, 5.4, 5.9, 6.85, 9.65, 10.3, 10.9],
    from: [
      [0, 8500, 11700, 13900, 80650, 215400, 1077550, 5000000, 25000000],
      [0, 17150, 23600, 27900, 161550, 323200, 2155350, 5000000, 25000000],
      [0, 12800, 17650, 20900, 107650, 269300, 1616450, 5000000, 25000000],
    ],
    deduction: [8000, 16050, 11200],
    recapture: newYorkRecapture(NY_RECAPTURE_2026, [0.059, 0.054, 0.059]),
    hasLocalTax: true,
    payroll: [
      { name: 'SDI', percent: 0.5, max: 31.2 },
      { name: 'Paid family leave', percent: 0.432, max: 411.91 },
    ],
  },
  NC: {
    name: 'North Carolina',
    source: 'https://www.ncdor.gov/taxes-forms/individual-income-tax/tax-rate-schedules',
    rates: [3.99],
    from: [[0], [0], [0]],
    deduction: [12750, 25500, 19125],
  },
  ND: {
    name: 'North Dakota',
    source:
      'https://www.tax.nd.gov/sites/www/files/documents/forms/individual/2025-iit/28709-form-nd-1es-2026.pdf',
    rates: [0, 1.95, 2.5],
    from: [
      [0, 49575, 250400],
      [0, 82800, 304850],
      [0, 66400, 277600],
    ],
    deduction: [16100, 32200, 24150],
  },
  OH: {
    name: 'Ohio',
    source: 'https://codes.ohio.gov/ohio-revised-code/section-5747.02',
    rates: [0, 2.75],
    from: [
      [0, 26050],
      [0, 26050],
      [0, 26050],
    ],
    deduction: [2400, 4800, 2400],
    // $2,400 a person, $2,150 above $40,000, $1,900 above $80,000, none from $500,000
    deductionLost: (income, i) => {
      if (income >= 500000) return 4800;
      const lost = income > 80000 ? 500 : income > 40000 ? 250 : 0;
      return lost * (i === 1 ? 2 : 1);
    },
    baseTax: { over: 26050, amount: 332 },
    hasLocalTax: true,
  },
  OK: {
    name: 'Oklahoma',
    source:
      'https://oklahoma.gov/content/dam/ok/en/tax/documents/forms/individuals/current/OW-8-ES.pdf',
    rates: [0, 2.5, 3.5, 4.5],
    from: [
      [0, 3750, 4900, 7200],
      [0, 7500, 9800, 14400],
      [0, 7500, 9800, 14400],
    ],
    deduction: [7350, 14700, 10350],
  },
  OR: {
    name: 'Oregon',
    source: 'https://www.oregon.gov/dor/forms/FormsPubs/withholding-tax-formulas_206-436_2026.pdf',
    rates: [4.75, 6.75, 8.75, 9.9],
    from: [
      [0, 4550, 11400, 125000],
      [0, 9100, 22800, 250000],
      [0, 9100, 22800, 250000],
    ],
    deduction: [2910, 5820, 4650],
    credit: [263, 526, 263],
    // The credit stops above these incomes
    taper: {
      of: 'credit',
      start: [100000, 200000, 200000],
      percent: [100, 100, 100],
      floor: [0, 0, 0],
    },
    federalDeduction: (federalTax, income, i) => Math.min(federalTax, oregonCap(income, i, 8750)),
    hasLocalTax: true,
    payroll: [
      { name: 'Transit tax', percent: 0.1 },
      { name: 'Paid leave', percent: 0.6, cap: 184500 },
    ],
  },
  PA: {
    name: 'Pennsylvania',
    source: 'https://www.pa.gov/agencies/revenue/resources/tax-rates',
    rates: [3.07],
    from: [[0], [0], [0]],
    k401Taxed: true,
    hasLocalTax: true,
    payroll: [{ name: 'Unemployment compensation', percent: 0.07 }],
  },
  RI: {
    name: 'Rhode Island',
    source:
      'https://tax.ri.gov/sites/g/files/xkgbur541/files/2025-11/ADV_2025_22_Inflation_Adjustments.pdf',
    rates: [3.75, 4.75, 5.99],
    from: [
      [0, 82050, 186450],
      [0, 82050, 186450],
      [0, 82050, 186450],
    ],
    deduction: [16450, 32900, 22050],
    // ADV 2025-22: 20% less for each started $7,450 above $261,000
    deductionLost: (income, i) => [16450, 32900, 22050][i] * 0.2 * steps(income, 261000, 7450, 5),
    payroll: [{ name: 'TDI', percent: 1.1, cap: 100000 }],
  },
  SC: {
    name: 'South Carolina',
    source: 'https://dor.sc.gov/sites/dor/files/policies/IL26-23.pdf',
    rates: [1.99, 5.21],
    from: [
      [0, 30000],
      [0, 30000],
      [0, 30000],
    ],
    deduction: [15000, 30000, 22500],
    taper: {
      of: 'deduction',
      start: [40000, 80000, 60000],
      percent: [27.2727, 27.2727, 27.2727],
      floor: [0, 0, 0],
    },
  },
  SD: { name: 'South Dakota', source: 'https://dor.sd.gov/individuals/taxes/' },
  TN: { name: 'Tennessee', source: 'https://www.tn.gov/revenue/taxes/hall-income-tax.html' },
  TX: { name: 'Texas', source: 'https://tcss.legis.texas.gov/resources/CN/htm/CN.8.htm' },
  UT: {
    name: 'Utah',
    source: 'https://files.tax.utah.gov/tax/forms/drafts/tc-40.pdf',
    rates: [4.45],
    from: [[0], [0], [0]],
    credit: [966, 1932, 1449],
    taper: {
      of: 'credit',
      start: [18696, 37392, 28045],
      percent: [1.3, 1.3, 1.3],
      floor: [0, 0, 0],
    },
  },
  VT: {
    name: 'Vermont',
    source: 'https://tax.vermont.gov/sites/tax/files/documents/IN-114-Instr-2026.pdf',
    rates: [3.35, 6.6, 7.6, 8.75],
    from: [
      [0, 50750, 122850, 256300],
      [0, 84700, 204750, 312050],
      [0, 68000, 175500, 284150],
    ],
    deduction: [13250, 26500, 17200],
    payroll: [{ name: 'Child care contribution', percent: 0.11 }],
  },
  VA: {
    name: 'Virginia',
    source: 'https://law.lis.virginia.gov/vacode/title58.1/chapter3/section58.1-320/',
    rates: [2, 3, 5, 5.75],
    from: [
      [0, 3000, 5000, 17000],
      [0, 3000, 5000, 17000],
      [0, 3000, 5000, 17000],
    ],
    deduction: [9680, 19360, 9680],
  },
  WA: {
    name: 'Washington',
    source: 'https://paidleave.wa.gov/estimate-your-paid-leave-payments/',
    payroll: [
      { name: 'Paid leave', percent: 0.8072, cap: 184500 },
      { name: 'WA Cares', percent: 0.58 },
    ],
  },
  DC: {
    name: 'Washington D.C.',
    source:
      'https://otr.cfo.dc.gov/sites/default/files/dc/sites/otr/publication/attachments/2026_D40ES_Book_wLinks04012026.pdf',
    rates: [4, 6, 6.5, 8.5, 9.25, 9.75, 10.75],
    from: [
      [0, 10000, 40000, 60000, 250000, 500000, 1000000],
      [0, 10000, 40000, 60000, 250000, 500000, 1000000],
      [0, 10000, 40000, 60000, 250000, 500000, 1000000],
    ],
    deduction: [15000, 30000, 22500],
  },
  WV: {
    name: 'West Virginia',
    source: 'https://tax.wv.gov/Individuals/Pages/PersonalIncomeTaxReductionBill.aspx',
    rates: [2.11, 2.81, 3.16, 4.22, 4.58],
    from: [
      [0, 10000, 25000, 40000, 60000],
      [0, 10000, 25000, 40000, 60000],
      [0, 10000, 25000, 40000, 60000],
    ],
    deduction: [2000, 4000, 2000],
  },
  WI: {
    name: 'Wisconsin',
    source: 'https://www.revenue.wi.gov/TaxForms2026/2026-Form1-ES-Inst.pdf',
    rates: [3.5, 4.4, 5.3, 7.65],
    from: [
      [0, 15110, 51950, 332720],
      [0, 20150, 69260, 443630],
      [0, 15110, 51950, 332720],
    ],
    deduction: [14660, 27240, 18730],
    taper: {
      of: 'deduction',
      start: [20119, 29039, 20119],
      percent: [12, 19.778, 22.515],
      floor: [700, 1400, 700],
    },
  },
  WY: { name: 'Wyoming', source: 'https://wyomingbusiness.org/why-wyoming/business-friendly/' },
};

const STATUS_INDEX: Record<FilingStatus, 0 | 1 | 2> = { single: 0, married: 1, head: 2 };

/** Yearly state income tax on wages that are already net of the pre-tax pay the state exempts. */
export function stateIncomeTax(
  state: StateTax | undefined,
  income: number,
  status: FilingStatus,
  federalTax: number
): number {
  if (!state?.rates || !state.from) return 0;
  const i = STATUS_INDEX[status];
  const { taper } = state;

  const reliefFor = (kind: 'deduction' | 'credit', k: 0 | 1 | 2): number => {
    const lost = kind === 'deduction' ? (state.deductionLost?.(income, k) ?? 0) : 0;
    const full = Math.max(0, (state[kind]?.[k] ?? 0) - lost);
    if (taper?.of !== kind) return full;
    const cut = (Math.max(0, income - taper.start[k]) * taper.percent[k]) / 100;
    return Math.max(taper.floor[k], full - cut);
  };
  // A head of household never gets less relief than a single filer (Wisconsin switches at $58,827)
  const relief = (kind: 'deduction' | 'credit'): number =>
    i === 2 ? Math.max(reliefFor(kind, 2), reliefFor(kind, 0)) : reliefFor(kind, i);

  const federalDeduction = state.federalDeduction?.(federalTax, income, i) ?? 0;
  const taxable = Math.max(0, income - relief('deduction') - federalDeduction);

  const from = state.from[i];
  const banded = state.rates.reduce((tax, rate, n) => {
    const top = from[n + 1] ?? Infinity;
    return tax + (Math.max(0, Math.min(taxable, top) - from[n]) * rate) / 100;
  }, 0);
  const base = state.baseTax && taxable > state.baseTax.over ? state.baseTax.amount : 0;

  const tax = state.recapture?.(banded, income, taxable, i) ?? banded + base;
  return Math.max(0, tax - relief('credit'));
}

/** Yearly employee contributions such as California SDI or paid family leave. */
export function statePayrollContributions(state: StateTax | undefined, wages: number): number {
  return (state?.payroll ?? []).reduce(
    (sum, p) =>
      sum + Math.min((Math.min(wages, p.cap ?? Infinity) * p.percent) / 100, p.max ?? Infinity),
    0
  );
}

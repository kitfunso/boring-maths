/**
 * State tax on wages by year. 2027 values were read from each state's own page (source) on 2026-12-24.
 * `held2026` names what a state had not published by then, so the 2026 value stays.
 */

import type { RateYear } from '../../../lib/rateYear';
import {
  STATE_TAX_2026,
  maineLoss,
  minnesotaLoss,
  newYorkRecapture,
  oregonCap,
  steps,
  type StateTax,
} from './stateTax';

const STATE_TAX_2027: Record<string, StateTax> = {
  AL: { ...STATE_TAX_2026.AL, held2026: 'all income tax figures' },
  GA: { ...STATE_TAX_2026.GA, held2026: 'income tax rate and standard deduction' },
  WI: { ...STATE_TAX_2026.WI, held2026: 'income tax brackets and standard deduction' },
  AK: {
    ...STATE_TAX_2026.AK,
    payroll: [{ name: 'Unemployment insurance', percent: 0.5, cap: 56900 }],
  },
  AZ: {
    ...STATE_TAX_2026.AZ,
    source: 'https://azdor.gov/individuals/withholding-calculations',
    held2026: 'standard deduction',
  },
  AR: {
    ...STATE_TAX_2026.AR,
    source:
      'https://www.arkleg.state.ar.us/Home/FTPDocument?path=%2FACTS%2F2026S1%2FPublic%2FACT1.pdf',
    held2026: 'income tax brackets, standard deduction and credit',
  },
  CA: {
    ...STATE_TAX_2026.CA,
    source: 'https://edd.ca.gov/en/payroll_taxes/rates_and_withholding/',
    held2026: 'income tax brackets, standard deduction and credit',
    payroll: [{ name: 'SDI', percent: 1.4 }],
  },
  CO: {
    ...STATE_TAX_2026.CO,
    // Amendment 87, passed November 2026, ends the flat rate
    source:
      'https://content.leg.colorado.gov/sites/default/files/2026-bluebook-english-accessible.pdf',
    rates: [3.7, 4.2, 4.4, 7.4, 7.9, 8.4],
    from: [
      [0, 25000, 100000, 500000, 750000, 1000000],
      [0, 25000, 100000, 500000, 750000, 1000000],
      [0, 25000, 100000, 500000, 750000, 1000000],
    ],
    deduction: [16600, 33200, 24925],
    deductionLost: (income, i) => (income > 300000 ? [15600, 31200, 23925][i] : 0),
    payroll: [{ name: 'FAMLI', percent: 0.43, cap: 192300 }],
  },
  CT: {
    ...STATE_TAX_2026.CT,
    source: 'https://portal.ct.gov/-/media/drs/forms/2026/wth/tpg-211_1226.pdf',
    payroll: [{ name: 'Paid leave', percent: 0.5, cap: 192300 }],
  },
  DE: {
    ...STATE_TAX_2026.DE,
    source: 'https://delcode.delaware.gov/title30/c011/sc01/index.html',
    held2026: 'paid leave rate',
    payroll: [{ name: 'Paid leave', percent: 0.4, cap: 192300 }],
  },
  FL: STATE_TAX_2026.FL,
  HI: {
    ...STATE_TAX_2026.HI,
    source: 'https://files.hawaii.gov/tax/news/announce/ann26-06.pdf',
    rates: [1.4, 2.5, 5, 6.4, 6.8, 7.2, 7.6, 8.25, 9, 10, 11, 13],
    from: [
      [0, 14400, 19200, 24000, 36000, 48000, 125000, 175000, 225000, 275000, 325000, 500000],
      [0, 28800, 38400, 48000, 72000, 96000, 250000, 350000, 450000, 550000, 650000, 1000000],
      [0, 21600, 28800, 36000, 54000, 72000, 187500, 262500, 337500, 412500, 487500, 750000],
    ],
    payroll: [{ name: 'TDI', percent: 0.5, cap: 81337 }],
  },
  ID: {
    ...STATE_TAX_2026.ID,
    source: 'https://legislature.idaho.gov/statutesrules/idstat/Title63/T63CH30/SECT63-3024/',
    held2026: 'zero-rate bracket',
    deduction: [16600, 33200, 24925],
  },
  IL: {
    ...STATE_TAX_2026.IL,
    source:
      'https://tax.illinois.gov/content/dam/soi/en/web/tax/forms/withholding/documents/2027/il-700-t.pdf',
    deduction: [3025, 6050, 3025],
    deductionLost: (income, i) => (income > (i === 1 ? 500000 : 250000) ? 6050 : 0),
  },
  IN: {
    ...STATE_TAX_2026.IN,
    source: 'https://www.in.gov/dor/files/dn01.pdf',
    rates: [2.9],
  },
  IA: {
    ...STATE_TAX_2026.IA,
    source: 'https://revenue.iowa.gov/media/61/download?inline',
    deduction: [16600, 33200, 24925],
  },
  // Notice 26-11: no rate cut for 2027
  KS: {
    ...STATE_TAX_2026.KS,
    source: 'https://www.ksrevenue.gov/taxnotices/notice26-11.pdf',
  },
  KY: {
    ...STATE_TAX_2026.KY,
    source: 'https://revenue.ky.gov/News/Pages/Kentucky-DOR-Announces-2027-Standard-Deduction.aspx',
    deduction: [3470, 3470, 3470],
  },
  LA: { ...STATE_TAX_2026.LA, held2026: 'standard deduction' },
  ME: {
    ...STATE_TAX_2026.ME,
    source:
      'https://www.maine.gov/revenue/sites/maine.gov.revenue/files/inline-files/ind_tax_rate_sched_2027.pdf',
    rates: [5.8, 6.75, 7.15, 9.15],
    from: [
      [0, 28250, 66850, 1030400],
      [0, 56500, 133750, 1545600],
      [0, 42350, 100300, 1545600],
    ],
    deduction: [22050, 44100, 30375],
    // Exemption limits: 5126-A amounts times the 2027 factor of 1.318, down to the next $50
    deductionLost: maineLoss(
      [16600, 33200, 24925],
      [105400, 210850, 158150],
      [5450, 10900, 5450],
      [351500, 421750, 386600]
    ),
    payroll: [{ name: 'Paid leave', percent: 0.5, cap: 192300 }],
  },
  MD: {
    ...STATE_TAX_2026.MD,
    source: 'https://www.marylandcomptroller.gov/content/dam/mdcomp/tax/forms/2027/mw507.pdf',
    // Tax-General 10-217 rounds each amount down to $50, so joint is not twice single
    deduction: [6700, 13450, 10250],
    payroll: [{ name: 'Paid leave (FAMLI)', percent: 0.45, cap: 192300 }],
  },
  MA: {
    ...STATE_TAX_2026.MA,
    // Draft of December 11, 2026
    source:
      'https://www.mass.gov/doc/draft-massachusetts-circular-m-income-tax-withholding-tables-at-50-effective-january-1-2027/download',
    from: [
      [0, 1143700],
      [0, 1143700],
      [0, 1143700],
    ],
    payroll: [{ name: 'Paid leave', percent: 0.46, cap: 192300 }],
  },
  MI: {
    ...STATE_TAX_2026.MI,
    source:
      'https://www.michigan.gov/taxes/business-taxes/withholding/calendar-year-tax-information',
    deduction: [6100, 12200, 6100],
  },
  MN: {
    ...STATE_TAX_2026.MN,
    source:
      'https://www.revenue.state.mn.us/sites/default/files/2026-12/inflation-adjusted-amounts-2027.pdf',
    from: [
      [0, 34390, 112980, 209740],
      [0, 50280, 199750, 348890],
      [0, 42340, 170140, 278810],
    ],
    deduction: [15800, 31600, 23750],
    deductionLost: minnesotaLoss([15800, 31600, 23750], 252350, 348750),
    payroll: [{ name: 'Paid leave', percent: 0.44, cap: 192000 }],
  },
  MS: { ...STATE_TAX_2026.MS, rates: [0, 3.75] },
  MO: {
    ...STATE_TAX_2026.MO,
    source: 'https://dor.mo.gov/forms/4282_2027.pdf',
    from: [
      [0, 1392, 2784, 4176, 5568, 6960, 8352, 9744],
      [0, 1392, 2784, 4176, 5568, 6960, 8352, 9744],
      [0, 1392, 2784, 4176, 5568, 6960, 8352, 9744],
    ],
    deduction: [16600, 33200, 24925],
  },
  DC: {
    ...STATE_TAX_2026.DC,
    // DC law sets its own deduction through 2029, no longer the federal one
    source: 'https://otr.cfo.dc.gov/release/notice-oct-1-2026-tax-changes',
    held2026: 'standard deduction',
    deduction: [15000, 30000, 22500],
  },
  MT: {
    ...STATE_TAX_2026.MT,
    source:
      'https://revenuefiles.mt.gov/files/Forms/Montana_Employer_and_Information_Agent_Guide_2027.pdf',
    rates: [4.7, 5.4],
    from: [
      [0, 65000],
      [0, 130000],
      [0, 97500],
    ],
    deduction: [16600, 33200, 24925],
  },
  NE: {
    ...STATE_TAX_2026.NE,
    source: 'https://revenue.nebraska.gov/sites/default/files/doc/tax-forms/2026/f_1040n-es.pdf',
    rates: [2.46, 3.51, 3.99],
    from: [
      [0, 4270, 25570],
      [0, 8520, 51150],
      [0, 7960, 40910],
    ],
    deduction: [9100, 18200, 13400],
    credit: [181, 362, 181],
  },
  NV: STATE_TAX_2026.NV,
  NH: STATE_TAX_2026.NH,
  NJ: {
    ...STATE_TAX_2026.NJ,
    source: 'https://www.nj.gov/labor/ea/employer-services/rate-info/',
    payroll: [
      { name: 'Unemployment and workforce', percent: 0.425, cap: 46400 },
      { name: 'TDI', percent: 0.24, cap: 177100 },
      { name: 'Family leave', percent: 0.24, cap: 177100 },
    ],
  },
  NM: {
    ...STATE_TAX_2026.NM,
    source:
      'https://www.tax.newmexico.gov/all-nm-taxes/current-historic-tax-rates-overview/withholding-tax-rates/',
    deduction: [16600, 33200, 24925],
  },
  NY: {
    ...STATE_TAX_2026.NY,
    source: 'https://www.tax.ny.gov/forms/publications/2027/wt/nys50-t-nys-127.htm',
    rates: [3.8, 4.3, 5.05, 5.3, 5.8, 6.85, 9.65, 10.3, 10.9],
    // Tax Law 601(d-6), for 2027 to 2032 (bill S3009-C of 2025)
    recapture: newYorkRecapture(
      [
        [
          [215400, 568, 2261],
          [1077550, 2829, 30172],
          [5000000, 33001, 32500],
        ],
        [
          [161550, 333, 808],
          [323200, 1141, 3393],
          [2155350, 4534, 60350],
          [5000000, 64884, 32500],
        ],
        [
          [269300, 787, 2827],
          [1616450, 3614, 45260],
          [5000000, 48874, 32500],
        ],
      ],
      [0.058, 0.053, 0.058]
    ),
    payroll: [
      { name: 'SDI', percent: 0.5, max: 31.2 },
      { name: 'Paid family leave', percent: 0.452, max: 451.81 },
    ],
  },
  NC: {
    ...STATE_TAX_2026.NC,
    source: 'https://www.ncdor.gov/income-tax-withholding-tables-and-instructions-employers/open',
    rates: [3.49],
  },
  ND: {
    ...STATE_TAX_2026.ND,
    source: 'https://ndlegis.gov/cencode/t57c38.pdf',
    deduction: [16600, 33200, 24925],
    held2026: 'income tax brackets',
  },
  OH: STATE_TAX_2026.OH,
  OK: STATE_TAX_2026.OK,
  OR: {
    ...STATE_TAX_2026.OR,
    source: 'https://www.oregon.gov/dor/forms/FormsPubs/withholding-tax-formulas_206-436_2027.pdf',
    from: [
      [0, 4700, 11750, 125000],
      [0, 9400, 23500, 250000],
      [0, 9400, 23500, 250000],
    ],
    deduction: [3000, 6000, 4650],
    credit: [272, 544, 272],
    federalDeduction: (federalTax, income, i) => Math.min(federalTax, oregonCap(income, i, 9000)),
    payroll: [
      { name: 'Transit tax', percent: 0.1 },
      { name: 'Paid leave', percent: 0.6, cap: 192300 },
    ],
    held2026: 'head of household standard deduction',
  },
  PA: STATE_TAX_2026.PA,
  RI: {
    ...STATE_TAX_2026.RI,
    source:
      'https://tax.ri.gov/sites/g/files/xkgbur541/files/2026-11/ADV_2026_24_Inflation_Adjustments.pdf',
    rates: [3.75, 4.75, 5.99, 6.99],
    from: [
      [0, 84700, 192550, 1000000],
      [0, 84700, 192550, 1000000],
      [0, 84700, 192550, 1000000],
    ],
    deduction: [16950, 33950, 22750],
    deductionLost: (income, i) => [16950, 33950, 22750][i] * 0.2 * steps(income, 269550, 7700, 5),
    payroll: [{ name: 'TDI', percent: 1.2, cap: 100000 }],
  },
  SC: {
    ...STATE_TAX_2026.SC,
    source: 'https://www.scstatehouse.gov/code/t12c006.php',
    held2026: 'income tax brackets and top rate',
  },
  SD: STATE_TAX_2026.SD,
  TN: STATE_TAX_2026.TN,
  TX: STATE_TAX_2026.TX,
  UT: {
    ...STATE_TAX_2026.UT,
    source: 'https://le.utah.gov/xcode/Title59/Chapter10/C59-10-S1018_2026050620260506.pdf',
    credit: [996, 1992, 1495.5],
    held2026: 'income where the tax credit starts to shrink',
  },
  VT: {
    ...STATE_TAX_2026.VT,
    source: 'https://tax.vermont.gov/sites/tax/files/documents/GB-1210-2027.pdf',
    from: [
      [0, 52400, 126900, 264700],
      [0, 87450, 211450, 322250],
      [0, 68000, 175500, 284150],
    ],
    deduction: [13250, 26500, 17200],
    held2026: 'standard deduction, exemption and head of household brackets',
  },
  VA: {
    ...STATE_TAX_2026.VA,
    source: 'https://law.lis.virginia.gov/vacode/title58.1/chapter3/section58.1-322.03/',
    deduction: [10130, 20260, 10130],
  },
  WA: {
    ...STATE_TAX_2026.WA,
    source: 'https://paidleave.wa.gov/updates/',
    payroll: [
      { name: 'Paid leave', percent: 0.8484, cap: 192300 },
      { name: 'WA Cares', percent: 0.58 },
    ],
  },
  WV: STATE_TAX_2026.WV,
  WY: STATE_TAX_2026.WY,
};

export const STATE_TAX: Readonly<Record<RateYear, Record<string, StateTax>>> = {
  2026: STATE_TAX_2026,
  2027: STATE_TAX_2027,
};

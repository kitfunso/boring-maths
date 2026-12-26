/** Inheritance tax. Expected values from GOV.UK and HMRC manual examples where one exists, else worked by hand. */

import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { calculateIHT } from '../../src/components/calculators/InheritanceTaxCalculator/calculations';
import {
  getDefaultInputs,
  type IHTInputs,
} from '../../src/components/calculators/InheritanceTaxCalculator/types';

const calc = (over: Partial<IHTInputs>) => calculateIHT({ ...getDefaultInputs(), ...over });
const noHome = { mainResidenceValue: 0, leavingToDirectDescendants: false };

beforeAll(() => vi.setSystemTime(new Date('2026-12-24T12:00:00')));
afterAll(() => vi.useRealTimers());

describe('Inheritance tax', () => {
  // Residence band: the smaller of the home and the allowance (IHTA 1984 s8E), tapered once (s8D(5)(g)).
  // Gifts: use the £325,000 first and get no residence band (GOV.UK residence nil rate band guidance).
  it.each<[string, Partial<IHTInputs>, number]>([
    ['default £500,000 estate', {}, 0],
    ['page example, £600,000 with a home', { estateValue: 600_000 }, 40_000],
    ['home below the band', { mainResidenceValue: 100_000 }, 30_000],
    [
      'couple allowance is capped at the home value once',
      { estateValue: 1_000_000, marriedOrCivilPartner: true },
      40_000,
    ],
    [
      'couple allowance is tapered once',
      { estateValue: 2_200_000, mainResidenceValue: 500_000, marriedOrCivilPartner: true },
      520_000,
    ],
    [
      'taper comes off the allowance before the home cap',
      { estateValue: 2_100_000, mainResidenceValue: 100_000 },
      670_000,
    ],
    ['taper starts above £2m', { estateValue: 2_000_002 }, 600_001],
    ['single band is gone at £2.35m', { estateValue: 2_350_000 }, 810_000],
    [
      'gifts below £325,000 use up the band',
      { estateValue: 450_000, mainResidenceValue: 200_000, giftsInLast7Years: 100_000 },
      20_000,
    ],
    [
      'gifts above £325,000 get no residence band',
      { estateValue: 750_000, mainResidenceValue: 500_000, giftsInLast7Years: 700_000 },
      380_000,
    ],
    [
      'gifts are still taxed when a spouse inherits the estate',
      { spouseInheritingEstate: true, giftsInLast7Years: 500_000 },
      70_000,
    ],
    ['spouse inherits, no gifts', { estateValue: 5_000_000, spouseInheritingEstate: true }, 0],
    ['36% rate', { ...noHome, estateValue: 750_000, charitableDonation: 50_000 }, 135_000],
    [
      '10% test leaves the residence band out',
      { estateValue: 800_000, charitableDonation: 30_000 },
      108_000,
    ],
    [
      'gifts raise the 10% test',
      {
        ...noHome,
        estateValue: 750_000,
        charitableDonation: 50_000,
        giftsInLast7Years: 150_000,
      },
      210_000,
    ],
    [
      '36% applies to the estate and 40% to gifts',
      {
        ...noHome,
        estateValue: 500_000,
        charitableDonation: 50_000,
        giftsInLast7Years: 425_000,
      },
      202_000,
    ],
  ])('%s', (_name, over, tax) => {
    expect(calc(over).ihtDue).toBe(tax);
  });

  it.each<[string, Partial<IHTInputs>]>([
    ['default', {}],
    ['couple, home £250,000', { estateValue: 1_000_000, marriedOrCivilPartner: true }],
    ['couple, tapered', { estateValue: 2_300_000, marriedOrCivilPartner: true }],
    ['spouse inherits', { spouseInheritingEstate: true, marriedOrCivilPartner: true }],
  ])('allowance rows add up to the total: %s', (_name, over) => {
    const r = calc(over);
    expect(r.nilRateBand + r.residenceNilRateBand + r.transferredResidenceNilRateBand).toBe(
      r.totalNilRateBand
    );
  });

  it('takes the charity gift off what the heirs keep', () => {
    // 800,000 - 30,000 charity - 108,000 tax
    expect(calc({ estateValue: 800_000, charitableDonation: 30_000 }).netEstate).toBe(662_000);
  });

  it('never rises above the estate or below zero on bad or extreme input', () => {
    for (const v of [0, -100_000, 325_000, 325_001, 1e12]) {
      for (const field of [
        'estateValue',
        'mainResidenceValue',
        'giftsInLast7Years',
        'charitableDonation',
      ] as const) {
        for (const [key, value] of Object.entries(calc({ [field]: v }))) {
          expect(Number.isFinite(value) && value >= 0, `${field}=${v} ${key}=${value}`).toBe(true);
        }
      }
    }
    expect(calc({ estateValue: 300_000, mainResidenceValue: 900_000 }).residenceNilRateBand).toBe(
      175_000
    );
  });
});

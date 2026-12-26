/**
 * Employee Cost Calculator - Calculation Logic
 */

import { SOCIAL_SECURITY_WAGE_BASE } from '../../../lib/us-tax';
import { rateYear, ukTaxYear, type RateYear } from '../../../lib/rateYear';
import { formatCurrency, type Currency } from '../../../lib/regions';
import type { EmployeeCostInputs, EmployeeCostResult, CostBreakdown } from './types';
import { PUBLIC_HOLIDAYS, SOCIAL_SECURITY_PERCENT } from './types';
import { EMPLOYER_RATES } from '../UKEmployerCostCalculator/types';
import { nonNegative } from '../../../lib/nonNegative';

/** Employer tax at the chosen percent, with the UK threshold and the US wage base applied. */
function payrollTax(salary: number, percent: number, currency: Currency, year: RateYear): number {
  if (currency === 'GBP') {
    return (Math.max(0, salary - EMPLOYER_RATES[year].nic.threshold) * percent) / 100;
  }
  if (currency !== 'USD') return (salary * percent) / 100;
  const aboveBase = Math.max(0, salary - SOCIAL_SECURITY_WAGE_BASE[year]);
  return (salary * percent - aboveBase * Math.min(percent, SOCIAL_SECURITY_PERCENT)) / 100;
}

export function calculateEmployeeCost(
  inputs: EmployeeCostInputs,
  year: RateYear = inputs.currency === 'GBP' ? ukTaxYear() : rateYear()
): EmployeeCostResult {
  const {
    currency,
    annualSalary,
    healthInsurance,
    retirementMatchPercent,
    ptoDays,
    payrollTaxPercent,
    trainingBudget,
    equipmentCost,
    officeCost,
    otherBenefits,
    hoursPerWeek,
    profitMarginPercent,
  } = nonNegative(inputs);

  // Calculate individual cost components
  const retirementMatch = annualSalary * (retirementMatchPercent / 100);
  const payrollTaxes = payrollTax(annualSalary, payrollTaxPercent, currency, year);

  // Calculate working hours
  const weeksPerYear = 52;
  const totalPtoDays = ptoDays + PUBLIC_HOLIDAYS[currency];
  const workingDaysPerYear = weeksPerYear * 5 - totalPtoDays;
  const actualWorkingHours = workingDaysPerYear * (hoursPerWeek / 5);

  // Total benefits cost
  const totalBenefits = healthInsurance + retirementMatch + otherBenefits;

  // Total overhead
  const totalOverhead = trainingBudget + equipmentCost + officeCost;

  // Total annual cost
  const totalAnnualCost = annualSalary + totalBenefits + payrollTaxes + totalOverhead;

  // Calculate the burden multiplier
  const burdenMultiplier = annualSalary > 0 ? totalAnnualCost / annualSalary : 0;

  // Calculate hourly costs
  const trueHourlyCost = totalAnnualCost / actualWorkingHours;
  const effectiveHourlyRate = annualSalary / actualWorkingHours;

  // Monthly cost
  const monthlyBurdenCost = totalAnnualCost / 12;

  // Cost per working day
  const costPerWorkingDay = totalAnnualCost / workingDaysPerYear;

  // Billable rate with profit margin
  const billableRate = trueHourlyCost / (1 - profitMarginPercent / 100);

  // Build breakdown
  const breakdown: CostBreakdown[] = [];

  const addBreakdown = (category: string, annual: number) => {
    breakdown.push({
      category,
      annual: Math.round(annual),
      monthly: Math.round(annual / 12),
      hourly: Math.round((annual / actualWorkingHours) * 100) / 100,
      percentOfTotal: totalAnnualCost > 0 ? Math.round((annual / totalAnnualCost) * 1000) / 10 : 0,
    });
  };

  addBreakdown('Base Salary', annualSalary);
  if (healthInsurance > 0) addBreakdown('Health Insurance', healthInsurance);
  if (retirementMatch > 0) addBreakdown('Retirement Match', retirementMatch);
  addBreakdown('Payroll Taxes', payrollTaxes);
  if (otherBenefits > 0) addBreakdown('Other Benefits', otherBenefits);
  if (trainingBudget > 0) addBreakdown('Training & Development', trainingBudget);
  if (equipmentCost > 0) addBreakdown('Equipment & Supplies', equipmentCost);
  if (officeCost > 0) addBreakdown('Office Space', officeCost);

  // Salary vs total breakdown
  const salaryVsTotalCost = {
    salary: Math.round(annualSalary),
    benefits: Math.round(totalBenefits),
    taxes: Math.round(payrollTaxes),
    overhead: Math.round(totalOverhead),
  };

  // The same rounding as the headline rates below
  const rate = (value: number) =>
    `${formatCurrency(Math.round(value * 100) / 100, currency, 2)}/hr`;

  // Generate insights
  const insights: string[] = [];

  const hourlyFromSalary = annualSalary / (52 * hoursPerWeek);
  const hourlyMultiplier = hourlyFromSalary > 0 ? trueHourlyCost / hourlyFromSalary : 0;

  if (annualSalary === 0) {
    insights.push('Enter a salary to see the burden multiplier');
  } else if (burdenMultiplier < 1.2) {
    insights.push(
      `Your burden multiplier (${burdenMultiplier.toFixed(2)}x) is below average - you may be underestimating true costs`
    );
  } else if (burdenMultiplier > 1.5) {
    insights.push(
      `Your burden multiplier (${burdenMultiplier.toFixed(2)}x) is above average - consider if all costs are necessary`
    );
  } else {
    insights.push(
      `Your ${burdenMultiplier.toFixed(2)}x burden multiplier is typical for employers`
    );
  }

  if (annualSalary > 0) {
    insights.push(
      `Nominal hourly rate (${rate(hourlyFromSalary)}) vs true cost (${rate(trueHourlyCost)}) - a ${Math.round((hourlyMultiplier - 1) * 100)}% difference`
    );
  }

  if (currency === 'USD' && healthInsurance < 5000) {
    insights.push('US health insurance costs typically range $5,000-$15,000 annually per employee');
  }

  insights.push(
    `To make ${profitMarginPercent}% profit, you need to bill at least ${rate(billableRate)} for every working hour`
  );

  return {
    currency,
    totalAnnualCost: Math.round(totalAnnualCost),
    trueHourlyCost: Math.round(trueHourlyCost * 100) / 100,
    monthlyBurdenCost: Math.round(monthlyBurdenCost),
    burdenMultiplier: Math.round(burdenMultiplier * 100) / 100,
    hourlyMultiplier: Math.round(hourlyMultiplier * 100) / 100,
    breakdown,
    billableRate: Math.round(billableRate * 100) / 100,
    costPerWorkingDay: Math.round(costPerWorkingDay),
    actualWorkingHours: Math.round(actualWorkingHours),
    effectiveHourlyRate: Math.round(effectiveHourlyRate * 100) / 100,
    salaryVsTotalCost,
    insights,
  };
}

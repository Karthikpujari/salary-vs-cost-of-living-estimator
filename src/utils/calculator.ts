import { getCityById, type CityData, type MonthlyBaselineUSD } from '../data/cities';
import { fromUsd, toUsd, type CurrencyCode } from '../data/currencies';

export type HouseholdType = 'single' | 'couple' | 'family';
export type HousingStyle = 'center_1br' | 'suburb_1br' | 'family_2br';

export interface EstimatorInput {
  currentCityId: string;
  currentSalary: number;
  currentCurrency: CurrencyCode;
  currentTaxRate: number;

  targetCityId: string;
  targetSalary: number;
  targetCurrency: CurrencyCode;
  targetTaxRate: number;

  household: HouseholdType;
  housingStyle: HousingStyle;
  displayCurrency: CurrencyCode;

  /** Optional user override for monthly rent in display currency */
  customCurrentHousingUSD?: number | null;
  customTargetHousingUSD?: number | null;
}

export interface CityBreakdown {
  city: CityData;
  grossAnnualUSD: number;
  grossMonthlyUSD: number;
  effectiveTaxRate: number;
  taxesAnnualUSD: number;
  taxesMonthlyUSD: number;
  netAnnualUSD: number;
  netMonthlyUSD: number;
  monthlyExpensesUSD: MonthlyBaselineUSD & { total: number };
  annualExpensesUSD: number;
  disposableMonthlyUSD: number;
  disposableAnnualUSD: number;
  savingsRatePct: number;
}

export interface ComparisonResult {
  current: CityBreakdown;
  target: CityBreakdown;
  /** Target gross salary (in targetCurrency) needed to match current disposable income */
  equivalentTargetSalaryLocal: number;
  /** Target gross salary (in USD) needed to match current disposable income */
  equivalentTargetSalaryUSD: number;
  /** Difference in monthly disposable income (target - current) in USD */
  disposableMonthlyDeltaUSD: number;
  /** Percentage change in real disposable income (or purchasing power) */
  purchasingPowerDeltaPct: number;
  /** Ratio of Target COL to Current COL */
  colRatio: number;
  /** Ratio of Target Net Pay to Target Living Cost */
  targetCoverageRatio: number;
  currentCoverageRatio: number;
}

export interface ValidationErrors {
  currentSalary?: string;
  targetSalary?: string;
  currentTaxRate?: string;
  targetTaxRate?: string;
}

const HOUSEHOLD_FACTORS: Record<
  HouseholdType,
  { groceries: number; utilities: number; lifestyle: number }
> = {
  single: { groceries: 1.0, utilities: 1.0, lifestyle: 1.0 },
  couple: { groceries: 1.75, utilities: 1.25, lifestyle: 1.55 },
  family: { groceries: 2.55, utilities: 1.55, lifestyle: 2.1 },
};

const HOUSING_FACTORS: Record<HousingStyle, number> = {
  center_1br: 1.0,
  suburb_1br: 0.78,
  family_2br: 1.48,
};

export function validateInputs(input: EstimatorInput): ValidationErrors {
  const errors: ValidationErrors = {};

  if (!Number.isFinite(input.currentSalary) || input.currentSalary < 0) {
    errors.currentSalary = 'Enter a valid non-negative salary.';
  } else if (input.currentSalary > 100_000_000) {
    errors.currentSalary = 'Salary exceeds supported calculation range.';
  }

  if (!Number.isFinite(input.targetSalary) || input.targetSalary < 0) {
    errors.targetSalary = 'Enter a valid non-negative offer.';
  } else if (input.targetSalary > 100_000_000) {
    errors.targetSalary = 'Offer exceeds supported calculation range.';
  }

  if (
    !Number.isFinite(input.currentTaxRate) ||
    input.currentTaxRate < 0 ||
    input.currentTaxRate > 65
  ) {
    errors.currentTaxRate = 'Tax rate must be between 0% and 65%.';
  }

  if (
    !Number.isFinite(input.targetTaxRate) ||
    input.targetTaxRate < 0 ||
    input.targetTaxRate > 65
  ) {
    errors.targetTaxRate = 'Tax rate must be between 0% and 65%.';
  }

  return errors;
}

function computeCityBreakdown(
  city: CityData,
  grossAnnualLocal: number,
  salaryCurrency: CurrencyCode,
  taxRatePct: number,
  household: HouseholdType,
  housingStyle: HousingStyle,
  customHousingUSD?: number | null
): CityBreakdown {
  const safeGrossLocal = Math.max(0, Number.isFinite(grossAnnualLocal) ? grossAnnualLocal : 0);
  const safeTaxRate = Math.min(65, Math.max(0, Number.isFinite(taxRatePct) ? taxRatePct : 0));

  const grossAnnualUSD = toUsd(safeGrossLocal, salaryCurrency);
  const grossMonthlyUSD = grossAnnualUSD / 12;

  const taxesAnnualUSD = grossAnnualUSD * (safeTaxRate / 100);
  const taxesMonthlyUSD = taxesAnnualUSD / 12;

  const netAnnualUSD = grossAnnualUSD - taxesAnnualUSD;
  const netMonthlyUSD = netAnnualUSD / 12;

  const hh = HOUSEHOLD_FACTORS[household];
  const housingFactor = HOUSING_FACTORS[housingStyle];

  const housing =
    customHousingUSD != null && Number.isFinite(customHousingUSD) && customHousingUSD >= 0
      ? customHousingUSD
      : Math.round(city.monthlyBaselineUSD.housing * housingFactor);

  const groceries = Math.round(city.monthlyBaselineUSD.groceries * hh.groceries);
  const utilitiesTransit = Math.round(city.monthlyBaselineUSD.utilitiesTransit * hh.utilities);
  const healthcareLifestyle = Math.round(
    city.monthlyBaselineUSD.healthcareLifestyle * hh.lifestyle
  );

  const totalMonthlyExpensesUSD = housing + groceries + utilitiesTransit + healthcareLifestyle;
  const annualExpensesUSD = totalMonthlyExpensesUSD * 12;

  const disposableMonthlyUSD = netMonthlyUSD - totalMonthlyExpensesUSD;
  const disposableAnnualUSD = netAnnualUSD - annualExpensesUSD;

  const savingsRatePct =
    netMonthlyUSD > 0 ? (disposableMonthlyUSD / netMonthlyUSD) * 100 : 0;

  return {
    city,
    grossAnnualUSD,
    grossMonthlyUSD,
    effectiveTaxRate: safeTaxRate,
    taxesAnnualUSD,
    taxesMonthlyUSD,
    netAnnualUSD,
    netMonthlyUSD,
    monthlyExpensesUSD: {
      housing,
      groceries,
      utilitiesTransit,
      healthcareLifestyle,
      total: totalMonthlyExpensesUSD,
    },
    annualExpensesUSD,
    disposableMonthlyUSD,
    disposableAnnualUSD,
    savingsRatePct,
  };
}

export function calculateComparison(input: EstimatorInput): ComparisonResult {
  const currentCity = getCityById(input.currentCityId);
  const targetCity = getCityById(input.targetCityId);

  const current = computeCityBreakdown(
    currentCity,
    input.currentSalary,
    input.currentCurrency,
    input.currentTaxRate,
    input.household,
    input.housingStyle,
    input.customCurrentHousingUSD
  );

  const target = computeCityBreakdown(
    targetCity,
    input.targetSalary,
    input.targetCurrency,
    input.targetTaxRate,
    input.household,
    input.housingStyle,
    input.customTargetHousingUSD
  );

  // Equivalent target gross salary (in USD) needed so that:
  // targetNetAnnualUSD - targetAnnualExpensesUSD == currentDisposableAnnualUSD
  // i.e. targetGrossUSD * (1 - targetTaxRate/100) = targetAnnualExpensesUSD + currentDisposableAnnualUSD
  const targetKeepFactor = Math.max(0.1, 1 - target.effectiveTaxRate / 100);
  const requiredNetAnnualUSD = Math.max(
    0,
    target.annualExpensesUSD + current.disposableAnnualUSD
  );
  const equivalentTargetSalaryUSD = requiredNetAnnualUSD / targetKeepFactor;
  const equivalentTargetSalaryLocal = Math.round(
    fromUsd(equivalentTargetSalaryUSD, input.targetCurrency)
  );

  const disposableMonthlyDeltaUSD =
    target.disposableMonthlyUSD - current.disposableMonthlyUSD;

  // Purchasing power delta: compare target net income adjusted for cost ratio vs current net income,
  // or compare disposable delta relative to current net monthly income when current disposable <= 0
  const purchasingPowerDeltaPct =
    Math.abs(current.disposableMonthlyUSD) >= 100
      ? (disposableMonthlyDeltaUSD / Math.abs(current.disposableMonthlyUSD)) * 100
      : current.netMonthlyUSD > 0
        ? (disposableMonthlyDeltaUSD / current.netMonthlyUSD) * 100
        : 0;

  const colRatio =
    current.monthlyExpensesUSD.total > 0
      ? target.monthlyExpensesUSD.total / current.monthlyExpensesUSD.total
      : 1;

  const currentCoverageRatio =
    current.monthlyExpensesUSD.total > 0
      ? current.netMonthlyUSD / current.monthlyExpensesUSD.total
      : 0;

  const targetCoverageRatio =
    target.monthlyExpensesUSD.total > 0
      ? target.netMonthlyUSD / target.monthlyExpensesUSD.total
      : 0;

  return {
    current,
    target,
    equivalentTargetSalaryLocal,
    equivalentTargetSalaryUSD,
    disposableMonthlyDeltaUSD,
    purchasingPowerDeltaPct,
    colRatio,
    targetCoverageRatio,
    currentCoverageRatio,
  };
}

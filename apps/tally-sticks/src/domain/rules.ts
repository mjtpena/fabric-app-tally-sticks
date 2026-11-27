import type { ActualLine, BudgetLine, Reforecast, VarianceNote } from '../model';
import { BIAS_RUN, MATERIAL_FLOOR, MATERIAL_PCT, TIMING_BAND, TIMING_HORIZON_MONTHS } from './config';

export interface LineVariance {
  lineName: string;
  plannedQty: number;
  plannedPrice: number;
  actualQty: number;
  actualPrice: number;
  budget: number;
  actual: number;
  totalVariance: number;
  priceVariance: number;
  volumeVariance: number;
}

/**
 * Rule 1: Variance = actual - budget (positive = unfavourable for costs).
 * priceVariance = (actualPrice - plannedPrice) * actualQty
 * volumeVariance = (actualQty - plannedQty) * plannedPrice
 * priceVariance + volumeVariance === totalVariance exactly.
 */
export function decomposeLine(
  lineName: string,
  plannedQty: number,
  plannedPrice: number,
  actualQty: number,
  actualPrice: number,
): LineVariance {
  const budget = plannedQty * plannedPrice;
  const actual = actualQty * actualPrice;
  const totalVariance = actual - budget;
  const priceVariance = (actualPrice - plannedPrice) * actualQty;
  const volumeVariance = (actualQty - plannedQty) * plannedPrice;

  return {
    lineName,
    plannedQty,
    plannedPrice,
    actualQty,
    actualPrice,
    budget,
    actual,
    totalVariance,
    priceVariance,
    volumeVariance,
  };
}

export interface CentreMonthDecomposition {
  centreId: string;
  month: string; // YYYY-MM
  lines: LineVariance[];
  budget: number;
  actual: number;
  totalVariance: number;
  priceVariance: number;
  volumeVariance: number;
  pureVolumeVariance: number;
  mixVariance: number;
  material: boolean;
  explained: boolean;
}

export function monthKey(iso: string): string {
  return iso.slice(0, 7);
}

/**
 * Rule 3: Materiality.
 * A variance is material when |variance| >= MATERIAL_PCT * |budget| OR |variance| >= MATERIAL_FLOOR.
 */
export function isMaterialVariance(variance: number, budget: number): boolean {
  const absVar = Math.abs(variance);
  const absBud = Math.abs(budget);
  return absVar >= MATERIAL_PCT * absBud || absVar >= MATERIAL_FLOOR;
}

/**
 * Rule 1 + Rule 2 + Rule 3:
 * Decomposes a centre-month into price, pure volume, and mix variances.
 * pureVolumeVariance + mixVariance === volumeVariance exactly.
 */
export function decomposeCentreMonth(
  centreId: string,
  month: string,
  budgetLines: BudgetLine[],
  actualLines: ActualLine[],
  notes: VarianceNote[],
): CentreMonthDecomposition {
  const bMap = new Map<string, BudgetLine>();
  const aMap = new Map<string, ActualLine>();
  const lineNames = new Set<string>();

  for (const b of budgetLines) {
    if (b.centreId === centreId && monthKey(b.month) === month) {
      bMap.set(b.lineName, b);
      lineNames.add(b.lineName);
    }
  }
  for (const a of actualLines) {
    if (a.centreId === centreId && monthKey(a.month) === month) {
      aMap.set(a.lineName, a);
      lineNames.add(a.lineName);
    }
  }

  const lines: LineVariance[] = [...lineNames].sort().map((name) => {
    const b = bMap.get(name);
    const a = aMap.get(name);
    return decomposeLine(
      name,
      b?.plannedQty ?? 0,
      b?.plannedPrice ?? 0,
      a?.actualQty ?? 0,
      a?.actualPrice ?? 0,
    );
  });

  const budget = lines.reduce((s, l) => s + l.budget, 0);
  const actual = lines.reduce((s, l) => s + l.actual, 0);
  const totalVariance = actual - budget;
  const priceVariance = lines.reduce((s, l) => s + l.priceVariance, 0);
  const volumeVariance = lines.reduce((s, l) => s + l.volumeVariance, 0);

  const sumPlannedQty = lines.reduce((s, l) => s + l.plannedQty, 0);
  const sumActualQty = lines.reduce((s, l) => s + l.actualQty, 0);

  let pureVolumeVariance = volumeVariance;
  let mixVariance = 0;

  if (sumPlannedQty !== 0) {
    const plannedAvgPrice = budget / sumPlannedQty;
    pureVolumeVariance = (sumActualQty - sumPlannedQty) * plannedAvgPrice;
    mixVariance = lines.reduce((s, l) => {
      const plannedShare = l.plannedQty / sumPlannedQty;
      return s + (l.actualQty - sumActualQty * plannedShare) * l.plannedPrice;
    }, 0);
  }

  const material = isMaterialVariance(totalVariance, budget);
  const explained = notes.some((n) => n.centreId === centreId && monthKey(n.month) === month);

  return {
    centreId,
    month,
    lines,
    budget,
    actual,
    totalVariance,
    priceVariance,
    volumeVariance,
    pureVolumeVariance,
    mixVariance,
    material,
    explained,
  };
}

export type BiasFlag = 'padding' | 'optimism' | 'none';

export interface ForecastQuality {
  mape: number | null;
  meanBias: number | null;
  maxPositiveRun: number;
  maxNegativeRun: number;
  biasFlag: BiasFlag;
  points: { month: string; forecast: number; actual: number; bias: number }[];
}

/**
 * Rule 4: MAPE and bias = mean((forecast - actual) / actual).
 * Bias > 0 in BIAS_RUN (4) consecutive months -> 'padding'; < 0 -> 'optimism'.
 */
export function computeForecastQuality(
  reforecasts: Reforecast[],
  actualByMonth: Map<string, number>,
): ForecastQuality {
  const sorted = [...reforecasts].sort((a, b) => monthKey(a.month).localeCompare(monthKey(b.month)));
  const points: { month: string; forecast: number; actual: number; bias: number }[] = [];

  for (const r of sorted) {
    const mk = monthKey(r.month);
    const actual = actualByMonth.get(mk);
    if (actual === undefined || actual === 0) continue;
    const bias = (r.forecastAmount - actual) / actual;
    points.push({ month: mk, forecast: r.forecastAmount, actual, bias });
  }

  if (points.length === 0) {
    return { mape: null, meanBias: null, maxPositiveRun: 0, maxNegativeRun: 0, biasFlag: 'none', points };
  }

  const mape = points.reduce((s, p) => s + Math.abs(p.bias), 0) / points.length;
  const meanBias = points.reduce((s, p) => s + p.bias, 0) / points.length;

  let posRun = 0;
  let negRun = 0;
  let maxPos = 0;
  let maxNeg = 0;
  for (const p of points) {
    if (p.bias > 0) {
      posRun++;
      negRun = 0;
      if (posRun > maxPos) maxPos = posRun;
    } else if (p.bias < 0) {
      negRun++;
      posRun = 0;
      if (negRun > maxNeg) maxNeg = negRun;
    } else {
      posRun = 0;
      negRun = 0;
    }
  }

  const biasFlag: BiasFlag =
    maxPos >= BIAS_RUN ? 'padding' : maxNeg >= BIAS_RUN ? 'optimism' : 'none';

  return { mape, meanBias, maxPositiveRun: maxPos, maxNegativeRun: maxNeg, biasFlag, points };
}

export type TimingClass = 'timing' | 'permanent' | 'immaterial';

/**
 * Rule 5: A material variance is 'timing' if cumulative variance returns within TIMING_BAND (2%)
 * of cumulative budget within TIMING_HORIZON_MONTHS (3) months; otherwise 'permanent'.
 */
export function classifyTiming(
  orderedMonths: { month: string; budget: number; actual: number; material: boolean }[],
  targetIndex: number,
): TimingClass {
  const target = orderedMonths[targetIndex];
  if (!target || !target.material) return 'immaterial';

  let cumBudget = 0;
  let cumActual = 0;
  for (let i = 0; i <= targetIndex; i++) {
    cumBudget += orderedMonths[i].budget;
    cumActual += orderedMonths[i].actual;
  }

  const limit = Math.min(orderedMonths.length - 1, targetIndex + TIMING_HORIZON_MONTHS);
  for (let j = targetIndex + 1; j <= limit; j++) {
    cumBudget += orderedMonths[j].budget;
    cumActual += orderedMonths[j].actual;
    if (cumBudget > 0 && Math.abs(cumActual - cumBudget) <= TIMING_BAND * cumBudget) {
      return 'timing';
    }
  }

  return 'permanent';
}

/**
 * Rule 5: Exit gap = (Q4 mean monthly actual * 12) - next year's annual budget.
 */
export function computeExitGap(q4MonthlyActuals: number[], nextYearAnnualBudget: number): number {
  if (q4MonthlyActuals.length === 0) return -nextYearAnnualBudget;
  const q4Mean = q4MonthlyActuals.reduce((s, v) => s + v, 0) / q4MonthlyActuals.length;
  return q4Mean * 12 - nextYearAnnualBudget;
}

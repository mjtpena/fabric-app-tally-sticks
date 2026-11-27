import { describe, expect, it } from 'vitest';

import type { ActualLine, BudgetLine, Reforecast } from '../model';
import {
  classifyTiming,
  computeExitGap,
  computeForecastQuality,
  decomposeCentreMonth,
  decomposeLine,
  isMaterialVariance,
} from './rules';

describe('Tally Sticks domain rules', () => {
  it('AC1: price + volume equals total variance to the cent (including negatives and zero qty); pure volume + mix equals volume', () => {
    const cases: [number, number, number, number][] = [
      [100, 25.5, 120, 28.0],
      [50, 120, 0, 130], // zero actual qty
      [0, 80, 15, 95], // zero planned qty
      [40, 100, 35, 90], // favourable variance (negative)
    ];

    for (const [pq, pp, aq, ap] of cases) {
      const res = decomposeLine('Line', pq, pp, aq, ap);
      expect(res.priceVariance + res.volumeVariance).toBeCloseTo(res.totalVariance, 8);
    }

    const bLines: BudgetLine[] = [
      { id: 'b1', centreId: 'c1', lineName: 'Senior', month: '2026-06-01T00:00:00.000Z', plannedQty: 10, plannedPrice: 12000 },
      { id: 'b2', centreId: 'c1', lineName: 'Junior', month: '2026-06-01T00:00:00.000Z', plannedQty: 20, plannedPrice: 6000 },
    ];
    const aLines: ActualLine[] = [
      { id: 'a1', centreId: 'c1', lineName: 'Senior', month: '2026-06-01T00:00:00.000Z', actualQty: 14, actualPrice: 12500 },
      { id: 'a2', centreId: 'c1', lineName: 'Junior', month: '2026-06-01T00:00:00.000Z', actualQty: 18, actualPrice: 6000 },
    ];

    const decomp = decomposeCentreMonth('c1', '2026-06', bLines, aLines, []);
    expect(decomp.priceVariance + decomp.volumeVariance).toBeCloseTo(decomp.totalVariance, 8);
    expect(decomp.pureVolumeVariance + decomp.mixVariance).toBeCloseTo(decomp.volumeVariance, 8);
  });

  it('AC2: 4% variance on $30,000 ($1,200) is not material; $1,800 on $30,000 is material', () => {
    expect(isMaterialVariance(1200, 30000)).toBe(false);
    expect(isMaterialVariance(1800, 30000)).toBe(true);
    expect(isMaterialVariance(2000, 100000)).toBe(true);
  });

  it('AC3: a material variance that returns within 2% of cumulative budget in two months is labelled timing', () => {
    const months = [
      { month: '2026-01', budget: 10000, actual: 10000, material: false },
      { month: '2026-02', budget: 10000, actual: 13000, material: true }, // +3000 cum
      { month: '2026-03', budget: 10000, actual: 9000, material: false }, // +2000 cum
      { month: '2026-04', budget: 10000, actual: 8200, material: false }, // +200 on 40000 = 0.5% <= 2%
    ];
    expect(classifyTiming(months, 1)).toBe('timing');

    const permanentMonths = [
      { month: '2026-01', budget: 10000, actual: 10000, material: false },
      { month: '2026-02', budget: 10000, actual: 14000, material: true },
      { month: '2026-03', budget: 10000, actual: 10000, material: false },
      { month: '2026-04', budget: 10000, actual: 10000, material: false },
      { month: '2026-05', budget: 10000, actual: 10000, material: false },
    ];
    expect(classifyTiming(permanentMonths, 1)).toBe('permanent');
  });

  it('AC4: five and four consecutive months of positive bias show padding; three do not', () => {
    const makeSeries = (n: number): { reforecasts: Reforecast[]; actuals: Map<string, number> } => {
      const reforecasts: Reforecast[] = [];
      const actuals = new Map<string, number>();
      for (let i = 1; i <= n; i++) {
        const m = `2026-0${i}`;
        reforecasts.push({
          id: `r${i}`,
          centreId: 'c1',
          madeOn: `${m}-01T00:00:00.000Z`,
          month: `${m}-01T00:00:00.000Z`,
          forecastAmount: 11000,
          ownerSub: 'u1',
        });
        actuals.set(m, 10000);
      }
      return { reforecasts, actuals };
    };

    const s5 = makeSeries(5);
    expect(computeForecastQuality(s5.reforecasts, s5.actuals).biasFlag).toBe('padding');

    const s4 = makeSeries(4);
    expect(computeForecastQuality(s4.reforecasts, s4.actuals).biasFlag).toBe('padding');

    const s3 = makeSeries(3);
    expect(computeForecastQuality(s3.reforecasts, s3.actuals).biasFlag).toBe('none');
  });

  it('Rule 5: computes exit gap from Q4 mean monthly actual', () => {
    expect(computeExitGap([10000, 11000, 12000], 120000)).toBeCloseTo(12000, 6);
  });
});

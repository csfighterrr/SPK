/**
 * Phase 4 — Post-Borda price point optimizer.
 *
 * After the group decision identifies the winning tier,
 * this module finds the optimal precise price within that tier
 * using a sweep of candidate prices.
 */

import type { PricePoint, SweepResult, OptimizationWeights, DemandData } from './types';
import { estimateVolume, computeRevenue, computeGrossProfit } from './demand';
import { minMaxNormalize } from './derivation';

/**
 * Normalize an array of values to [0, 1] range for compositing.
 * Used internally in sweepOptimalPrice to make profit and revenue comparable.
 */
function normalizeToRange(values: number[]): number[] {
  const min = Math.min(...values);
  const max = Math.max(...values);
  if (max === min) return values.map(() => 0.5);
  return values.map((v) => (v - min) / (max - min));
}

/**
 * Sweep the price range and find the optimal price point.
 *
 * @param floor - Minimum price in the winning tier.
 * @param ceiling - Maximum price in the winning tier.
 * @param step - Price increment (default 1000 for Rp 1.000).
 * @param unitCost - Variable cost per unit.
 * @param fixedCostMonthly - Total fixed costs per month.
 * @param demandData - Elasticity, reference price, volume.
 * @param optWeights - Goal and custom weights for profit/revenue trade-off.
 * @returns SweepResult with all candidate points and the optimal one.
 */
export function sweepOptimalPrice(
  floor: number,
  ceiling: number,
  step: number,
  unitCost: number,
  fixedCostMonthly: number,
  demandData: DemandData,
  optWeights: OptimizationWeights,
  winningTierName: string = ''
): SweepResult {
  const { elasticity, referencePrice, referenceVolume } = demandData;
  const points: PricePoint[] = [];

  // Generate all candidate prices
  for (let price = Math.ceil(floor / step) * step; price <= ceiling; price += step) {
    const volume = estimateVolume(referencePrice, referenceVolume, elasticity, price);
    const revenue = computeRevenue(price, volume);
    const grossProfit = computeGrossProfit(price, volume, unitCost, fixedCostMonthly);

    points.push({
      price,
      volume,
      revenue,
      grossProfit,
      compositeScore: 0 // will be computed below
    });
  }

  if (points.length === 0) {
    // Single point at midpoint
    const mid = (floor + ceiling) / 2;
    const vol = estimateVolume(referencePrice, referenceVolume, elasticity, mid);
    const rev = computeRevenue(mid, vol);
    const gp = computeGrossProfit(mid, vol, unitCost, fixedCostMonthly);
    points.push({
      price: mid,
      volume: vol,
      revenue: rev,
      grossProfit: gp,
      compositeScore: 0.5
    });
  }

  // Normalize profit and revenue to [0, 1] for compositing
  const profits = points.map((p) => p.grossProfit);
  const revenues = points.map((p) => p.revenue);
  const normProfits = normalizeToRange(profits);
  const normRevenues = normalizeToRange(revenues);

  // Determine weights based on goal
  let profitW = 0.5;
  let revenueW = 0.5;

  if (optWeights.goal === 'maximize_profit') {
    profitW = 1;
    revenueW = 0;
  } else if (optWeights.goal === 'maximize_revenue') {
    profitW = 0;
    revenueW = 1;
  } else {
    profitW = optWeights.profitWeight;
    revenueW = optWeights.revenueWeight;
  }

  // Compute composite scores
  for (let i = 0; i < points.length; i++) {
    points[i].compositeScore =
      profitW * normProfits[i] + revenueW * normRevenues[i];
  }

  // Find optimal (highest composite score)
  const optimal = points.reduce((best, curr) =>
    curr.compositeScore > best.compositeScore ? curr : best
  );

  return {
    floor,
    ceiling,
    winningTierName,
    points,
    optimal
  };
}

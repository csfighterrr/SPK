/**
 * Phase 0, Module C — Price elasticity & demand estimation.
 * Pure mathematical functions.
 */

import type { TierBoundary, TierDemand, DemandData } from './types';

/**
 * Estimate sales volume at a target price using price elasticity of demand.
 *
 * Formula:
 *   pct_change = (target_price - reference_price) / reference_price
 *   vol = reference_volume * (1 + elasticity * pct_change)
 *
 * Volume is clamped to non-negative.
 *
 * @param refPrice - Reference/current price.
 * @param refVolume - Estimated volume at reference price.
 * @param elasticity - Price elasticity of demand (PED), typically negative.
 * @param targetPrice - Price to estimate volume for.
 * @returns Estimated volume (≥ 0).
 */
export function estimateVolume(
  refPrice: number,
  refVolume: number,
  elasticity: number,
  targetPrice: number
): number {
  if (refPrice <= 0) return refVolume;
  const pctChange = (targetPrice - refPrice) / refPrice;
  const vol = refVolume * (1 + elasticity * pctChange);
  return Math.max(0, Math.round(vol));
}

/**
 * Compute revenue at a given price and volume.
 * Formula: revenue = price * volume
 */
export function computeRevenue(price: number, volume: number): number {
  return price * volume;
}

/**
 * Compute gross profit at a given price, volume, unit cost, and fixed costs.
 * Formula: gross_profit = (price - unit_cost) * volume - fixed_cost_monthly
 */
export function computeGrossProfit(
  price: number,
  volume: number,
  unitCost: number,
  fixedCostMonthly: number
): number {
  return (price - unitCost) * volume - fixedCostMonthly;
}

/**
 * Compute volume sensitivity to a ±10% volume shock.
 *
 * For risk estimation:
 *   profit_up   = (price - unit_cost) * volume * 1.1 - fixed_cost
 *   profit_down = (price - unit_cost) * volume * 0.9 - fixed_cost
 *   range = profit_up - profit_down  (profit volatility proxy)
 */
export function volumeSensitivity(
  price: number,
  volume: number,
  unitCost: number,
  fixedCostMonthly: number
): { profitUp: number; profitDown: number; range: number } {
  const margin = price - unitCost;
  const profitUp = margin * volume * 1.1 - fixedCostMonthly;
  const profitDown = margin * volume * 0.9 - fixedCostMonthly;
  return {
    profitUp,
    profitDown,
    range: profitUp - profitDown
  };
}

/**
 * Compute demand estimates for all tiers.
 *
 * @param tiers - Tier boundaries with midpoints.
 * @param demandData - Elasticity, reference price, reference volume.
 * @param unitCost - Variable cost per unit.
 * @param fixedCostMonthly - Total fixed costs per month.
 * @returns Array of TierDemand per tier.
 */
export function computeTierDemand(
  tiers: TierBoundary[],
  demandData: DemandData,
  unitCost: number,
  fixedCostMonthly: number
): TierDemand[] {
  const { elasticity, referencePrice, referenceVolume } = demandData;

  return tiers.map((tier) => {
    const estimatedVolume = estimateVolume(
      referencePrice,
      referenceVolume,
      elasticity,
      tier.midpoint
    );
    const estimatedRevenue = computeRevenue(tier.midpoint, estimatedVolume);
    const estimatedGrossProfit = computeGrossProfit(
      tier.midpoint,
      estimatedVolume,
      unitCost,
      fixedCostMonthly
    );

    return {
      tierIndex: tier.tierIndex,
      tierName: tier.tierName,
      midpoint: tier.midpoint,
      estimatedVolume,
      estimatedRevenue,
      estimatedGrossProfit
    };
  });
}

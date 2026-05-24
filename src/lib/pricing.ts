/**
 * Phase 0, Module A — Cost-plus tier boundary model.
 * Pure mathematical functions, no side effects, fully unit-testable.
 */

import type { TierBoundary } from './types';

/**
 * Compute breakeven price.
 * Formula: breakeven = unit_cost + (fixed_cost_monthly / min_volume_est)
 *
 * If min_volume_est = 0, returns Infinity (cannot breakeven without volume).
 */
export function computeBreakeven(
  unitCost: number,
  fixedCostMonthly: number,
  minVolumeEst: number
): number {
  if (minVolumeEst <= 0) return Infinity;
  return unitCost + fixedCostMonthly / minVolumeEst;
}

/**
 * Compute tier floor prices using target margins.
 * Formula: floor[tier] = unit_cost / (1 - target_margin[tier])
 *
 * This is the cost-plus formula: price = cost / (1 - margin%).
 * Example: cost=100, margin=20% → floor = 100/0.80 = 125
 */
export function computeTierFloors(
  unitCost: number,
  targetMargins: number[]
): number[] {
  return targetMargins.map((margin) => {
    if (margin >= 1) return Infinity; // 100%+ margin impossible
    if (margin < 0) return 0;
    return unitCost / (1 - margin);
  });
}

/**
 * Compute tier ceiling prices.
 *
 * Economy ceiling    = floor[Competitive] - 1  (tiers must not overlap)
 * Competitive ceiling = floor[Premium] - 1
 * Last tier ceiling   = floor[last] * ceilingMultiplier (default 1.8)
 *
 * If any ceiling would be below its own floor, floor wins.
 */
export function computeTierCeilings(
  floors: number[],
  ceilingMultiplier: number = 1.8
): number[] {
  const n = floors.length;
  const ceilings: number[] = new Array(n).fill(0);

  for (let i = 0; i < n; i++) {
    if (i < n - 1) {
      // Not the last tier: ceiling = next tier's floor minus 1
      ceilings[i] = Math.max(floors[i], floors[i + 1] - 1);
    } else {
      // Last tier: ceiling = floor * multiplier
      ceilings[i] = floors[i] * ceilingMultiplier;
    }
  }

  return ceilings;
}

/**
 * Adjust tier boundaries to market reality.
 *
 * Rules:
 *   economy_range     = [max(floor[Economy], market_min * 0.85),  market_p25]
 *   competitive_range = [market_p25,                                market_p75]
 *   premium_range     = [market_p75,                                market_max * 1.3]
 *
 * Conflict resolution: if cost-floor > market boundary, cost floor wins.
 *
 * Returns adjusted floors and ceilings.
 */
export function adjustBoundariesToMarket(
  costFloors: number[],
  marketMin: number,
  marketMax: number,
  marketP25: number,
  marketP75: number
): { floors: number[]; ceilings: number[]; warnings: string[] } {
  const n = costFloors.length;
  const floors: number[] = new Array(n).fill(0);
  const ceilings: number[] = new Array(n).fill(0);
  const warnings: string[] = [];

  const marketFloors = [
    marketMin * 0.85,
    marketP25,
    marketP75
  ];
  const marketCeilings = [
    marketP25,
    marketP75,
    marketMax * 1.3
  ];

  for (let i = 0; i < n && i < 3; i++) {
    // Floor: max of cost-driven and market-driven
    floors[i] = Math.max(costFloors[i] ?? 0, marketFloors[i] ?? 0);

    if (floors[i] > (marketFloors[i] ?? 0) + 1) {
      warnings.push(
        `${i === 0 ? 'Economy' : i === 1 ? 'Competitive' : 'Premium'} tier floor raised due to cost constraints.`
      );
    }

    // Ceiling: market ceiling, but never below floor
    ceilings[i] = Math.max(floors[i], marketCeilings[i] ?? floors[i]);
  }

  // For tiers beyond index 3, keep cost-based floors and estimate ceilings
  for (let i = 3; i < n; i++) {
    floors[i] = costFloors[i] ?? 0;
    ceilings[i] = floors[i] * 1.8;
  }

  return { floors, ceilings, warnings };
}

/**
 * Build complete tier boundary objects with metadata.
 *
 * @param tierNames - Names of each tier (from alternatives).
 * @param unitCost - Unit cost for implied margin calculation.
 * @param breakeven - Breakeven price for loss-making check.
 * @param floors - Adjusted floor prices.
 * @param ceilings - Adjusted ceiling prices.
 * @returns Array of TierBoundary objects.
 */
export function buildTierBoundaries(
  tierNames: string[],
  unitCost: number,
  breakeven: number,
  floors: number[],
  ceilings: number[]
): TierBoundary[] {
  return tierNames.map((name, i) => {
    const floor = floors[i] ?? 0;
    const ceiling = ceilings[i] ?? 0;
    const midpoint = (floor + ceiling) / 2;

    // Implied margin at midpoint: (mid - cost) / mid
    const impliedMargin = midpoint > 0 ? (midpoint - unitCost) / midpoint : 0;

    // Loss-making: floor < breakeven means selling at floor loses money
    const isLossMaking = floor < breakeven - 1;

    return {
      tierIndex: i,
      tierName: name,
      floor,
      ceiling,
      midpoint,
      impliedMargin,
      isLossMaking
    };
  });
}

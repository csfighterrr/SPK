/**
 * Phase 0, Module 4 — Auto-derive TOPSIS criterion scores.
 *
 * Bridges the cost-plus/market/elasticity model into the TOPSIS score matrix.
 * All TOPSIS scores are normalized to [1, 10] via min-max scaling.
 *
 * Cost criteria (lower raw = better): invertNormalize(raw, vmin, vmax)
 *   = minMaxNormalize(vmax + vmin - raw, vmin, vmax)
 */

import type { TierBoundary, TierDemand, DerivedScore, DemandData } from './types';
import { computeTierDemand } from './demand';
import { volumeSensitivity } from './demand';

/**
 * Min-max normalize a value to [1, 10].
 * Formula: 1 + 9 * (v - vmin) / (vmax - vmin)
 *
 * If vmax === vmin (all values equal), returns 5.5 (midpoint).
 */
export function minMaxNormalize(v: number, vmin: number, vmax: number): number {
  if (vmax === vmin) return 5.5;
  return 1 + 9 * (v - vmin) / (vmax - vmin);
}

/**
 * Invert normalization for cost criteria.
 * Lower raw value → higher score.
 * Equivalent to minMaxNormalize(vmax + vmin - raw, vmin, vmax).
 */
export function invertNormalize(v: number, vmin: number, vmax: number): number {
  if (vmax === vmin) return 5.5;
  return minMaxNormalize(vmax + vmin - v, vmin, vmax);
}

/**
 * Normalize a raw value array to [1, 10].
 *
 * @param values - Raw values per alternative.
 * @param type - 'benefit' (higher=better) or 'cost' (lower=better).
 * @returns Normalized scores [1–10] per alternative.
 */
export function deriveScore(
  values: number[],
  type: 'benefit' | 'cost'
): number[] {
  if (values.length === 0) return [];

  const vmin = Math.min(...values);
  const vmax = Math.max(...values);

  if (type === 'cost') {
    return values.map((v) => invertNormalize(v, vmin, vmax));
  }
  return values.map((v) => minMaxNormalize(v, vmin, vmax));
}

/**
 * C1 — Profit Margin score.
 * raw[tier] = (mid[tier] - unit_cost) / mid[tier]  (gross margin %)
 * Benefit criterion: higher margin = better.
 */
export function profitMarginScore(
  tiers: TierBoundary[],
  unitCost: number
): number[] {
  return tiers.map((t) =>
    t.midpoint > 0 ? (t.midpoint - unitCost) / t.midpoint : 0
  );
}

/**
 * C2 — Price Competitiveness score.
 * raw[tier] = 1 / abs(mid[tier] - market_mean)  (closer to mean = more competitive)
 * If mid == market_mean, uses a large number (1e6).
 * Benefit criterion.
 */
export function competitivenessScore(
  tiers: TierBoundary[],
  marketMean: number
): number[] {
  if (marketMean <= 0) {
    return tiers.map((t) => (t.midpoint > 0 ? 1e6 / t.midpoint : 0));
  }
  return tiers.map((t) => {
    const diff = Math.abs(t.midpoint - marketMean);
    if (diff < 0.01) return 1e6;
    return 1 / diff;
  });
}

/**
 * C3 — Sales Volume Potential score.
 * raw[tier] = vol[tier]  (from elasticity model)
 * Benefit criterion: higher volume = better.
 */
export function volumePotentialScore(
  tierDemands: TierDemand[]
): number[] {
  return tierDemands.map((td) => td.estimatedVolume);
}

/**
 * C4 — Production Cost Viability score.
 * raw[tier] = (mid[tier] - breakeven) / mid[tier]  (headroom above breakeven)
 * Benefit criterion: higher headroom = better.
 */
export function costViabilityScore(
  tiers: TierBoundary[],
  breakeven: number
): number[] {
  return tiers.map((t) =>
    t.midpoint > 0 ? (t.midpoint - breakeven) / t.midpoint : 0
  );
}

/**
 * C5 — Financial Risk score (cost criterion).
 *
 * Computes the range of gross profit under ±10% volume shock.
 * Lower range = lower risk = higher score (after inversion).
 */
export function riskProxyScore(
  tiers: TierBoundary[],
  unitCost: number,
  fixedCostMonthly: number,
  demandData: DemandData
): number[] {
  const tierDemands = computeTierDemand(tiers, demandData, unitCost, fixedCostMonthly);

  const rawValues: number[] = [];

  for (let i = 0; i < tiers.length; i++) {
    const td = tierDemands[i];
    if (!td) {
      rawValues.push(0);
      continue;
    }

    const sensitivity = volumeSensitivity(
      td.midpoint,
      td.estimatedVolume,
      unitCost,
      fixedCostMonthly
    );

    // Raw risk = profit range (higher = more volatile = worse)
    rawValues.push(sensitivity.range);
  }

  return rawValues;
}

/**
 * Auto-derive all 5 TOPSIS criterion scores from the pricing model.
 *
 * Returns one DerivedScore per criterion, containing both raw and
 * normalized values for each alternative/tier.
 *
 * @param tiers - Tier boundary objects.
 * @param unitCost - Unit variable cost.
 * @param fixedCostMonthly - Total fixed costs per month.
 * @param breakeven - Breakeven price.
 * @param marketMean - Mean competitor market price.
 * @param demandData - Elasticity and reference data.
 * @returns Array of 5 DerivedScore objects.
 */
export function autoDeriveAllScores(
  tiers: TierBoundary[],
  unitCost: number,
  fixedCostMonthly: number,
  breakeven: number,
  marketMean: number,
  demandData: DemandData
): DerivedScore[] {
  // Compute intermediate data
  const tierDemands = computeTierDemand(tiers, demandData, unitCost, fixedCostMonthly);

  // Raw values for each criterion
  const c1Raw = profitMarginScore(tiers, unitCost);
  const c2Raw = competitivenessScore(tiers, marketMean);
  const c3Raw = volumePotentialScore(tierDemands);
  const c4Raw = costViabilityScore(tiers, breakeven);
  const c5Raw = riskProxyScore(tiers, unitCost, fixedCostMonthly, demandData);

  return [
    {
      criterionId: 'C1',
      criterionName: 'Profit Margin',
      criterionType: 'benefit',
      rawValues: c1Raw,
      derivedScores: deriveScore(c1Raw, 'benefit')
    },
    {
      criterionId: 'C2',
      criterionName: 'Price Competitiveness',
      criterionType: 'benefit',
      rawValues: c2Raw,
      derivedScores: deriveScore(c2Raw, 'benefit')
    },
    {
      criterionId: 'C3',
      criterionName: 'Sales Volume Potential',
      criterionType: 'benefit',
      rawValues: c3Raw,
      derivedScores: deriveScore(c3Raw, 'benefit')
    },
    {
      criterionId: 'C4',
      criterionName: 'Production Cost Viability',
      criterionType: 'benefit',
      rawValues: c4Raw,
      derivedScores: deriveScore(c4Raw, 'benefit')
    },
    {
      criterionId: 'C5',
      criterionName: 'Financial Risk',
      criterionType: 'cost',
      rawValues: c5Raw,
      derivedScores: deriveScore(c5Raw, 'cost')
    }
  ];
}

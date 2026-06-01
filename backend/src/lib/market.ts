/**
 * Phase 0, Module B — Market statistics for competitor benchmarking.
 * Pure mathematical functions.
 */

import type { MarketStats, CompetitorEntry } from './types';

/**
 * Compute the k-th percentile of a numeric array using linear interpolation.
 *
 * @param sorted - Sorted array of numbers (ascending).
 * @param k - Percentile (0–100).
 * @returns The k-th percentile value.
 */
export function percentile(sorted: number[], k: number): number {
  if (sorted.length === 0) return 0;
  if (sorted.length === 1) return sorted[0];

  // Position in [0, n-1]
  const pos = (k / 100) * (sorted.length - 1);
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);

  if (lo === hi) return sorted[lo];

  const frac = pos - lo;
  return sorted[lo] * (1 - frac) + sorted[hi] * frac;
}

/**
 * Compute market statistics from competitor price data.
 *
 * @param competitors - Array of competitor entries.
 * @returns MarketStats with min, max, mean, median, p25, p75.
 */
export function computeMarketStats(competitors: CompetitorEntry[]): MarketStats {
  const prices = competitors.map((c) => c.price);

  if (prices.length === 0) {
    return { min: 0, max: 0, mean: 0, median: 0, p25: 0, p75: 0 };
  }

  const sorted = [...prices].sort((a, b) => a - b);
  const n = sorted.length;

  const min = sorted[0];
  const max = sorted[n - 1];
  const mean = prices.reduce((a, b) => a + b, 0) / n;

  // Median
  let median: number;
  if (n % 2 === 0) {
    median = (sorted[n / 2 - 1] + sorted[n / 2]) / 2;
  } else {
    median = sorted[Math.floor(n / 2)];
  }

  const p25 = percentile(sorted, 25);
  const p75 = percentile(sorted, 75);

  return { min, max, mean, median, p25, p75 };
}

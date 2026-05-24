/**
 * Borda Count aggregation method for Group Decision Support.
 *
 * Borda score for alternative i from decision-maker k:
 *   borda[k][i] = M - rank[k][i]
 *   (rank 1 → M-1 points, rank 2 → M-2 points, ..., rank M → 0 points)
 *
 * Aggregate Borda score:
 *   total_borda[i] = sum_k(borda[k][i])
 *
 * Tie-breaking: if total_borda ties, use mean TOPSIS CC score across all DMs.
 *
 * Pure mathematical functions — fully unit-testable.
 */

import type { BordaResult, TOPSISResult } from './types';
import { isDebugMode, logVector, logMatrix } from './debug';

/**
 * Compute Borda scores for each alternative from each decision-maker's ranking.
 *
 * Formula: borda[k][i] = M - rank[k][i]
 * where M = number of alternatives, rank is 1-based (1 = best).
 *
 * @param allRankings - Array of ranking vectors, one per DM.
 *   each ranking[i] is the 1-based rank of alternative i from that DM.
 * @returns Matrix [dmIndex][altIndex] of Borda point contributions.
 */
export function bordaScores(allRankings: number[][]): number[][] {
  const numDMs = allRankings.length;
  if (numDMs === 0) return [];

  const M = allRankings[0].length;

  const scores: number[][] = [];
  for (let k = 0; k < numDMs; k++) {
    const dmScores: number[] = [];
    for (let i = 0; i < M; i++) {
      // M alternatives: rank 1 → M-1, rank M → 0
      dmScores.push(M - allRankings[k][i]);
    }
    scores.push(dmScores);
  }

  return scores;
}

/**
 * Aggregate Borda scores across all decision-makers.
 * Formula: total_borda[i] = sum_k(borda[k][i])
 *
 * @param bordaScoreMatrix - Borda scores [dmIndex][altIndex].
 * @returns Total Borda score per alternative.
 */
export function bordaAggregate(bordaScoreMatrix: number[][]): number[] {
  const numDMs = bordaScoreMatrix.length;
  if (numDMs === 0) return [];

  const M = bordaScoreMatrix[0].length;
  const totals: number[] = new Array(M).fill(0);

  for (let k = 0; k < numDMs; k++) {
    for (let i = 0; i < M; i++) {
      totals[i] += bordaScoreMatrix[k][i];
    }
  }

  return totals;
}

/**
 * Compute mean closeness coefficient across all DMs for each alternative.
 * Used as the tie-breaker when total Borda scores are equal.
 *
 * @param topsisResults - All TOPSIS results (one per DM).
 * @returns Mean CC[i] for each alternative.
 */
export function meanClosenessCoefficients(
  topsisResults: TOPSISResult[]
): number[] {
  const M = topsisResults[0]?.closenessCoefficients.length ?? 0;
  const K = topsisResults.length;
  if (M === 0 || K === 0) return [];

  const meanCC: number[] = new Array(M).fill(0);

  for (const result of topsisResults) {
    for (let i = 0; i < M; i++) {
      meanCC[i] += result.closenessCoefficients[i] / K;
    }
  }

  return meanCC;
}

/**
 * Final ranking with tie-breaker.
 *
 * Primary: sort by total_borda descending.
 * Tie-breaker: if total_borda equal, sort by meanCC descending.
 * Returns both rankings and a boolean indicating which alternatives were tied.
 *
 * @param totalBorda - Aggregate Borda scores per alternative.
 * @param meanCC - Mean closeness coefficients per alternative.
 * @returns Final 1-based rankings and tie indicators.
 */
export function tieBreaker(
  totalBorda: number[],
  meanCC: number[]
): { finalRankings: number[]; ties: boolean[] } {
  const M = totalBorda.length;

  // Detect ties in totalBorda
  const ties: boolean[] = new Array(M).fill(false);
  const bordaCounts = new Map<number, number>();
  for (let i = 0; i < M; i++) {
    bordaCounts.set(totalBorda[i], (bordaCounts.get(totalBorda[i]) ?? 0) + 1);
  }
  for (let i = 0; i < M; i++) {
    if ((bordaCounts.get(totalBorda[i]) ?? 0) > 1) {
      ties[i] = true;
    }
  }

  // Create sort key: primary = totalBorda, secondary = meanCC (both descending)
  const indexed = totalBorda.map((val, idx) => ({
    val,
    idx,
    tieValue: meanCC[idx]
  }));

  indexed.sort((a, b) => {
    if (b.val !== a.val) return b.val - a.val;
    return b.tieValue - a.tieValue;
  });

  const finalRankings = new Array(M).fill(0);
  for (let i = 0; i < indexed.length; i++) {
    finalRankings[indexed[i].idx] = i + 1;
  }

  return { finalRankings, ties };
}

/**
 * Full Borda Count computation from all TOPSIS results.
 *
 * @param topsisResults - Array of TOPSIS results, one per decision-maker.
 * @returns Complete BordaResult.
 */
export function computeBorda(topsisResults: TOPSISResult[]): BordaResult {
  const debug = isDebugMode();

  const allRankings = topsisResults.map((r) => r.rankings);
  const bordaScoreMatrix = bordaScores(allRankings);
  const totalBorda = bordaAggregate(bordaScoreMatrix);
  const meanCC = meanClosenessCoefficients(topsisResults);
  const { finalRankings, ties } = tieBreaker(totalBorda, meanCC);

  if (debug) {
    console.group('Borda Count Aggregation');
    logMatrix('Borda Scores [DM][Alt]', bordaScoreMatrix);
    logVector('Total Borda', totalBorda);
    logVector('Mean CC (tiebreaker)', meanCC);
    logVector('Final Rankings (1 = best)', finalRankings);
    logVector('Ties (true = tied)', ties.map((t) => (t ? 1 : 0)) as any);
    console.groupEnd();
  }

  return {
    bordaScores: bordaScoreMatrix,
    totalBorda,
    finalRankings,
    meanCC,
    ties
  };
}

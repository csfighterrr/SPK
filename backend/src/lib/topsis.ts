/**
 * TOPSIS (Technique for Order Preference by Similarity to Ideal Solution)
 * Pure mathematical functions — fully unit-testable, no side effects.
 *
 * Implements the 7-step TOPSIS method:
 *   1. Build decision matrix X[i][j]
 *   2. Normalize: r[i][j] = x[i][j] / sqrt(sum_i(x[i][j]^2))
 *   3. Apply weights: v[i][j] = w[j] * r[i][j]
 *   4. Determine ideal solutions A+ and A-
 *   5. Euclidean distances D+ and D-
 *   6. Closeness coefficient: CC[i] = D-[i] / (D+[i] + D-[i])
 *   7. Rank by CC descending (rank 1 = highest CC)
 */

import type { TOPSISResult } from './types';
import { isDebugMode, logMatrix, logVector } from './debug';

/** Small epsilon to prevent division-by-zero in normalization */
const EPSILON = 1e-9;

/**
 * Step 2 — Vector (Euclidean) normalization.
 * Formula: r[i][j] = x[i][j] / sqrt(sum_i(x[i][j]^2))
 * If the column sum-of-squares is 0 (or near-zero), all r[i][j] = 0.
 *
 * @param matrix - Decision matrix [alternative][criterion], raw scores.
 * @returns Normalized matrix (same dimensions).
 */
export function normalize(matrix: number[][]): number[][] {
  const m = matrix.length;
  if (m === 0) return [];
  const n = matrix[0].length;
  if (n === 0) return matrix.map(() => []);

  // Compute divisor for each column: sqrt(sum of squares)
  const divisors: number[] = [];
  for (let j = 0; j < n; j++) {
    let sumSq = 0;
    for (let i = 0; i < m; i++) {
      sumSq += matrix[i][j] * matrix[i][j];
    }
    divisors.push(Math.sqrt(sumSq) || EPSILON);
  }

  // Normalize each cell
  const result: number[][] = [];
  for (let i = 0; i < m; i++) {
    const row: number[] = [];
    for (let j = 0; j < n; j++) {
      row.push(matrix[i][j] / divisors[j]);
    }
    result.push(row);
  }

  return result;
}

/**
 * Step 3 — Apply criteria weights to normalized matrix.
 * Formula: v[i][j] = w[j] * r[i][j]
 *
 * @param normalized - Normalized decision matrix [alt][criterion].
 * @param weights - Criterion weights w[j], should sum to 1.0.
 * @returns Weighted normalized matrix (same dimensions).
 */
export function applyWeights(
  normalized: number[][],
  weights: number[]
): number[][] {
  const m = normalized.length;
  if (m === 0) return [];
  const n = normalized[0].length;

  const result: number[][] = [];
  for (let i = 0; i < m; i++) {
    const row: number[] = [];
    for (let j = 0; j < n; j++) {
      row.push(normalized[i][j] * weights[j]);
    }
    result.push(row);
  }

  return result;
}

/**
 * Step 4 — Determine positive ideal (A+) and negative ideal (A-) solutions.
 *
 * For each criterion j:
 *   - benefit: A+[j] = max_i(v[i][j]),  A-[j] = min_i(v[i][j])
 *   - cost:    A+[j] = min_i(v[i][j]),  A-[j] = max_i(v[i][j])
 *
 * If all alternatives have the same score on a criterion,
 * A+ and A- will be equal for that criterion.
 *
 * @param weighted - Weighted normalized matrix [alt][criterion].
 * @param criteriaTypes - Array of 'benefit' or 'cost' per criterion.
 * @returns Positive and negative ideal solution vectors.
 */
export function idealSolutions(
  weighted: number[][],
  criteriaTypes: ('benefit' | 'cost')[]
): { positive: number[]; negative: number[] } {
  const m = weighted.length;
  if (m === 0) return { positive: [], negative: [] };
  const n = weighted[0].length;

  const positive: number[] = [];
  const negative: number[] = [];

  for (let j = 0; j < n; j++) {
    const colValues = weighted.map((row) => row[j]);
    const maxVal = Math.max(...colValues);
    const minVal = Math.min(...colValues);

    if (criteriaTypes[j] === 'benefit') {
      positive.push(maxVal);
      negative.push(minVal);
    } else {
      positive.push(minVal);
      negative.push(maxVal);
    }
  }

  return { positive, negative };
}

/**
 * Step 5 — Euclidean distances from each alternative to the ideal solutions.
 * Formula:
 *   D+[i] = sqrt(sum_j((v[i][j] - A+[j])^2))
 *   D-[i] = sqrt(sum_j((v[i][j] - A-[j])^2))
 *
 * If a distance is 0 (all alternatives equal for all criteria), returns 0.
 *
 * @param weighted - Weighted normalized matrix.
 * @param idealPositive - Positive ideal solution vector A+.
 * @param idealNegative - Negative ideal solution vector A-.
 * @returns D+ and D- distance vectors.
 */
export function euclideanDistances(
  weighted: number[][],
  idealPositive: number[],
  idealNegative: number[]
): { dPlus: number[]; dMinus: number[] } {
  const m = weighted.length;
  const n = weighted[0].length;

  const dPlus: number[] = [];
  const dMinus: number[] = [];

  for (let i = 0; i < m; i++) {
    let sumSqPlus = 0;
    let sumSqMinus = 0;

    for (let j = 0; j < n; j++) {
      const diffPlus = weighted[i][j] - idealPositive[j];
      const diffMinus = weighted[i][j] - idealNegative[j];
      sumSqPlus += diffPlus * diffPlus;
      sumSqMinus += diffMinus * diffMinus;
    }

    dPlus.push(Math.sqrt(sumSqPlus));
    dMinus.push(Math.sqrt(sumSqMinus));
  }

  return { dPlus, dMinus };
}

/**
 * Step 6 — Closeness coefficient (TOPSIS score).
 * Formula: CC[i] = D-[i] / (D+[i] + D-[i])
 *
 * Range: [0, 1]. Higher CC = better alternative.
 *
 * Edge case: if D+[i] + D-[i] === 0 (all alternatives perfectly equal on all
 * criteria after weighting), CC[i] = 0.5 (middle value).
 *
 * @param dPlus - Distance to positive ideal per alternative.
 * @param dMinus - Distance to negative ideal per alternative.
 * @returns Closeness coefficients CC[i].
 */
export function closenessCoefficients(
  dPlus: number[],
  dMinus: number[]
): number[] {
  const m = dPlus.length;
  const cc: number[] = [];

  for (let i = 0; i < m; i++) {
    const denominator = dPlus[i] + dMinus[i];
    if (denominator < EPSILON) {
      cc.push(0.5); // All equal — no preference
    } else {
      cc.push(dMinus[i] / denominator);
    }
  }

  return cc;
}

/**
 * Step 7 — Rank alternatives by CC descending.
 * rank 1 = highest CC (best), rank M = lowest CC (worst).
 * Uses standard competition ranking (tied CC values get the same rank).
 *
 * Example: CC = [0.8, 0.6, 0.8] → ranks = [1, 3, 1]
 *
 * @param cc - Closeness coefficients.
 * @returns 1-based ranks, same length as cc.
 */
export function rankAlternatives(cc: number[]): number[] {
  // Pair each CC with its original index
  const indexed = cc.map((val, idx) => ({ val, idx }));
  // Sort descending by CC value
  indexed.sort((a, b) => b.val - a.val);

  const ranks = new Array(cc.length).fill(0);
  let currentRank = 1;

  for (let i = 0; i < indexed.length; i++) {
    if (i > 0 && indexed[i].val < indexed[i - 1].val) {
      currentRank = i + 1;
    }
    ranks[indexed[i].idx] = currentRank;
  }

  return ranks;
}

/**
 * Orchestrate the full TOPSIS computation for one decision-maker.
 * Returns intermediate and final results for display and further processing.
 *
 * @param dmId - Decision-maker identifier.
 * @param dmName - Human-readable DM name.
 * @param matrix - Raw decision matrix [alternative][criterion].
 * @param weights - Criterion weights (should sum to 1.0).
 * @param criteriaTypes - 'benefit' or 'cost' per criterion.
 * @returns Complete TOPSISResult with all intermediate matrices.
 */
export function computeTOPSIS(
  dmId: string,
  dmName: string,
  matrix: number[][],
  weights: number[],
  criteriaTypes: ('benefit' | 'cost')[]
): TOPSISResult {
  const debug = isDebugMode();

  if (debug) {
    console.group(`TOPSIS computation for ${dmName} (${dmId})`);
    logMatrix('Step 1: Decision Matrix X', matrix);
  }

  // Step 2: Normalize
  const normalizedMatrix = normalize(matrix);
  if (debug) logMatrix('Step 2: Normalized Matrix R', normalizedMatrix);

  // Step 3: Apply weights
  const weightedMatrix = applyWeights(normalizedMatrix, weights);
  if (debug) {
    logVector('Weights w', weights);
    logMatrix('Step 3: Weighted Matrix V', weightedMatrix);
  }

  // Step 4: Ideal solutions
  const { positive: idealPositive, negative: idealNegative } =
    idealSolutions(weightedMatrix, criteriaTypes);
  if (debug) {
    logVector('Step 4: A+ (Positive Ideal)', idealPositive);
    logVector('Step 4: A- (Negative Ideal)', idealNegative);
  }

  // Step 5: Distances
  const { dPlus, dMinus } = euclideanDistances(
    weightedMatrix,
    idealPositive,
    idealNegative
  );
  if (debug) {
    logVector('Step 5: D+ (distance to positive ideal)', dPlus);
    logVector('Step 5: D- (distance to negative ideal)', dMinus);
  }

  // Step 6: Closeness coefficients
  const closenessCoeffs = closenessCoefficients(dPlus, dMinus);
  if (debug) logVector('Step 6: CC (closeness coefficients)', closenessCoeffs);

  // Step 7: Rankings
  const rankings = rankAlternatives(closenessCoeffs);
  if (debug) {
    logVector('Step 7: Rankings (1 = best)', rankings);
    console.groupEnd();
  }

  return {
    dmId,
    dmName,
    decisionMatrix: matrix,
    normalizedMatrix,
    weightedMatrix,
    idealPositive,
    idealNegative,
    distancesPositive: dPlus,
    distancesNegative: dMinus,
    closenessCoefficients: closenessCoeffs,
    rankings
  };
}

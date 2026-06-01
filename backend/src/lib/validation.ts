/**
 * Input validation functions for GDSS data.
 * Validates weights, scores, and structural constraints.
 */

import type { WeightValidation } from './types';

/**
 * Validate that criterion weights sum to (approximately) 1.0.
 * Tolerates small floating-point rounding errors (within 1e-6).
 *
 * @param weights - Criterion weights array.
 * @returns Validation result with sum and message.
 */
export function validateWeights(weights: number[]): WeightValidation {
  const sum = weights.reduce((a, b) => a + b, 0);
  const valid = Math.abs(sum - 1.0) < 1e-6;

  return {
    valid,
    sum: Math.round(sum * 10000) / 10000,
    message: valid
      ? 'Weights sum to 1.0 — valid.'
      : `Weights sum to ${sum.toFixed(4)}, must equal 1.0. Use the Normalize button to auto-adjust.`
  };
}

/**
 * Normalize weights so they sum to exactly 1.0.
 * If all weights are 0, returns equal weights.
 *
 * @param weights - Array of weight values (any scale).
 * @returns Normalized weights summing to 1.0.
 */
export function normalizeWeights(weights: number[]): number[] {
  const sum = weights.reduce((a, b) => a + b, 0);
  if (sum === 0) {
    const equal = 1.0 / weights.length;
    return weights.map(() => equal);
  }
  return weights.map((w) => w / sum);
}

/**
 * Validate a score matrix:
 * - All scores must be between 1 and 10 (inclusive).
 * - No negative values allowed.
 * - Matrix must be rectangular.
 *
 * @param scores - Score matrix [alternative][criterion].
 * @returns true if valid, error message string if invalid.
 */
export function validateScores(scores: number[][]): string | null {
  if (scores.length === 0) return 'Score matrix is empty.';
  const n = scores[0].length;
  if (n === 0) return 'Criteria list is empty.';

  for (let i = 0; i < scores.length; i++) {
    if (scores[i].length !== n) {
      return `Row ${i + 1} has ${scores[i].length} values, expected ${n}.`;
    }
    for (let j = 0; j < scores[i].length; j++) {
      const val = scores[i][j];
      if (val < 0) return `Score at A${i + 1}C${j + 1} is negative (${val}).`;
      if (val < 1 || val > 10)
        return `Score at A${i + 1}C${j + 1} is ${val}, must be 1–10.`;
    }
  }

  return null; // Valid
}

/**
 * Global validation before computation.
 * Checks for structural errors that would make computation impossible.
 *
 * @param numAlternatives - Number of alternatives.
 * @param numCriteria - Number of criteria.
 * @param numDMs - Number of decision-makers.
 * @returns null if valid, error message otherwise.
 */
export function validateConfiguration(
  numAlternatives: number,
  numCriteria: number,
  numDMs: number
): string | null {
  if (numAlternatives < 2)
    return 'At least 2 alternatives are required for a decision problem.';
  if (numCriteria < 1) return 'At least 1 criterion is required.';
  if (numDMs < 1) return 'At least 1 decision-maker is required.';
  return null;
}

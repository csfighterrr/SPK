/**
 * Unit tests for TOPSIS and Borda Count math functions.
 * Covers all core algorithms and edge cases.
 *
 * Run with: npx vitest
 */

import { describe, it, expect } from 'vitest';
import {
  normalize,
  applyWeights,
  idealSolutions,
  euclideanDistances,
  closenessCoefficients,
  rankAlternatives,
  computeTOPSIS
} from '../lib/topsis';
import {
  bordaScores,
  bordaAggregate,
  meanClosenessCoefficients,
  tieBreaker,
  computeBorda
} from '../lib/borda';

// ─── TOPSIS Tests ────────────────────────────────────────────

describe('TOPSIS — normalize()', () => {
  it('should correctly normalize a matrix using vector normalization', () => {
    const matrix = [
      [6, 8, 9, 5, 3],
      [7, 7, 7, 7, 5],
      [9, 5, 4, 8, 8]
    ];

    const result = normalize(matrix);

    // Verify dimensions
    expect(result.length).toBe(3);
    expect(result[0].length).toBe(5);

    // For column 0: values 6, 7, 9 → divisor sqrt(36+49+81)=sqrt(166)≈12.8841
    const sqrt166 = Math.sqrt(166);
    expect(result[0][0]).toBeCloseTo(6 / sqrt166, 4);
    expect(result[1][0]).toBeCloseTo(7 / sqrt166, 4);
    expect(result[2][0]).toBeCloseTo(9 / sqrt166, 4);

    // Verify each normalized column has unit vector length (~1)
    for (let j = 0; j < 5; j++) {
      let sumSq = 0;
      for (let i = 0; i < 3; i++) {
        sumSq += result[i][j] * result[i][j];
      }
      expect(sumSq).toBeCloseTo(1.0, 3);
    }
  });

  it('should handle edge case: all zeros in a column (division by zero guard)', () => {
    const matrix = [
      [0, 5],
      [0, 5]
    ];

    const result = normalize(matrix);

    // Column 0: all zeros, divisor is epsilon, both values stay 0/epsilon = 0
    expect(result[0][0]).toBe(0);
    expect(result[1][0]).toBe(0);

    // Column 1: values [5,5], divisor = sqrt(25+25) = sqrt(50) ≈ 7.0711
    const sqrt50 = Math.sqrt(50);
    expect(result[0][1]).toBeCloseTo(5 / sqrt50, 4);
  });

  it('should handle empty matrix', () => {
    expect(normalize([])).toEqual([]);
  });
});

describe('TOPSIS — applyWeights()', () => {
  it('should correctly apply weights to normalized matrix', () => {
    const normalized = [
      [0.5, 0.6],
      [0.5, 0.4],
      [0.5, 0.5]
    ];
    const weights = [0.4, 0.6];

    const result = applyWeights(normalized, weights);

    expect(result[0][0]).toBeCloseTo(0.2, 4); // 0.5 * 0.4
    expect(result[0][1]).toBeCloseTo(0.36, 4); // 0.6 * 0.6
    expect(result[1][0]).toBeCloseTo(0.2, 4);
    expect(result[1][1]).toBeCloseTo(0.24, 4);
    expect(result[2][0]).toBeCloseTo(0.2, 4);
    expect(result[2][1]).toBeCloseTo(0.30, 4);
  });
});

describe('TOPSIS — idealSolutions()', () => {
  it('should correctly determine A+ and A- for benefit and cost criteria', () => {
    const weighted = [
      [0.1, 0.3, 0.5],
      [0.2, 0.2, 0.4],
      [0.3, 0.1, 0.3]
    ];
    const types: ('benefit' | 'cost')[] = ['benefit', 'cost', 'benefit'];

    const { positive, negative } = idealSolutions(weighted, types);

    // C1: benefit → A+ = max(0.1,0.2,0.3) = 0.3, A- = min = 0.1
    expect(positive[0]).toBe(0.3);
    expect(negative[0]).toBe(0.1);

    // C2: cost → A+ = min(0.3,0.2,0.1) = 0.1, A- = max = 0.3
    expect(positive[1]).toBe(0.1);
    expect(negative[1]).toBe(0.3);

    // C3: benefit → A+ = max(0.5,0.4,0.3) = 0.5, A- = min = 0.3
    expect(positive[2]).toBe(0.5);
    expect(negative[2]).toBe(0.3);
  });

  it('should handle edge case: all equal scores on a criterion', () => {
    const weighted = [
      [0.2, 0.2],
      [0.2, 0.2]
    ];
    const types: ('benefit' | 'cost')[] = ['benefit', 'benefit'];

    const { positive, negative } = idealSolutions(weighted, types);

    // All equal → A+ = A- for each criterion
    expect(positive[0]).toBe(0.2);
    expect(negative[0]).toBe(0.2);
    expect(positive[1]).toBe(0.2);
    expect(negative[1]).toBe(0.2);
  });
});

describe('TOPSIS — euclideanDistances()', () => {
  it('should compute correct Euclidean distances', () => {
    const weighted = [
      [0.1, 0.2],
      [0.3, 0.1]
    ];
    const idealP = [0.3, 0.2];
    const idealN = [0.1, 0.1];

    const { dPlus, dMinus } = euclideanDistances(weighted, idealP, idealN);

    // D+ for A1: sqrt((0.1-0.3)^2 + (0.2-0.2)^2) = sqrt(0.04 + 0) = 0.2
    expect(dPlus[0]).toBeCloseTo(0.2, 4);
    // D+ for A2: sqrt((0.3-0.3)^2 + (0.1-0.2)^2) = sqrt(0 + 0.01) = 0.1
    expect(dPlus[1]).toBeCloseTo(0.1, 4);

    // D- for A1: sqrt((0.1-0.1)^2 + (0.2-0.1)^2) = sqrt(0 + 0.01) = 0.1
    expect(dMinus[0]).toBeCloseTo(0.1, 4);
    // D- for A2: sqrt((0.3-0.1)^2 + (0.1-0.1)^2) = sqrt(0.04 + 0) = 0.2
    expect(dMinus[1]).toBeCloseTo(0.2, 4);
  });
});

describe('TOPSIS — closenessCoefficients()', () => {
  it('should compute CC in range [0, 1]', () => {
    const dPlus = [0.2, 0.1, 0.15];
    const dMinus = [0.1, 0.3, 0.15];

    const cc = closenessCoefficients(dPlus, dMinus);

    // CC[0] = 0.1 / (0.2 + 0.1) = 0.3333
    expect(cc[0]).toBeCloseTo(1 / 3, 4);
    // CC[1] = 0.3 / (0.1 + 0.3) = 0.75
    expect(cc[1]).toBeCloseTo(0.75, 4);
    // CC[2] = 0.15 / (0.15 + 0.15) = 0.5
    expect(cc[2]).toBeCloseTo(0.5, 4);

    // All values between 0 and 1
    for (const val of cc) {
      expect(val).toBeGreaterThanOrEqual(0);
      expect(val).toBeLessThanOrEqual(1);
    }
  });

  it('should handle edge case: D+ = D- = 0 (all alternatives equal)', () => {
    const cc = closenessCoefficients([0, 0], [0, 0]);
    expect(cc[0]).toBe(0.5);
    expect(cc[1]).toBe(0.5);
  });
});

describe('TOPSIS — rankAlternatives()', () => {
  it('should rank descending with competition ranking', () => {
    const cc = [0.8, 0.6, 0.8, 0.4];
    const ranks = rankAlternatives(cc);

    // CC[0]=0.8 → rank 1, CC[2]=0.8 → rank 1 (tied), CC[1]=0.6 → rank 3, CC[3]=0.4 → rank 4
    expect(ranks[0]).toBe(1);
    expect(ranks[2]).toBe(1);
    expect(ranks[1]).toBe(3);
    expect(ranks[3]).toBe(4);
  });

  it('should rank all distinct values', () => {
    const cc = [0.9, 0.7, 0.8];
    const ranks = rankAlternatives(cc);
    expect(ranks[0]).toBe(1); // 0.9 highest
    expect(ranks[2]).toBe(2); // 0.8 second
    expect(ranks[1]).toBe(3); // 0.7 third
  });
});

describe('TOPSIS — computeTOPSIS() full pipeline', () => {
  it('should produce valid results for a complete input', () => {
    const matrix = [
      [6, 8, 9, 5, 3],
      [7, 7, 7, 7, 5],
      [9, 5, 4, 8, 8]
    ];
    const weights = [0.15, 0.30, 0.30, 0.15, 0.10];
    const types: ('benefit' | 'cost')[] = ['benefit', 'benefit', 'benefit', 'benefit', 'cost'];

    const result = computeTOPSIS('DM1', 'Test DM', matrix, weights, types);

    expect(result.dmId).toBe('DM1');
    expect(result.closenessCoefficients.length).toBe(3);
    expect(result.rankings.length).toBe(3);

    // CC values should be in [0, 1]
    for (const cc of result.closenessCoefficients) {
      expect(cc).toBeGreaterThanOrEqual(0);
      expect(cc).toBeLessThanOrEqual(1);
    }

    // Rankings should be between 1 and 3
    for (const r of result.rankings) {
      expect(r).toBeGreaterThanOrEqual(1);
      expect(r).toBeLessThanOrEqual(3);
    }

    // Best CC should have rank 1
    const bestIdx = result.closenessCoefficients.indexOf(
      Math.max(...result.closenessCoefficients)
    );
    expect(result.rankings[bestIdx]).toBe(1);
  });
});

// ─── Borda Count Tests ───────────────────────────────────────

describe('Borda — bordaScores()', () => {
  it('should compute Borda scores from rankings (M - rank)', () => {
    // 3 alternatives, 2 DMs
    // DM1: A1=rank2, A2=rank1, A3=rank3
    // DM2: A1=rank1, A2=rank3, A3=rank2
    const rankings = [
      [2, 1, 3], // DM1
      [1, 3, 2]  // DM2
    ];

    const scores = bordaScores(rankings);

    expect(scores.length).toBe(2);
    // DM1: A1: 3-2=1, A2: 3-1=2, A3: 3-3=0
    expect(scores[0]).toEqual([1, 2, 0]);
    // DM2: A1: 3-1=2, A2: 3-3=0, A3: 3-2=1
    expect(scores[1]).toEqual([2, 0, 1]);
  });
});

describe('Borda — bordaAggregate()', () => {
  it('should sum Borda scores across DMs', () => {
    const bordaMatrix = [
      [1, 2, 0],
      [2, 0, 1]
    ];

    const totals = bordaAggregate(bordaMatrix);

    // A1: 1+2=3, A2: 2+0=2, A3: 0+1=1
    expect(totals).toEqual([3, 2, 1]);
  });
});

describe('Borda — tieBreaker()', () => {
  it('should resolve ties using mean CC', () => {
    const totalBorda = [5, 5, 3]; // A1 and A2 tied
    const meanCC = [0.6, 0.8, 0.5];

    const { finalRankings, ties } = tieBreaker(totalBorda, meanCC);

    // A2 has higher meanCC, so A2 ranks first among tied
    expect(finalRankings[1]).toBe(1); // A2: rank 1 (highest borda, highest CC)
    expect(finalRankings[0]).toBe(2); // A1: rank 2 (same borda, lower CC)
    expect(finalRankings[2]).toBe(3); // A3: rank 3 (lowest borda)

    // Both A1 and A2 should be marked as tied
    expect(ties[0]).toBe(true);
    expect(ties[1]).toBe(true);
    expect(ties[2]).toBe(false);
  });

  it('should not mark ties when all scores differ', () => {
    const totalBorda = [6, 4, 2];
    const meanCC = [0.7, 0.5, 0.3];

    const { ties } = tieBreaker(totalBorda, meanCC);

    expect(ties.every((t) => !t)).toBe(true);
  });
});

describe('Borda — full computeBorda() with TOPSIS results', () => {
  it('should aggregate two DMs correctly', () => {
    const topsisResults = [
      {
        dmId: 'DM1',
        dmName: 'DM1',
        closenessCoefficients: [0.7, 0.5, 0.3],
        rankings: [1, 2, 3],
        decisionMatrix: [],
        normalizedMatrix: [],
        weightedMatrix: [],
        idealPositive: [],
        idealNegative: [],
        distancesPositive: [],
        distancesNegative: []
      },
      {
        dmId: 'DM2',
        dmName: 'DM2',
        closenessCoefficients: [0.4, 0.6, 0.8],
        rankings: [3, 2, 1],
        decisionMatrix: [],
        normalizedMatrix: [],
        weightedMatrix: [],
        idealPositive: [],
        idealNegative: [],
        distancesPositive: [],
        distancesNegative: []
      }
    ];

    const result = computeBorda(topsisResults);

    // M = 3 alternatives
    // DM1: ranks [1,2,3] → borda: [2,1,0]
    // DM2: ranks [3,2,1] → borda: [0,1,2]
    // Total: [2,2,2] — all tied!
    expect(result.totalBorda[0]).toBe(2);
    expect(result.totalBorda[1]).toBe(2);
    expect(result.totalBorda[2]).toBe(2);

    // Mean CC: A1=0.55, A2=0.55, A3=0.55
    expect(result.meanCC[0]).toBeCloseTo(0.55, 4);
    expect(result.meanCC[1]).toBeCloseTo(0.55, 4);
    expect(result.meanCC[2]).toBeCloseTo(0.55, 4);

    // All should be tied
    expect(result.ties.every((t) => t)).toBe(true);
  });
});

describe('Edge cases', () => {
  it('Edge case: zero score in input matrix should not crash', () => {
    const matrix = [
      [0, 5],
      [0, 5]
    ];
    // Should not throw
    expect(() => normalize(matrix)).not.toThrow();
    const result = normalize(matrix);
    // Column with zeros stays zero
    expect(result[0][0]).toBe(0);
  });

  it('Edge case: all equal scores should produce CC = 0.5', () => {
    const matrix = [
      [5, 5],
      [5, 5],
      [5, 5]
    ];
    const weights = [0.5, 0.5];
    const types: ('benefit' | 'cost')[] = ['benefit', 'benefit'];

    const result = computeTOPSIS('DM', 'Test', matrix, weights, types);

    for (const cc of result.closenessCoefficients) {
      expect(cc).toBeCloseTo(0.5, 2);
    }
  });
});

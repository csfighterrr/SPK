/**
 * Type definitions for the GDSS TOPSIS-Borda application.
 * Phase 0 and Phase 4 extensions for data-driven pricing.
 */

export interface Alternative {
  id: string;
  name: string;
  description: string;
}

export interface Criterion {
  id: string;
  name: string;
  /** 'benefit' = higher is better, 'cost' = lower is better */
  type: 'benefit' | 'cost';
}

export interface DecisionMaker {
  id: string;
  name: string;
  role: string;
}

// ─── Existing TOPSIS/Borda types ─────────────────────────────

export interface DMInput {
  dmId: string;
  weights: number[];
  scores: number[][];
}

export interface TOPSISResult {
  dmId: string;
  dmName: string;
  decisionMatrix: number[][];
  normalizedMatrix: number[][];
  weightedMatrix: number[][];
  idealPositive: number[];
  idealNegative: number[];
  distancesPositive: number[];
  distancesNegative: number[];
  closenessCoefficients: number[];
  rankings: number[];
}

export interface BordaResult {
  bordaScores: number[][];
  totalBorda: number[];
  finalRankings: number[];
  meanCC: number[];
  ties: boolean[];
}

export interface GDSSResult {
  topsisResults: TOPSISResult[];
  bordaResult: BordaResult;
}

export interface WeightValidation {
  valid: boolean;
  sum: number;
  message: string;
}

// ─── Phase 0: Cost-plus Tier Boundary ────────────────────────

export interface CostData {
  unitCost: number;
  fixedCostMonthly: number;
  minVolumeEst: number;
  targetMargins: number[]; // per tier, e.g. [0.20, 0.35, 0.55]
}

export interface TierBoundary {
  tierIndex: number;
  tierName: string;
  floor: number;
  ceiling: number;
  midpoint: number;
  impliedMargin: number;
  isLossMaking: boolean;
}

export interface PricingModel {
  breakeven: number;
  tiers: TierBoundary[];
}

// ─── Phase 0: Competitor Benchmarking ────────────────────────

export interface CompetitorEntry {
  name: string;
  price: number;
  qualityEst: number;
}

export interface MarketStats {
  min: number;
  max: number;
  mean: number;
  median: number;
  p25: number;
  p75: number;
}

// ─── Phase 0: Demand Estimation ──────────────────────────────

export interface DemandData {
  elasticity: number;
  referencePrice: number;
  referenceVolume: number;
}

export interface TierDemand {
  tierIndex: number;
  tierName: string;
  midpoint: number;
  estimatedVolume: number;
  estimatedRevenue: number;
  estimatedGrossProfit: number;
}

// ─── Phase 0: Derived Scores Bridge ──────────────────────────

export interface DerivedScore {
  criterionId: string;
  criterionName: string;
  criterionType: 'benefit' | 'cost';
  rawValues: number[];         // per alt
  derivedScores: number[];     // per alt, normalized 1-10
}

export interface ScoreOverride {
  dmId: string;
  altIdx: number;
  critIdx: number;
  overridden: boolean;
}

// ─── Phase 4: Price Point Optimizer ──────────────────────────

export interface OptimizationWeights {
  profitWeight: number;
  revenueWeight: number;
  goal: 'maximize_profit' | 'maximize_revenue' | 'custom';
}

export interface PricePoint {
  price: number;
  volume: number;
  revenue: number;
  grossProfit: number;
  compositeScore: number;
}

export interface SweepResult {
  floor: number;
  ceiling: number;
  winningTierName: string;
  points: PricePoint[];
  optimal: PricePoint;
}

export interface SensitivityRow {
  pctChange: number;
  price: number;
  volume: number;
  revenue: number;
  grossProfit: number;
}

// ─── Shared: Assumptions & Lineage ───────────────────────────

export interface AssumptionEntry {
  label: string;
  value: string;
  source: 'user' | 'computed' | 'default' | 'derived';
}

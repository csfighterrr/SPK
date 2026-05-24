/**
 * Default data pre-loaded into the application.
 * All values are editable by the user.
 */

import type {
  Alternative,
  Criterion,
  DecisionMaker,
  DMInput,
  CostData,
  CompetitorEntry,
  DemandData,
  OptimizationWeights
} from './types';

// ─── Existing TOPSIS/Borda defaults ──────────────────────────

export const DEFAULT_ALTERNATIVES: Alternative[] = [
  { id: 'A1', name: 'Economy Tier', description: 'Price below market average' },
  { id: 'A2', name: 'Competitive Tier', description: 'Price at market average' },
  { id: 'A3', name: 'Premium Tier', description: 'Price above market average' }
];

export const DEFAULT_CRITERIA: Criterion[] = [
  { id: 'C1', name: 'Profit Margin', type: 'benefit' },
  { id: 'C2', name: 'Price Competitiveness', type: 'benefit' },
  { id: 'C3', name: 'Sales Volume Potential', type: 'benefit' },
  { id: 'C4', name: 'Production Cost Viability', type: 'benefit' },
  { id: 'C5', name: 'Financial Risk', type: 'cost' }
];

export const DEFAULT_DECISION_MAKERS: DecisionMaker[] = [
  { id: 'DM1', name: 'Marketing Division', role: 'Marketing' },
  { id: 'DM2', name: 'Finance Division', role: 'Finance' },
  { id: 'DM3', name: 'C-Level Executive', role: 'C-Level' }
];

export const DEFAULT_WEIGHTS: Record<string, number[]> = {
  DM1: [0.15, 0.30, 0.30, 0.15, 0.10],
  DM2: [0.35, 0.15, 0.15, 0.25, 0.10],
  DM3: [0.25, 0.20, 0.20, 0.20, 0.15]
};

export const DEFAULT_SCORES: Record<string, number[][]> = {
  DM1: [
    [6, 8, 9, 5, 3],
    [7, 7, 7, 7, 5],
    [9, 5, 4, 8, 8]
  ],
  DM2: [
    [5, 7, 8, 4, 2],
    [7, 6, 7, 8, 5],
    [9, 4, 4, 9, 9]
  ],
  DM3: [
    [6, 7, 8, 6, 3],
    [8, 7, 7, 7, 4],
    [9, 5, 5, 8, 7]
  ]
};

export function buildDefaultDMInputs(): DMInput[] {
  return DEFAULT_DECISION_MAKERS.map((dm) => ({
    dmId: dm.id,
    weights: [...DEFAULT_WEIGHTS[dm.id]],
    scores: DEFAULT_SCORES[dm.id].map((row) => [...row])
  }));
}

// ─── Phase 0: Cost Data Defaults ─────────────────────────────

export const DEFAULT_COST_DATA: CostData = {
  unitCost: 80000,
  fixedCostMonthly: 25000000,
  minVolumeEst: 500,
  targetMargins: [0.20, 0.35, 0.55]
};

// ─── Phase 0: Competitor Data (empty by default) ─────────────

export const DEFAULT_COMPETITORS: CompetitorEntry[] = [];

// ─── Phase 0: Demand Data Defaults ───────────────────────────

export const DEFAULT_DEMAND_DATA: DemandData = {
  elasticity: -1.5,
  referencePrice: 120000,
  referenceVolume: 600
};

// ─── Phase 4: Optimization Defaults ──────────────────────────

export const DEFAULT_OPT_WEIGHTS: OptimizationWeights = {
  profitWeight: 0.5,
  revenueWeight: 0.5,
  goal: 'maximize_profit'
};

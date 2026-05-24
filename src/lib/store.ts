/**
 * Svelte writable stores for GDSS application state.
 */

import { writable, derived } from 'svelte/store';
import type {
  Alternative,
  Criterion,
  DecisionMaker,
  DMInput,
  GDSSResult,
  CostData,
  CompetitorEntry,
  DemandData,
  OptimizationWeights,
  TierBoundary,
  DerivedScore,
  SweepResult,
  AssumptionEntry,
  MarketStats,
  TierDemand
} from './types';
import {
  DEFAULT_ALTERNATIVES,
  DEFAULT_CRITERIA,
  DEFAULT_DECISION_MAKERS,
  DEFAULT_WEIGHTS,
  DEFAULT_SCORES,
  DEFAULT_COST_DATA,
  DEFAULT_COMPETITORS,
  DEFAULT_DEMAND_DATA,
  DEFAULT_OPT_WEIGHTS,
  buildDefaultDMInputs
} from './defaults';
import { computeTOPSIS } from './topsis';
import { computeBorda } from './borda';
import { validateConfiguration } from './validation';
import {
  computeBreakeven,
  computeTierFloors,
  computeTierCeilings,
  adjustBoundariesToMarket,
  buildTierBoundaries
} from './pricing';
import { computeMarketStats } from './market';
import { computeTierDemand } from './demand';
import { autoDeriveAllScores } from './derivation';
import { sweepOptimalPrice } from './optimizer';

// ─── Data stores ─────────────────────────────────────────────

export const alternatives = writable<Alternative[]>(
  DEFAULT_ALTERNATIVES.map((a) => ({ ...a }))
);

export const criteria = writable<Criterion[]>(
  DEFAULT_CRITERIA.map((c) => ({ ...c }))
);

export const decisionMakers = writable<DecisionMaker[]>(
  DEFAULT_DECISION_MAKERS.map((dm) => ({ ...dm }))
);

export const weights = writable<Record<string, number[]>>(
  JSON.parse(JSON.stringify(DEFAULT_WEIGHTS))
);

export const scores = writable<Record<string, number[][]>>(
  JSON.parse(JSON.stringify(DEFAULT_SCORES))
);

/** Phase 0: Cost data */
export const costData = writable<CostData>({ ...DEFAULT_COST_DATA });

/** Phase 0: Competitor entries */
export const competitors = writable<CompetitorEntry[]>(
  DEFAULT_COMPETITORS.map((c) => ({ ...c }))
);

/** Phase 0: Demand data */
export const demandData = writable<DemandData>({ ...DEFAULT_DEMAND_DATA });

/**
 * Score overrides: dmId → boolean[altIdx][critIdx]
 * True = user manually overrode the auto-derived score for this cell.
 */
export const scoreOverrides = writable<Record<string, boolean[][]>>({});

/** Phase 4: Optimization weights */
export const optimizationWeights = writable<OptimizationWeights>({
  ...DEFAULT_OPT_WEIGHTS
});

// ─── Navigation store ────────────────────────────────────────

export const activeStep = writable<number>(0);
export const phase0Tab = writable<number>(0);

// ─── Derived stores: misc ────────────────────────────────────

export const numAlternatives = derived(alternatives, ($a) => $a.length);
export const numCriteria = derived(criteria, ($c) => $c.length);
export const numDMs = derived(decisionMakers, ($d) => $d.length);

export const configError = derived(
  [numAlternatives, numCriteria, numDMs],
  ([$na, $nc, $nd]) => validateConfiguration($na, $nc, $nd)
);

// ─── Derived store: Pricing Model (Phase 0, Module A+B) ──────

export const pricingModel = derived(
  [costData, competitors, alternatives],
  ([$cost, $comp, $alts]) => {
    const { unitCost, fixedCostMonthly, minVolumeEst, targetMargins } = $cost;
    const tierNames = $alts.map((a) => a.name);

    const breakeven = computeBreakeven(unitCost, fixedCostMonthly, minVolumeEst);
    const costFloors = computeTierFloors(unitCost, targetMargins);
    const marketStats = computeMarketStats($comp);
    const costCeilings = computeTierCeilings(costFloors);

    let floors = costFloors;
    let ceilings = costCeilings;
    let warnings: string[] = [];

    if ($comp.length > 0) {
      const adjusted = adjustBoundariesToMarket(
        costFloors,
        marketStats.min,
        marketStats.max,
        marketStats.p25,
        marketStats.p75
      );
      floors = adjusted.floors;
      ceilings = adjusted.ceilings;
      warnings = adjusted.warnings;
    }

    // Ensure correct length
    while (floors.length < tierNames.length) floors.push(floors[floors.length - 1] ?? 0 * 1.5);
    while (ceilings.length < tierNames.length) ceilings.push(ceilings[ceilings.length - 1] ?? 0 * 1.8);
    floors = floors.slice(0, tierNames.length);
    ceilings = ceilings.slice(0, tierNames.length);

    const tiers = buildTierBoundaries(tierNames, unitCost, breakeven, floors, ceilings);

    return { breakeven, tiers, marketStats, warnings };
  }
);

// ─── Derived store: Tier Demand (Phase 0, Module C) ──────────

export const tierDemand = derived(
  [pricingModel, demandData, costData],
  ([$pm, $dd, $cd]) => {
    return computeTierDemand($pm.tiers, $dd, $cd.unitCost, $cd.fixedCostMonthly);
  }
);

// ─── Derived store: Auto-Derived Scores (Phase 0, Module 4) ──

export const derivedScores = derived(
  [pricingModel, costData, demandData],
  ([$pm, $cd, $dd]) => {
    if ($pm.tiers.length === 0) return null;
    return autoDeriveAllScores(
      $pm.tiers,
      $cd.unitCost,
      $cd.fixedCostMonthly,
      $pm.breakeven,
      $pm.marketStats.mean,
      $dd
    );
  }
);

/** Active scores per DM, with overrides applied */
export const activeScores = derived(
  [scores, derivedScores, scoreOverrides, alternatives, criteria],
  ([$scores, $derived, $overrides, $alts, $crits]) => {
    const result: Record<string, number[][]> = {};
    const dmIds = Object.keys($scores);

    for (const dmId of dmIds) {
      const baseScores = ($scores[dmId] ?? []).map((row) => [...row]);
      const overrides = $overrides[dmId] ?? [];

      // If we have derived scores and no overrides exist yet,
      // pre-fill with derived values
      if ($derived && $derived.length > 0) {
        for (let i = 0; i < $alts.length; i++) {
          if (!baseScores[i]) baseScores[i] = new Array($crits.length).fill(5);
          for (let j = 0; j < $crits.length && j < $derived.length; j++) {
            const isOverridden = overrides[i]?.[j] ?? false;
            if (!isOverridden && $derived[j]) {
              const ds = $derived[j].derivedScores[i];
              if (ds !== undefined) {
                baseScores[i][j] = Math.round(ds);
              }
            }
          }
        }
      }

      result[dmId] = baseScores;
    }

    return result;
  }
);

/** Count of overridden score cells per DM */
export const overrideCount = derived(
  [scoreOverrides],
  ([$overrides]) => {
    let count = 0;
    for (const dmRows of Object.values($overrides)) {
      for (const row of dmRows) {
        for (const cell of row) {
          if (cell) count++;
        }
      }
    }
    return count;
  }
);

// ─── Derived store: GDSS Result (uses activeScores) ──────────

export const gdssResult = derived(
  [alternatives, criteria, decisionMakers, weights, activeScores],
  ([$alts, $crits, $dms, $wts, $scrs]) => {
    const na = $alts.length;
    const nc = $crits.length;
    const nd = $dms.length;

    if (validateConfiguration(na, nc, nd)) return null;

    const criteriaTypes = $crits.map((c) => c.type);

    try {
      const topsisResults = $dms.map((dm) => {
        const dmWeights = $wts[dm.id] ?? [];
        const dmScores = $scrs[dm.id] ?? [];

        const paddedWeights = [...dmWeights];
        while (paddedWeights.length < nc) paddedWeights.push(0);
        const slicedWeights = paddedWeights.slice(0, nc);

        const paddedScores = dmScores.map((row) => {
          const r = [...row];
          while (r.length < nc) r.push(5);
          return r.slice(0, nc);
        });
        while (paddedScores.length < na) {
          paddedScores.push(new Array(nc).fill(5));
        }
        const slicedScores = paddedScores.slice(0, na);

        return computeTOPSIS(dm.id, dm.name, slicedScores, slicedWeights, criteriaTypes);
      });

      const bordaResult = computeBorda(topsisResults);

      return { topsisResults, bordaResult } as GDSSResult;
    } catch {
      return null;
    }
  }
);

// ─── Derived store: Phase 4 Sweep Result ─────────────────────

export const sweepResult = derived(
  [gdssResult, pricingModel, demandData, costData, optimizationWeights, alternatives],
  ([$gdss, $pm, $dd, $cd, $ow, $alts]) => {
    if (!$gdss) return null;

    // Find the winning tier index (rank #1)
    const winnerIdx = $gdss.bordaResult.finalRankings.indexOf(1);
    if (winnerIdx < 0 || winnerIdx >= $pm.tiers.length) return null;

    const winner = $pm.tiers[winnerIdx];
    if (!winner || winner.floor <= 0 || winner.ceiling <= 0) return null;

    return sweepOptimalPrice(
      winner.floor,
      winner.ceiling,
      1000, // Rp 1.000 steps
      $cd.unitCost,
      $cd.fixedCostMonthly,
      $dd,
      $ow,
      winner.tierName
    );
  }
);

// ─── Derived store: Assumptions ──────────────────────────────

export const assumptions = derived(
  [costData, competitors, demandData, scoreOverrides, derivedScores],
  ([$cd, $comp, $dd, $ov, $ds]) => {
    const list: AssumptionEntry[] = [];

    list.push({
      label: 'Pricing Model',
      value: 'Cost-plus with target margin (% of unit cost)',
      source: 'default'
    });

    list.push({
      label: 'Unit Cost',
      value: `Rp ${$cd.unitCost.toLocaleString('id-ID')}`,
      source: 'user'
    });

    list.push({
      label: 'Fixed Costs / Month',
      value: `Rp ${$cd.fixedCostMonthly.toLocaleString('id-ID')}`,
      source: 'user'
    });

    list.push({
      label: 'Min Monthly Volume',
      value: `${$cd.minVolumeEst} units`,
      source: 'user'
    });

    list.push({
      label: 'Target Margins',
      value: $cd.targetMargins.map((m) => `${(m * 100).toFixed(0)}%`).join(', '),
      source: 'user'
    });

    list.push({
      label: 'Competitor Benchmark',
      value:
        $comp.length > 0
          ? `${$comp.length} entries entered manually`
          : '0 entries — benchmarking disabled',
      source: $comp.length > 0 ? 'user' : 'default'
    });

    list.push({
      label: 'Price Elasticity (PED)',
      value: $dd.elasticity.toString(),
      source: $dd.elasticity === -1.5 ? 'default' : 'user'
    });

    list.push({
      label: 'Elasticity Source',
      value: 'User estimate — not market-measured',
      source: 'default'
    });

    list.push({
      label: 'Reference Price',
      value: `Rp ${$dd.referencePrice.toLocaleString('id-ID')}`,
      source: 'user'
    });

    list.push({
      label: 'Reference Volume (at ref price)',
      value: `${$dd.referenceVolume} units/month`,
      source: 'user'
    });

    list.push({
      label: 'Fixed Cost Amortization',
      value: `Amortized over min_volume_est = ${$cd.minVolumeEst} units/month`,
      source: 'computed'
    });

    list.push({
      label: 'Tier Ceiling Method',
      value: 'Next tier floor minus 1; premium = floor × 1.8',
      source: 'default'
    });

    list.push({
      label: 'TOPSIS Scores',
      value: $ds ? 'Auto-derived from pricing model' : 'Manual entry only',
      source: $ds ? 'derived' : 'default'
    });

    let overrideCount = 0;
    for (const dmRows of Object.values($ov)) {
      for (const row of dmRows) {
        for (const cell of row) {
          if (cell) overrideCount++;
        }
      }
    }
    list.push({
      label: 'Score Overrides',
      value: `${overrideCount} cell(s) manually overridden`,
      source: overrideCount > 0 ? 'user' : 'default'
    });

    return list;
  }
);

// ─── Helper functions ────────────────────────────────────────

let altCounter = DEFAULT_ALTERNATIVES.length + 1;
export function nextAlternativeId(): string {
  return `A${altCounter++}`;
}

let critCounter = DEFAULT_CRITERIA.length + 1;
export function nextCriterionId(): string {
  return `C${critCounter++}`;
}

let dmCounter = DEFAULT_DECISION_MAKERS.length + 1;
export function nextDMId(): string {
  return `DM${dmCounter++}`;
}

export function resetToDefaults(): void {
  altCounter = DEFAULT_ALTERNATIVES.length + 1;
  critCounter = DEFAULT_CRITERIA.length + 1;
  dmCounter = DEFAULT_DECISION_MAKERS.length + 1;
  alternatives.set(DEFAULT_ALTERNATIVES.map((a) => ({ ...a })));
  criteria.set(DEFAULT_CRITERIA.map((c) => ({ ...c })));
  decisionMakers.set(DEFAULT_DECISION_MAKERS.map((dm) => ({ ...dm })));
  weights.set(JSON.parse(JSON.stringify(DEFAULT_WEIGHTS)));
  scores.set(JSON.parse(JSON.stringify(DEFAULT_SCORES)));
  costData.set({ ...DEFAULT_COST_DATA });
  competitors.set([]);
  demandData.set({ ...DEFAULT_DEMAND_DATA });
  scoreOverrides.set({});
  optimizationWeights.set({ ...DEFAULT_OPT_WEIGHTS });
  activeStep.set(0);
  phase0Tab.set(0);
}

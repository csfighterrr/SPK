/**
 * Svelte writable stores for GDSS application state.
 * Refactored for Client-Server Architecture.
 */

import { writable, derived, get } from 'svelte/store';
import type {
  Alternative,
  Criterion,
  DecisionMaker,
  GDSSResult,
  CostData,
  CompetitorEntry,
  DemandData,
  OptimizationWeights,
  AssumptionEntry,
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
} from './defaults';
import { validateConfiguration } from './validation';

// ─── API BASE URL ─────────────────────────────────────────────
const API_URL = 'http://localhost:3001/api/project';

// ─── Data stores ─────────────────────────────────────────────
export const projectId = writable<string | null>(null);
export const isCalculating = writable<boolean>(false);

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

export const costData = writable<CostData>({ ...DEFAULT_COST_DATA });
export const competitors = writable<CompetitorEntry[]>(
  DEFAULT_COMPETITORS.map((c) => ({ ...c }))
);
export const demandData = writable<DemandData>({ ...DEFAULT_DEMAND_DATA });
export const scoreOverrides = writable<Record<string, boolean[][]>>({});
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

// ─── Result Stores (Populated by Backend) ────────────────────
export const pricingModel = writable<any>(null);
export const tierDemand = writable<any>(null);
export const derivedScores = writable<any>(null);
export const activeScores = writable<Record<string, number[][]>>({});
export const gdssResult = writable<GDSSResult | null>(null);
export const sweepResult = writable<any>(null);

// ─── Derived store: Assumptions ──────────────────────────────
export const assumptions = derived(
  [costData, competitors, demandData, scoreOverrides, derivedScores],
  ([$cd, $comp, $dd, $ov, $ds]) => {
    const list: AssumptionEntry[] = [];
    list.push({ label: 'Pricing Model', value: 'Cost-plus with target margin (% of unit cost)', source: 'default' });
    list.push({ label: 'Unit Cost', value: `Rp ${$cd.unitCost.toLocaleString('id-ID')}`, source: 'user' });
    list.push({ label: 'Fixed Costs / Month', value: `Rp ${$cd.fixedCostMonthly.toLocaleString('id-ID')}`, source: 'user' });
    list.push({ label: 'Min Monthly Volume', value: `${$cd.minVolumeEst} units`, source: 'user' });
    list.push({ label: 'Target Margins', value: $cd.targetMargins.map((m) => `${(m * 100).toFixed(0)}%`).join(', '), source: 'user' });
    list.push({ label: 'Competitor Benchmark', value: $comp.length > 0 ? `${$comp.length} entries` : 'disabled', source: $comp.length > 0 ? 'user' : 'default' });
    list.push({ label: 'Price Elasticity', value: $dd.elasticity.toString(), source: $dd.elasticity === -1.5 ? 'default' : 'user' });
    list.push({ label: 'Reference Price', value: `Rp ${$dd.referencePrice.toLocaleString('id-ID')}`, source: 'user' });
    list.push({ label: 'TOPSIS Scores', value: $ds ? 'Auto-derived' : 'Manual entry', source: $ds ? 'derived' : 'default' });
    
    let ovCount = 0;
    for (const dmRows of Object.values($ov)) {
      for (const row of dmRows) {
        for (const cell of row) { if (cell) ovCount++; }
      }
    }
    list.push({ label: 'Score Overrides', value: `${ovCount} cell(s) overridden`, source: ovCount > 0 ? 'user' : 'default' });

    return list;
  }
);

// ─── API Sync Functions ──────────────────────────────────────

export async function createNewProject() {
  isCalculating.set(true);
  try {
    const res = await fetch(API_URL, { method: 'POST' });
    if (res.ok) {
      const data = await res.json();
      projectId.set(data.id);
      return data.id;
    }
  } catch (error) {
    console.error('Failed to create project', error);
  } finally {
    isCalculating.set(false);
  }
}

export async function loadProject(id: string) {
  isCalculating.set(true);
  try {
    const res = await fetch(`${API_URL}/${id}`);
    if (res.ok) {
      const data = await res.json();
      projectId.set(data.project.id);
      
      const loadedAlts = data.project.alternatives?.length > 0 ? data.project.alternatives : DEFAULT_ALTERNATIVES.map(a => ({...a}));
      const loadedCrits = data.project.criteria?.length > 0 ? data.project.criteria : DEFAULT_CRITERIA.map(c => ({...c}));
      const loadedDMs = data.project.decisionMakers?.length > 0 ? data.project.decisionMakers : DEFAULT_DECISION_MAKERS.map(d => ({...d}));
      
      alternatives.set(loadedAlts);
      criteria.set(loadedCrits);
      decisionMakers.set(loadedDMs);
      competitors.set(data.project.competitors?.length > 0 ? data.project.competitors : []);
      costData.set(JSON.parse(data.project.costData || JSON.stringify(DEFAULT_COST_DATA)));
      demandData.set(JSON.parse(data.project.demandData || JSON.stringify(DEFAULT_DEMAND_DATA)));
      optimizationWeights.set(JSON.parse(data.project.optimizationWeights || JSON.stringify(DEFAULT_OPT_WEIGHTS)));

      const na = loadedAlts.length;
      const nc = loadedCrits.length;
      
      const loadedScores: Record<string, number[][]> = {};
      const loadedOverrides: Record<string, boolean[][]> = {};
      const loadedWeights: Record<string, number[]> = {};

      for (const dm of loadedDMs) {
        loadedScores[dm.id] = new Array(na).fill(null).map(() => new Array(nc).fill(5));
        loadedOverrides[dm.id] = new Array(na).fill(null).map(() => new Array(nc).fill(false));
        loadedWeights[dm.id] = new Array(nc).fill(0);
      }

      for (const s of data.project.scores) {
        const altIdx = loadedAlts.findIndex((a: any) => a.id === s.altId);
        const critIdx = loadedCrits.findIndex((c: any) => c.id === s.critId);
        if (altIdx >= 0 && critIdx >= 0 && loadedScores[s.dmId]) loadedScores[s.dmId][altIdx][critIdx] = s.value;
      }

      for (const s of data.project.scoreOverrides) {
        const altIdx = loadedAlts.findIndex((a: any) => a.id === s.altId);
        const critIdx = loadedCrits.findIndex((c: any) => c.id === s.critId);
        if (altIdx >= 0 && critIdx >= 0 && loadedOverrides[s.dmId]) loadedOverrides[s.dmId][altIdx][critIdx] = s.isOverridden;
      }

      for (const w of data.project.weights) {
        const critIdx = loadedCrits.findIndex((c: any) => c.id === w.critId);
        if (critIdx >= 0 && loadedWeights[w.dmId]) loadedWeights[w.dmId][critIdx] = w.value;
      }

      scores.set(loadedScores);
      scoreOverrides.set(loadedOverrides);
      weights.set(loadedWeights);

      pricingModel.set(data.result.pricingModel);
      tierDemand.set(data.result.tierDemand);
      derivedScores.set(data.result.derivedScores);
      activeScores.set(data.result.activeScores);
      gdssResult.set(data.result.gdssResult);
      sweepResult.set(data.result.sweepResult);
      return true;
    }
    return false;
  } catch (error) {
    console.error('Failed to load project', error);
    return false;
  } finally {
    isCalculating.set(false);
  }
}

export async function syncWithServer(options = { navigateToResults: true, silent: false }) {
  const id = get(projectId);
  if (!id) {
    console.error('[syncWithServer] No projectId set, cannot sync');
    if (!options.silent) alert('Tidak ada Project ID. Silakan refresh halaman.');
    return;
  }

  if (!options.silent) isCalculating.set(true);
  try {
    const state = {
      alternatives: get(alternatives),
      criteria: get(criteria),
      decisionMakers: get(decisionMakers),
      weights: get(weights),
      scores: get(scores),
      scoreOverrides: get(scoreOverrides),
      costData: get(costData),
      demandData: get(demandData),
      optimizationWeights: get(optimizationWeights),
      competitors: get(competitors),
    };

    console.log('[syncWithServer] Sending to backend...', { projectId: id, silent: options.silent });

    const res = await fetch(`${API_URL}/calculate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ projectId: id, state })
    });
    
    if (res.ok) {
      const data = await res.json();
      const result = data.result;

      pricingModel.set(result.pricingModel);
      tierDemand.set(result.tierDemand);
      derivedScores.set(result.derivedScores);
      activeScores.set(result.activeScores);
      gdssResult.set(result.gdssResult);
      sweepResult.set(result.sweepResult);

      if (options.navigateToResults) {
        activeStep.set(3);
      }
    } else {
      const errData = await res.json().catch(() => ({}));
      console.error('[syncWithServer] Server error:', res.status, errData);
      if (!options.silent) alert(`Gagal menghitung: ${errData.error || res.statusText}`);
    }
  } catch (error) {
    console.error('[syncWithServer] Network error:', error);
    if (!options.silent) alert('Gagal terhubung ke server backend. Pastikan backend berjalan di port 3001.');
  } finally {
    if (!options.silent) isCalculating.set(false);
  }
}

let syncTimeout: any;
export function autoSync() {
  if (syncTimeout) clearTimeout(syncTimeout);
  syncTimeout = setTimeout(() => {
    syncWithServer({ navigateToResults: false, silent: true });
  }, 600);
}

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
  // Can be adjusted to redirect to a new project instead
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
  
  pricingModel.set(null);
  tierDemand.set(null);
  derivedScores.set(null);
  activeScores.set({});
  gdssResult.set(null);
  sweepResult.set(null);
}

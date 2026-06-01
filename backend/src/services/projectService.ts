import {
  computeBreakeven,
  computeTierFloors,
  computeTierCeilings,
  adjustBoundariesToMarket,
  buildTierBoundaries
} from '../lib/pricing';
import { computeMarketStats } from '../lib/market';
import { computeTierDemand } from '../lib/demand';
import { autoDeriveAllScores } from '../lib/derivation';
import { computeTOPSIS } from '../lib/topsis';
import { computeBorda } from '../lib/borda';
import { sweepOptimalPrice } from '../lib/optimizer';

export function calculateProjectResult(project: any) {
  const costData = project.costData ? JSON.parse(project.costData) : {};
  const demandData = project.demandData ? JSON.parse(project.demandData) : {};
  const optWeights = project.optimizationWeights ? JSON.parse(project.optimizationWeights) : {};

  const unitCost = costData.unitCost || 0;
  const fixedCostMonthly = costData.fixedCostMonthly || 0;
  const minVolumeEst = costData.minVolumeEst || 0;
  const targetMargins = costData.targetMargins || [];

  const tierNames = project.alternatives.map((a: any) => a.name);

  // 1. Pricing Model
  const breakeven = computeBreakeven(unitCost, fixedCostMonthly, minVolumeEst);
  const costFloors = computeTierFloors(unitCost, targetMargins);
  const marketStats = computeMarketStats(project.competitors || []);
  const costCeilings = computeTierCeilings(costFloors);

  let floors = costFloors;
  let ceilings = costCeilings;
  let warnings: string[] = [];

  if (project.competitors && project.competitors.length > 0) {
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

  while (floors.length < tierNames.length) floors.push(floors[floors.length - 1] ?? 0 * 1.5);
  while (ceilings.length < tierNames.length) ceilings.push(ceilings[ceilings.length - 1] ?? 0 * 1.8);
  floors = floors.slice(0, tierNames.length);
  ceilings = ceilings.slice(0, tierNames.length);

  const tiers = buildTierBoundaries(tierNames, unitCost, breakeven, floors, ceilings);
  const pricingModel = { breakeven, tiers, marketStats, warnings };

  // 2. Tier Demand
  const tierDemand = computeTierDemand(pricingModel.tiers, demandData, unitCost, fixedCostMonthly);

  // 3. Auto Derived Scores
  let derivedScores = null;
  if (pricingModel.tiers.length > 0) {
    derivedScores = autoDeriveAllScores(
      pricingModel.tiers,
      unitCost,
      fixedCostMonthly,
      pricingModel.breakeven,
      pricingModel.marketStats.mean,
      demandData
    );
  }

  // 4. GDSS Result (TOPSIS + Borda)
  const na = project.alternatives.length;
  const nc = project.criteria.length;
  
  const scoresObj: Record<string, number[][]> = {};
  const overridesObj: Record<string, boolean[][]> = {};
  const weightsObj: Record<string, number[]> = {};

  for (const dm of project.decisionMakers) {
    scoresObj[dm.id] = new Array(na).fill(null).map(() => new Array(nc).fill(5));
    overridesObj[dm.id] = new Array(na).fill(null).map(() => new Array(nc).fill(false));
    weightsObj[dm.id] = new Array(nc).fill(0);
  }

  // Pre-fill derived
  if (derivedScores && derivedScores.length > 0) {
    for (const dm of project.decisionMakers) {
      for (let i = 0; i < na; i++) {
        for (let j = 0; j < nc && j < derivedScores.length; j++) {
           const ds = derivedScores[j].derivedScores[i];
           if (ds !== undefined) {
             scoresObj[dm.id][i][j] = Math.round(ds);
           }
        }
      }
    }
  }

  // Apply overrides
  if (project.scoreOverrides) {
    for (const s of project.scoreOverrides) {
      const altIdx = project.alternatives.findIndex((a: any) => a.id === s.altId);
      const critIdx = project.criteria.findIndex((c: any) => c.id === s.critId);
      if (altIdx >= 0 && critIdx >= 0 && overridesObj[s.dmId]) {
        overridesObj[s.dmId][altIdx][critIdx] = s.isOverridden;
      }
    }
  }

  // Apply manual scores
  if (project.scores) {
    for (const s of project.scores) {
      const altIdx = project.alternatives.findIndex((a: any) => a.id === s.altId);
      const critIdx = project.criteria.findIndex((c: any) => c.id === s.critId);
      if (altIdx >= 0 && critIdx >= 0 && scoresObj[s.dmId]) {
        scoresObj[s.dmId][altIdx][critIdx] = s.value;
      }
    }
  }

  if (project.weights) {
    for (const w of project.weights) {
      const critIdx = project.criteria.findIndex((c: any) => c.id === w.critId);
      if (critIdx >= 0 && weightsObj[w.dmId]) {
        weightsObj[w.dmId][critIdx] = w.value;
      }
    }
  }

  const criteriaTypes = project.criteria.map((c: any) => c.type);

  let topsisResults = [];
  let bordaResult = null;
  
  if (na > 0 && nc > 0 && project.decisionMakers.length > 0) {
    topsisResults = project.decisionMakers.map((dm: any) => {
      return computeTOPSIS(dm.id, dm.name, scoresObj[dm.id], weightsObj[dm.id], criteriaTypes);
    });
    bordaResult = topsisResults.length > 0 ? computeBorda(topsisResults) : null;
  }
  
  const gdssResult = bordaResult ? { topsisResults, bordaResult } : null;

  // 5. Sweep Result
  let sweepResult = null;
  if (gdssResult && gdssResult.bordaResult && pricingModel.tiers.length > 0) {
    const winnerIdx = gdssResult.bordaResult.finalRankings.indexOf(1);
    if (winnerIdx >= 0 && winnerIdx < pricingModel.tiers.length) {
      const winner = pricingModel.tiers[winnerIdx];
      if (winner && winner.floor > 0 && winner.ceiling > 0) {
        sweepResult = sweepOptimalPrice(
          winner.floor,
          winner.ceiling,
          1000,
          unitCost,
          fixedCostMonthly,
          demandData,
          optWeights,
          winner.tierName
        );
      }
    }
  }

  return {
    pricingModel,
    tierDemand,
    derivedScores,
    activeScores: scoresObj,
    scoreOverrides: overridesObj,
    weights: weightsObj,
    gdssResult,
    sweepResult
  };
}

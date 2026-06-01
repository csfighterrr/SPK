<script lang="ts">
  import {
    activeStep,
    gdssResult,
    sweepResult,
    pricingModel,
    demandData,
    costData,
    optimizationWeights,
    alternatives,
    autoSync
  } from '../lib/store';
  import { formatRp } from '../lib/currency';
  import { estimateVolume, computeRevenue, computeGrossProfit } from '../lib/demand';
  import type { SensitivityRow } from '../lib/types';
  import OptimizerChart from './OptimizerChart.svelte';
  import SensitivityTable from './SensitivityTable.svelte';
  import RecommendationCard from './RecommendationCard.svelte';

  function goBackToResults() {
    activeStep.set(3);
  }

  function setGoal(goal: 'maximize_profit' | 'maximize_revenue' | 'custom') {
    optimizationWeights.update((ow) => {
      if (goal === 'maximize_profit') return { ...ow, goal, profitWeight: 1, revenueWeight: 0 };
      if (goal === 'maximize_revenue') return { ...ow, goal, profitWeight: 0, revenueWeight: 1 };
      return { ...ow, goal };
    });
    autoSync();
  }

  function updateProfitWeight(e: Event) {
    const val = parseFloat((e.target as HTMLInputElement).value);
    if (!isNaN(val) && val >= 0 && val <= 1) {
      optimizationWeights.update((ow) => ({ ...ow, profitWeight: val, revenueWeight: 1 - val }));
      autoSync();
    }
  }

  function updateRevenueWeight(e: Event) {
    const val = parseFloat((e.target as HTMLInputElement).value);
    if (!isNaN(val) && val >= 0 && val <= 1) {
      optimizationWeights.update((ow) => ({ ...ow, revenueWeight: val, profitWeight: 1 - val }));
      autoSync();
    }
  }

  // "What-if" price
  let whatIfPrice = 0;
  $: {
    if (whatIfPrice === 0 && $sweepResult) {
      whatIfPrice = $sweepResult.optimal.price;
    }
  }

  $: whatIfResult = (() => {
    if (!$gdssResult || !$sweepResult || whatIfPrice <= 0) return null;
    const dd = $demandData;
    const cd = $costData;
    const vol = estimateVolume(dd.referencePrice, dd.referenceVolume, dd.elasticity, whatIfPrice);
    const rev = computeRevenue(whatIfPrice, vol);
    const gp = computeGrossProfit(whatIfPrice, vol, cd.unitCost, cd.fixedCostMonthly);
    return { price: whatIfPrice, volume: vol, revenue: rev, grossProfit: gp };
  })();

  $: sensitivity = (() => {
    if (!$sweepResult) return [] as SensitivityRow[];
    const dd = $demandData;
    const cd = $costData;
    const opt = $sweepResult.optimal.price;
    const pcts = [-0.10, -0.05, 0, 0.05, 0.10];
    return pcts.map((pct) => {
      const p = Math.round(opt * (1 + pct));
      const vol = estimateVolume(dd.referencePrice, dd.referenceVolume, dd.elasticity, p);
      const rev = computeRevenue(p, vol);
      const gp = computeGrossProfit(p, vol, cd.unitCost, cd.fixedCostMonthly);
      return { pctChange: pct * 100, price: p, volume: vol, revenue: rev, grossProfit: gp };
    });
  })();

  $: nearBoundary = (() => {
    if (!$sweepResult) return false;
    const opt = $sweepResult.optimal.price;
    const floor = $sweepResult.floor;
    const ceiling = $sweepResult.ceiling;
    const range = ceiling - floor;
    if (range <= 0) return false;
    return Math.abs(opt - floor) / range < 0.05 || Math.abs(opt - ceiling) / range < 0.05;
  })();

  $: winnerAltIdx = $gdssResult?.bordaResult.finalRankings.indexOf(1) ?? -1;
  $: winnerAlt = winnerAltIdx >= 0 ? $alternatives[winnerAltIdx] : null;
  $: winnerTier = $pricingModel?.tiers[winnerAltIdx] ?? null;
</script>

<div class="space-y-6">
  <div class="flex items-center justify-between">
    <h2 class="text-xl font-semibold text-gray-800">Step 5: Price Point Optimizer</h2>
    <button
      onclick={goBackToResults}
      class="px-4 py-2 text-sm border border-gray-300 rounded-md text-gray-600 hover:bg-gray-100"
    >
      ← Back to Results
    </button>
  </div>

  {#if !$sweepResult}
    <div class="p-6 bg-yellow-50 border border-yellow-200 rounded-lg text-yellow-800 text-center">
      <p>No sweep result available. Complete the TOPSIS/Borda step first.</p>
    </div>
  {:else}
    <!-- Optimization Controls -->
    <div class="bg-white rounded-lg shadow border border-gray-200 p-6 space-y-4">
      <h3 class="text-lg font-semibold text-gray-700">
        Optimizing within: <span class="text-green-700">{winnerAlt?.name ?? $sweepResult.winningTierName}</span>
        <span class="text-sm text-gray-400 ml-2">
          ({formatRp($sweepResult.floor)} – {formatRp($sweepResult.ceiling)})
        </span>
      </h3>

      <div>
        <label class="text-sm font-medium text-gray-600 block mb-2">Optimization Goal</label>
        <div class="flex flex-wrap gap-3">
          {#each [
            { val: 'maximize_profit' as const, label: 'Maximize Gross Profit' },
            { val: 'maximize_revenue' as const, label: 'Maximize Revenue' },
            { val: 'custom' as const, label: 'Custom Weights' }
          ] as opt}
            <button
              onclick={() => setGoal(opt.val)}
              class="px-4 py-2 text-sm rounded-md border transition-colors
                {$optimizationWeights.goal === opt.val
                  ? 'bg-blue-600 text-white border-blue-600'
                  : 'border-gray-300 text-gray-600 hover:bg-gray-50'}"
            >
              {opt.label}
            </button>
          {/each}
        </div>
      </div>

      {#if $optimizationWeights.goal === 'custom'}
        <div class="flex gap-6">
          <div class="flex-1">
            <label class="text-sm text-gray-600 block">
              Profit Weight: {($optimizationWeights.profitWeight * 100).toFixed(0)}%
            </label>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={$optimizationWeights.profitWeight}
              oninput={updateProfitWeight}
              class="w-full"
            />
          </div>
          <div class="flex-1">
            <label class="text-sm text-gray-600 block">
              Revenue Weight: {($optimizationWeights.revenueWeight * 100).toFixed(0)}%
            </label>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={$optimizationWeights.revenueWeight}
              oninput={updateRevenueWeight}
              class="w-full"
            />
          </div>
        </div>
        <p class="text-xs text-gray-400">
          Sum: {(($optimizationWeights.profitWeight + $optimizationWeights.revenueWeight) * 100).toFixed(0)}%
          {#if Math.abs($optimizationWeights.profitWeight + $optimizationWeights.revenueWeight - 1) > 0.01}
            <span class="text-red-500">(should sum to 100%)</span>
          {/if}
        </p>
      {/if}
    </div>

    <!-- Recommendation Card -->
    <RecommendationCard
      price={$sweepResult.optimal.price}
      volume={$sweepResult.optimal.volume}
      revenue={$sweepResult.optimal.revenue}
      grossProfit={$sweepResult.optimal.grossProfit}
      unitCost={$costData.unitCost}
      fixedCost={$costData.fixedCostMonthly}
    />

    <!-- Border Warning -->
    {#if nearBoundary}
      <div class="p-3 bg-yellow-50 border border-yellow-200 rounded-md text-yellow-800 text-sm">
        <strong>Warning:</strong> Optimal price is within 5% of a tier boundary. A small cost increase could shift the optimal tier.
      </div>
    {/if}

    <!-- Chart -->
    <div class="bg-white rounded-lg shadow border border-gray-200 p-4">
      <h4 class="font-semibold text-gray-700 mb-2">Profit & Revenue Curves</h4>
      <OptimizerChart sweepResult={$sweepResult} />
    </div>

    <!-- Sensitivity Table -->
    <div class="bg-white rounded-lg shadow border border-gray-200 p-6">
      <h4 class="font-semibold text-gray-700 mb-2">Price Sensitivity (±5%, ±10%)</h4>
      <SensitivityTable rows={sensitivity} unitCost={$costData.unitCost} />
    </div>

    <!-- What-If -->
    <div class="bg-white rounded-lg shadow border border-gray-200 p-6">
      <h4 class="font-semibold text-gray-700 mb-2">What-If Price</h4>
      <div class="flex items-center gap-4">
        <input
          type="number"
          min={$sweepResult.floor}
          max={$sweepResult.ceiling}
          step="1000"
          bind:value={whatIfPrice}
          class="px-3 py-2 border border-gray-300 rounded text-sm w-40"
          placeholder="Enter price"
        />
        {#if whatIfResult}
          <div class="grid grid-cols-3 gap-4 text-sm">
            <div>
              <span class="text-gray-500">Volume:</span>
              <span class="font-mono ml-2">{whatIfResult.volume.toLocaleString('id-ID')} units</span>
            </div>
            <div>
              <span class="text-gray-500">Revenue:</span>
              <span class="font-mono ml-2">{formatRp(whatIfResult.revenue)}</span>
            </div>
            <div>
              <span class="text-gray-500">Profit:</span>
              <span class="font-mono ml-2 {whatIfResult.grossProfit >= 0 ? 'text-green-700' : 'text-red-700'}">
                {formatRp(whatIfResult.grossProfit)}
              </span>
            </div>
          </div>
        {/if}
      </div>
    </div>
  {/if}
</div>

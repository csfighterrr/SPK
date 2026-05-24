<script lang="ts">
  import {
    gdssResult,
    alternatives,
    criteria,
    decisionMakers,
    weights,
    activeStep,
    overrideCount
  } from '../lib/store';
  import { exportAsJSON, exportAsCSV, downloadFile } from '../lib/export';
  import TOPSISStepView from './TOPSISStepView.svelte';
  import BordaTable from './BordaTable.svelte';
  import BarChartCC from './BarChartCC.svelte';
  import RadarWeights from './RadarWeights.svelte';
  import StackedBordaChart from './StackedBordaChart.svelte';
  import FinalRankingChart from './FinalRankingChart.svelte';

  $: result = $gdssResult;
  $: alts = $alternatives;
  $: crits = $criteria;
  $: dms = $decisionMakers;
  $: wts = $weights;

  $: altNames = alts.map((a) => a.name);
  $: dmNames = dms.map((d) => d.name);
  $: critNames = crits.map((c) => c.name);

  // Chart data: CC scores per alternative, grouped by DM
  $: ccDatasets = dms.map((dm, k) => ({
    label: dm.name,
    data: result?.topsisResults[k]?.closenessCoefficients ?? []
  }));

  // Chart data: Radar weight profiles
  $: radarDatasets = dms.map((dm, k) => ({
    label: dm.name,
    data: wts[dm.id] ?? []
  }));

  // Chart data: Stacked Borda points
  $: stackedDatasets = dms.map((dm, k) => ({
    label: dm.name,
    data: result?.bordaResult.bordaScores[k] ?? []
  }));

  // Find top-ranked alternative
  $: topRankIdx = result?.bordaResult.finalRankings.indexOf(1) ?? -1;
  $: topAlt = topRankIdx >= 0 ? alts[topRankIdx] : null;

  // Sensitivity check: do DM rankings differ significantly?
  $: rankDisagreement = (() => {
    if (!result || dms.length < 2) return false;
    const rankings = result.topsisResults.map((r) => r.rankings);
    // Compare first DM's ranking with others
    for (let k = 1; k < rankings.length; k++) {
      for (let i = 0; i < rankings[0].length; i++) {
        if (rankings[0][i] !== rankings[k][i]) return true;
      }
    }
    return false;
  })();

  function goBackToInput() {
    activeStep.set(2);
  }

  function goToOptimizer() {
    activeStep.set(4);
  }

  function handleExportJSON() {
    if (!result) return;
    const content = exportAsJSON(result);
    downloadFile(content, 'gdss-topsis-borda-results.json', 'application/json');
  }

  function handleExportCSV() {
    if (!result) return;
    const content = exportAsCSV(result, altNames, dmNames);
    downloadFile(content, 'gdss-topsis-borda-results.csv', 'text/csv');
  }
</script>

<div class="space-y-6">
  <div class="flex items-center justify-between">
    <h2 class="text-xl font-semibold text-gray-800">Step 4: TOPSIS & Borda Results</h2>
    <div class="flex gap-2 flex-wrap">
      <button
        onclick={goBackToInput}
        class="px-4 py-2 text-sm border border-gray-300 rounded-md text-gray-600 hover:bg-gray-100"
      >
        ← Back to Input
      </button>
      {#if result}
        <button
          onclick={handleExportJSON}
          class="px-4 py-2 text-sm bg-gray-700 text-white rounded-md hover:bg-gray-800"
        >
          Export JSON
        </button>
        <button
          onclick={handleExportCSV}
          class="px-4 py-2 text-sm bg-gray-700 text-white rounded-md hover:bg-gray-800"
        >
          Export CSV
        </button>
        <button
          onclick={goToOptimizer}
          class="px-4 py-2 text-sm bg-green-600 text-white rounded-md font-medium hover:bg-green-700"
        >
          Next: Price Optimizer →
        </button>
      {/if}
    </div>
  </div>

  {#if !result}
    <div class="p-6 bg-yellow-50 border border-yellow-200 rounded-lg text-yellow-800 text-center">
      <p class="font-semibold">No results to display.</p>
      <p class="text-sm mt-1">Please configure alternatives, criteria, and scores, then run the calculation.</p>
    </div>
  {:else}
    <!-- Final Recommendation -->
    <div class="bg-gradient-to-r from-green-50 to-blue-50 border border-green-200 rounded-lg p-6">
      <h3 class="text-lg font-bold text-green-800">
        Group Recommendation: {topAlt?.name ?? '—'}
      </h3>
      <p class="text-sm text-green-700 mt-1">
        {topAlt?.description ?? ''}
      </p>
      <div class="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
        {#each alts as alt, i}
          <div class="p-2 rounded border
            {result.bordaResult.finalRankings[i] === 1
              ? 'bg-green-100 border-green-300'
              : 'bg-white border-gray-200'}">
            <span class="font-semibold">{alt.name}</span>
            <span class="text-gray-500 ml-1">— Borda: {result.bordaResult.totalBorda[i]}</span>
            <span class="text-xs text-gray-400 ml-1">(Rank #{result.bordaResult.finalRankings[i]})</span>
            {#if result.bordaResult.ties[i]}
              <span class="ml-1 text-yellow-500 text-xs">⚠</span>
            {/if}
          </div>
        {/each}
      </div>
    </div>

    <!-- Sensitivity Note -->
    {#if rankDisagreement}
      <div class="p-4 bg-yellow-50 border border-yellow-200 rounded-lg text-yellow-800 text-sm">
        <strong>Note:</strong> Individual rankings differ across decision-makers.
        The final Borda ranking represents a compromise. Review the charts below to understand
        where priorities diverge.
      </div>
    {/if}

    <!-- Single DM Warning -->
    {#if dms.length === 1}
      <div class="p-3 bg-yellow-50 border border-yellow-200 rounded-md text-yellow-800 text-sm">
        <strong>Note:</strong> Only one decision-maker configured.
        Borda Count degenerates to the TOPSIS ranking.
      </div>
    {/if}

    <!-- Charts Grid -->
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <!-- Chart 1: CC per DM -->
      <div class="bg-white rounded-lg shadow border border-gray-200 p-4">
        <h4 class="font-semibold text-gray-700 mb-2">TOPSIS CC Scores per Decision-Maker</h4>
        <BarChartCC
          labels={altNames}
          datasets={ccDatasets}
          title=""
        />
      </div>

      <!-- Chart 2: Radar weight profiles -->
      <div class="bg-white rounded-lg shadow border border-gray-200 p-4">
        <h4 class="font-semibold text-gray-700 mb-2">Criterion Weight Profiles</h4>
        <RadarWeights
          labels={critNames}
          datasets={radarDatasets}
          title=""
        />
      </div>

      <!-- Chart 3: Stacked Borda -->
      <div class="bg-white rounded-lg shadow border border-gray-200 p-4">
        <h4 class="font-semibold text-gray-700 mb-2">Borda Points Breakdown by DM</h4>
        <StackedBordaChart
          labels={altNames}
          datasets={stackedDatasets}
          title=""
        />
      </div>

      <!-- Chart 4: Final ranking -->
      <div class="bg-white rounded-lg shadow border border-gray-200 p-4">
        <h4 class="font-semibold text-gray-700 mb-2">Final Group Ranking — Borda Scores</h4>
        <FinalRankingChart
          labels={altNames}
          values={result.bordaResult.totalBorda}
          title=""
        />
      </div>
    </div>

    <!-- Per-DM TOPSIS Steps -->
    <div class="bg-white rounded-lg shadow border border-gray-200 p-6">
      <h3 class="text-lg font-semibold text-gray-800 mb-4">
        Individual TOPSIS Results — Detailed Steps
      </h3>
      <div class="space-y-3">
        {#each result.topsisResults as topsis}
          <TOPSISStepView result={topsis} criteria={crits} />
        {/each}
      </div>
    </div>

    <!-- Borda Aggregation Table -->
    <div class="bg-white rounded-lg shadow border border-gray-200 p-6">
      <h3 class="text-lg font-semibold text-gray-800 mb-4">
        Borda Count Group Aggregation
      </h3>
      <BordaTable
        bordaResult={result.bordaResult}
        topsisResults={result.topsisResults}
        alternativeNames={altNames}
        dmNames={dmNames}
      />

      {#if result.bordaResult.ties.some((t) => t)}
        <p class="mt-2 text-xs text-yellow-600">
          ⚠ Ties detected in total Borda scores. Final ranking resolved using mean
          TOPSIS closeness coefficient as tie-breaker.
        </p>
      {/if}
    </div>
  {/if}
</div>

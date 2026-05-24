<script lang="ts">
  import {
    decisionMakers,
    criteria,
    alternatives,
    weights,
    scores,
    activeStep,
    gdssResult
  } from '../lib/store';
  import { validateWeights, normalizeWeights, validateScores } from '../lib/validation';
  import DMTabPanel from './DMTabPanel.svelte';

  let activeTabIndex = 0;
  $: dms = $decisionMakers;
  $: activeDM = dms[activeTabIndex];

  function goToResults() {
    activeStep.set(3);
  }

  function goBackToSetup() {
    activeStep.set(1);
  }

  // Check if any DM has invalid weights
  $: invalidDMs = (() => {
    const result: string[] = [];
    for (const dm of dms) {
      const w = $weights[dm.id] ?? [];
      if (w.length > 0 && !validateWeights(w).valid) {
        result.push(dm.id);
      }
    }
    return result;
  })();

  $: scoreErrors = (() => {
    const result: string[] = [];
    for (const dm of dms) {
      const s = $scores[dm.id] ?? [];
      const err = validateScores(s);
      if (err) {
        result.push(`${dm.name}: ${err}`);
      }
    }
    return result;
  })();

  // Single DM warning
  $: singleDM = dms.length === 1;
</script>

<div class="space-y-6">
  <div class="flex items-center justify-between">
    <h2 class="text-xl font-semibold text-gray-800">Step 3: Weights & Scores</h2>
    <button
      onclick={goBackToSetup}
      class="px-4 py-2 text-sm border border-gray-300 rounded-md text-gray-600 hover:bg-gray-100"
    >
      ← Back to Setup
    </button>
  </div>

  {#if singleDM}
    <div class="p-3 bg-yellow-50 border border-yellow-200 rounded-md text-yellow-800 text-sm">
      <strong>Note:</strong> Only one decision-maker is configured.
      Borda Count will degenerate to the TOPSIS ranking.
    </div>
  {/if}

  <!-- Tab bar -->
  <div class="flex flex-wrap border-b border-gray-200">
    {#each dms as dm, i}
      <button
        onclick={() => (activeTabIndex = i)}
        class="px-4 py-2.5 text-sm font-medium border-b-2 transition-colors
          {i === activeTabIndex
            ? 'border-blue-600 text-blue-600'
            : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}"
      >
        {dm.name}
        {#if invalidDMs.includes(dm.id)}
          <span class="ml-1 text-red-500">⚠</span>
        {/if}
      </button>
    {/each}
  </div>

  {#if activeDM}
    <DMTabPanel {activeDM} />
  {/if}

  <!-- Warnings -->
  {#if invalidDMs.length > 0 || scoreErrors.length > 0}
    <div class="space-y-2">
      {#each invalidDMs as dmId}
        {@const dm = dms.find(d => d.id === dmId)}
        {@const v = validateWeights($weights[dmId] ?? [])}
        <div class="p-3 bg-red-50 border border-red-200 rounded-md text-red-700 text-sm">
          <strong>{dm?.name ?? dmId}:</strong> {v.message}
        </div>
      {/each}
      {#each scoreErrors as err}
        <div class="p-3 bg-red-50 border border-red-200 rounded-md text-red-700 text-sm">
          {err}
        </div>
      {/each}
    </div>
  {/if}

  <!-- Navigation -->
  <div class="flex justify-between">
    <div></div>
    <button
      onclick={goToResults}
      disabled={invalidDMs.length > 0 || scoreErrors.length > 0}
      class="px-6 py-2.5 bg-green-600 text-white rounded-md font-medium hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
    >
      Calculate Results →
    </button>
  </div>
</div>

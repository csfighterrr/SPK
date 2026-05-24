<script lang="ts">
  import type { DecisionMaker } from '../lib/types';
  import { criteria, alternatives, weights, scores, derivedScores } from '../lib/store';
  import { validateWeights, normalizeWeights } from '../lib/validation';
  import WeightInput from './WeightInput.svelte';
  import ScoreMatrix from './ScoreMatrix.svelte';
  import { computeTOPSIS } from '../lib/topsis';

  export let activeDM: DecisionMaker;

  $: crits = $criteria;
  $: alts = $alternatives;
  $: dmWeights = $weights[activeDM.id] ?? [];
  $: dmScores = $scores[activeDM.id] ?? [];
  $: weightValidation = (() => {
    const w = $weights[activeDM.id] ?? [];
    return validateWeights(w);
  })();

  // Live TOPSIS preview
  $: preview = (() => {
    const w = $weights[activeDM.id] ?? [];
    const s = $scores[activeDM.id] ?? [];
    if (w.length === 0 || s.length === 0) return null;
    if (!weightValidation.valid) return null;
    const criteriaTypes = crits.map((c) => c.type);
    try {
      return computeTOPSIS(activeDM.id, activeDM.name, s, w, criteriaTypes);
    } catch {
      return null;
    }
  })();

  function autoNormalize() {
    const w = $weights[activeDM.id] ?? [];
    const normalized = normalizeWeights(w);
    weights.update((wts) => ({
      ...wts,
      [activeDM.id]: normalized
    }));
  }
</script>

<div class="bg-white rounded-lg shadow border border-gray-200 p-6 space-y-6">
  <h3 class="text-lg font-semibold text-gray-700">
    {activeDM.name} {#if activeDM.role}({activeDM.role}){/if}
  </h3>

  <!-- Weights Section -->
  <div>
    <div class="flex items-center justify-between mb-3">
      <h4 class="font-medium text-gray-700">Criterion Weights</h4>
      <button
        onclick={autoNormalize}
        class="px-3 py-1 text-xs bg-gray-100 border border-gray-300 rounded-md text-gray-600 hover:bg-gray-200"
      >
        Auto-Normalize
      </button>
    </div>

    <div class="space-y-2">
      {#each crits as crit, j}
        <WeightInput
          criterion={crit}
          index={j}
          value={dmWeights[j] ?? 0}
          dmId={activeDM.id}
        />
      {/each}
    </div>

    <div class="mt-3 flex items-center gap-3">
      <div class="text-sm font-mono
        {weightValidation.valid ? 'text-green-600' : 'text-red-600'}">
        Sum: {weightValidation.sum.toFixed(4)}
      </div>
      {#if !weightValidation.valid}
        <span class="text-sm text-red-500">Must equal 1.0000</span>
      {:else}
        <span class="text-sm text-green-500">Valid</span>
      {/if}
    </div>
  </div>

  <!-- Score Matrix -->
  <div>
    <h4 class="font-medium text-gray-700 mb-3">Score Matrix (1–10 scale)</h4>
    <ScoreMatrix
      dmId={activeDM.id}
      {crits}
      {alts}
      derived={$derivedScores}
    />

    <!-- Live TOPSIS Preview -->
    {#if preview}
      <div class="mt-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
        <h5 class="font-semibold text-blue-800 mb-2">
          Live TOPSIS Preview — Closeness Coefficients
        </h5>
        <div class="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {#each preview.closenessCoefficients as cc, i}
            <div class="p-2 bg-white rounded border border-blue-100 text-center">
              <div class="text-xs text-gray-500">{alts[i]?.name ?? `A${i + 1}`}</div>
              <div class="text-lg font-bold text-blue-700">{cc.toFixed(4)}</div>
              <div class="text-xs text-gray-400">Rank: #{preview.rankings[i]}</div>
            </div>
          {/each}
        </div>
      </div>
    {/if}
  </div>
</div>

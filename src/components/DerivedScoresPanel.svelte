<script lang="ts">
  import { derivedScores, scores, scoreOverrides } from '../lib/store';
  import { fmt4 } from '../lib/debug';

  $: ds = $derivedScores;
  $: dmIds = Object.keys($scores);

  function countOverridesForDMCriterion(dmId: string, critIdx: number): boolean {
    const ov = $scoreOverrides[dmId] ?? [];
    return ov.some((row) => row[critIdx]);
  }
</script>

<div class="bg-white rounded-lg shadow border border-gray-200 p-6 space-y-6">
  <h3 class="text-lg font-semibold text-gray-700">Auto-Derived TOPSIS Criterion Scores</h3>

  {#if !ds || ds.length === 0}
    <p class="text-sm text-gray-400 italic">
      Complete cost, competitor, and demand inputs to auto-derive scores.
    </p>
  {:else}
    <div class="table-scroll">
      <table class="min-w-full border-collapse border border-gray-200 text-sm">
        <thead>
          <tr class="bg-gray-100">
            <th class="border px-3 py-2">Criterion</th>
            <th class="border px-3 py-2">Type</th>
            <th class="border px-3 py-2">Alt</th>
            <th class="border px-3 py-2 text-right">Raw Value</th>
            <th class="border px-3 py-2 text-right font-semibold">Derived Score (1–10)</th>
            <th class="border px-3 py-2 text-center">Manual Override</th>
          </tr>
        </thead>
        <tbody>
          {#each ds as d, j}
            {#each d.rawValues as raw, i}
              <tr class="{i === 0 ? 'border-t-2 border-gray-300' : ''}">
                {#if i === 0}
                  <td class="border px-3 py-2 font-medium align-middle" rowspan={d.rawValues.length}>
                    {d.criterionName}
                  </td>
                  <td class="border px-3 py-2 align-middle" rowspan={d.rawValues.length}>
                    <span class="text-xs px-1.5 py-0.5 rounded font-semibold
                      {d.criterionType === 'benefit'
                        ? 'bg-green-100 text-green-700'
                        : 'bg-red-100 text-red-700'}">
                      {d.criterionType}
                    </span>
                  </td>
                {/if}
                <td class="border px-3 py-2 text-xs">A{i + 1}</td>
                <td class="border px-3 py-2 text-right font-mono text-xs">{fmt4(raw)}</td>
                <td class="border px-3 py-2 text-right font-mono font-semibold
                  {d.derivedScores[i] >= 7 ? 'text-green-700' : d.derivedScores[i] <= 3 ? 'text-red-700' : ''}">
                  {fmt4(d.derivedScores[i])}
                </td>
                <td class="border px-3 py-2 text-center">
                  {#if dmIds.some((did) => {
                    const ov = $scoreOverrides[did] ?? [];
                    return ov[i]?.[j] ?? false;
                  })}
                    <span class="text-amber-600 text-xs">Overridden by DM(s)</span>
                  {:else}
                    <span class="text-xs text-gray-400">Auto-filling scores</span>
                  {/if}
                </td>
              </tr>
            {/each}
          {/each}
        </tbody>
      </table>
    </div>

    <p class="text-xs text-gray-500">
      These scores are pre-filled into the Score Matrix. Decision-makers can override in Step 3.
      Overridden cells are highlighted in amber.
    </p>
  {/if}
</div>

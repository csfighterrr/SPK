<script lang="ts">
  import type { BordaResult } from '../lib/types';
  import type { TOPSISResult } from '../lib/types';

  export let bordaResult: BordaResult;
  export let topsisResults: TOPSISResult[];
  export let alternativeNames: string[];
  export let dmNames: string[];
</script>

<div class="table-scroll">
  <table class="min-w-full border-collapse border border-gray-200 text-sm">
    <thead>
      <tr class="bg-gray-100">
        <th class="border px-3 py-2 text-left">Alternative</th>
        {#each dmNames as name, k}
          <th class="border px-3 py-2 text-center">{name}<br /><span class="text-xs text-gray-500">Rank (pts)</span></th>
        {/each}
        <th class="border px-3 py-2 text-center bg-blue-50">Total Borda</th>
        <th class="border px-3 py-2 text-center bg-blue-50">Mean CC</th>
        <th class="border px-3 py-2 text-center bg-green-50">Final Rank</th>
      </tr>
    </thead>
    <tbody>
      {#each alternativeNames as name, i}
        <tr class="hover:bg-gray-50 {bordaResult.finalRankings[i] === 1 ? 'bg-green-50' : ''}">
          <td class="border px-3 py-2 font-medium">
            {name}
            {#if bordaResult.ties[i]}
              <span class="ml-1 text-yellow-500 text-xs" title="Tied — resolved by mean CC">⚠ tie</span>
            {/if}
          </td>
          {#each dmNames as _, k}
            <td class="border px-3 py-2 text-center">
              #{topsisResults[k].rankings[i]}
              <span class="text-xs text-gray-400 ml-1">({bordaResult.bordaScores[k]?.[i] ?? 0})</span>
            </td>
          {/each}
          <td class="border px-3 py-2 text-center font-bold font-mono">{bordaResult.totalBorda[i]}</td>
          <td class="border px-3 py-2 text-center font-mono text-xs">{bordaResult.meanCC[i].toFixed(4)}</td>
          <td class="border px-3 py-2 text-center font-bold
            {bordaResult.finalRankings[i] === 1 ? 'text-green-700 text-lg' : ''}">
            #{bordaResult.finalRankings[i]}
          </td>
        </tr>
      {/each}
    </tbody>
  </table>
</div>

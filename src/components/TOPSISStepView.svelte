<script lang="ts">
  import type { TOPSISResult } from '../lib/types';
  import type { Criterion } from '../lib/types';
  import { fmt4 } from '../lib/debug';

  export let result: TOPSISResult;
  export let criteria: Criterion[];

  let expanded = false;

  function toggle() {
    expanded = !expanded;
  }
</script>

<div class="border border-gray-200 rounded-lg overflow-hidden">
  <button
    onclick={toggle}
    class="w-full flex items-center justify-between px-4 py-3 bg-gray-50 hover:bg-gray-100 text-left"
  >
    <div>
      <span class="font-semibold text-gray-700">{result.dmName}</span>
      <span class="text-sm text-gray-500 ml-2">
        Ranked: {result.rankings.map(r => `#${r}`).join(', ')}
      </span>
    </div>
    <span class="text-gray-400 text-sm">{expanded ? '▲ Collapse' : '▼ View Steps'}</span>
  </button>

  {#if expanded}
    <div class="p-4 space-y-4 text-sm">
      <!-- Step 1: Decision Matrix -->
      <div>
        <h5 class="font-semibold text-gray-600 mb-1">Step 1: Decision Matrix X</h5>
        <div class="table-scroll">
          <table class="min-w-full border-collapse border border-gray-200 text-xs">
            <thead>
              <tr class="bg-gray-100">
                <th class="border px-2 py-1">Alt</th>
                {#each criteria as c}<th class="border px-2 py-1">{c.name}</th>{/each}
              </tr>
            </thead>
            <tbody>
              {#each result.decisionMatrix as row, i}
                <tr>
                  <td class="border px-2 py-1 font-medium">A{i + 1}</td>
                  {#each row as val}
                    <td class="border px-2 py-1 text-center">{val}</td>
                  {/each}
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
      </div>

      <!-- Step 2: Normalized Matrix -->
      <div>
        <h5 class="font-semibold text-gray-600 mb-1">Step 2: Normalized Matrix R</h5>
        <div class="table-scroll">
          <table class="min-w-full border-collapse border border-gray-200 text-xs">
            <thead>
              <tr class="bg-gray-100">
                <th class="border px-2 py-1">Alt</th>
                {#each criteria as c}<th class="border px-2 py-1">{c.name}</th>{/each}
              </tr>
            </thead>
            <tbody>
              {#each result.normalizedMatrix as row, i}
                <tr>
                  <td class="border px-2 py-1 font-medium">A{i + 1}</td>
                  {#each row as val}
                    <td class="border px-2 py-1 text-center">{fmt4(val)}</td>
                  {/each}
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
      </div>

      <!-- Step 3: Weighted Matrix -->
      <div>
        <h5 class="font-semibold text-gray-600 mb-1">Step 3: Weighted Matrix V</h5>
        <div class="table-scroll">
          <table class="min-w-full border-collapse border border-gray-200 text-xs">
            <thead>
              <tr class="bg-gray-100">
                <th class="border px-2 py-1">Alt</th>
                {#each criteria as c}<th class="border px-2 py-1">{c.name}</th>{/each}
              </tr>
            </thead>
            <tbody>
              {#each result.weightedMatrix as row, i}
                <tr>
                  <td class="border px-2 py-1 font-medium">A{i + 1}</td>
                  {#each row as val}
                    <td class="border px-2 py-1 text-center">{fmt4(val)}</td>
                  {/each}
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
      </div>

      <!-- Step 4: Ideal Solutions -->
      <div>
        <h5 class="font-semibold text-gray-600 mb-1">Step 4: Ideal Solutions</h5>
        <div class="table-scroll">
          <table class="min-w-full border-collapse border border-gray-200 text-xs">
            <thead>
              <tr class="bg-gray-100">
                <th class="border px-2 py-1"></th>
                {#each criteria as c}<th class="border px-2 py-1">{c.name}</th>{/each}
              </tr>
            </thead>
            <tbody>
              <tr class="bg-green-50">
                <td class="border px-2 py-1 font-medium text-green-700">A+ (ideal)</td>
                {#each result.idealPositive as val}
                  <td class="border px-2 py-1 text-center">{fmt4(val)}</td>
                {/each}
              </tr>
              <tr class="bg-red-50">
                <td class="border px-2 py-1 font-medium text-red-700">A- (anti-ideal)</td>
                {#each result.idealNegative as val}
                  <td class="border px-2 py-1 text-center">{fmt4(val)}</td>
                {/each}
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Step 5: Distances -->
      <div>
        <h5 class="font-semibold text-gray-600 mb-1">Step 5: Euclidean Distances</h5>
        <div class="table-scroll">
          <table class="min-w-full border-collapse border border-gray-200 text-xs">
            <thead>
              <tr class="bg-gray-100">
                <th class="border px-2 py-1">Alt</th>
                <th class="border px-2 py-1">D+</th>
                <th class="border px-2 py-1">D-</th>
              </tr>
            </thead>
            <tbody>
              {#each result.distancesPositive as _, i}
                <tr>
                  <td class="border px-2 py-1 font-medium">A{i + 1}</td>
                  <td class="border px-2 py-1 text-center">{fmt4(result.distancesPositive[i])}</td>
                  <td class="border px-2 py-1 text-center">{fmt4(result.distancesNegative[i])}</td>
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
      </div>

      <!-- Step 6 & 7: CC and Rankings -->
      <div>
        <h5 class="font-semibold text-gray-600 mb-1">Step 6 & 7: CC Scores and Ranking</h5>
        <div class="table-scroll">
          <table class="min-w-full border-collapse border border-gray-200 text-xs">
            <thead>
              <tr class="bg-gray-100">
                <th class="border px-2 py-1">Alt</th>
                <th class="border px-2 py-1">CC = D-/(D+ + D-)</th>
                <th class="border px-2 py-1">Rank</th>
              </tr>
            </thead>
            <tbody>
              {#each result.closenessCoefficients as cc, i}
                <tr>
                  <td class="border px-2 py-1 font-medium">A{i + 1}</td>
                  <td class="border px-2 py-1 text-center font-mono">{fmt4(cc)}</td>
                  <td class="border px-2 py-1 text-center font-bold
                    {result.rankings[i] === 1 ? 'text-green-700 bg-green-50' : ''}">
                    #{result.rankings[i]}
                  </td>
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  {/if}
</div>

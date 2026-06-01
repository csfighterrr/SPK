<script lang="ts">
  import { competitors, autoSync } from '../lib/store';
  import type { CompetitorEntry } from '../lib/types';
  import { formatRp } from '../lib/currency';
  import CompetitorChart from './CompetitorChart.svelte';

  let newName = '';
  let newPrice = 100000;
  let newQuality = 5;

  function addCompetitor() {
    if (!newName.trim()) return;
    competitors.update((list) => [
      ...list,
      { name: newName.trim(), price: newPrice, qualityEst: newQuality }
    ]);
    newName = '';
    newPrice = 100000;
    newQuality = 5;
    autoSync();
  }

  function removeCompetitor(index: number) {
    competitors.update((list) => list.filter((_, i) => i !== index));
    autoSync();
  }

  function updatePrice(index: number, val: number) {
    competitors.update((list) =>
      list.map((c, i) => (i === index ? { ...c, price: val } : c))
    );
    autoSync();
  }

  function updateQuality(index: number, val: number) {
    competitors.update((list) =>
      list.map((c, i) =>
        i === index ? { ...c, qualityEst: Math.max(1, Math.min(10, val)) } : c
      )
    );
    autoSync();
  }

  function updateName(index: number, name: string) {
    competitors.update((list) =>
      list.map((c, i) => (i === index ? { ...c, name } : c))
    );
    autoSync();
  }
</script>

<div class="bg-white rounded-lg shadow border border-gray-200 p-6 space-y-6">
  <h3 class="text-lg font-semibold text-gray-700">Competitor Benchmarking</h3>

  <!-- Add Form -->
  <div class="flex flex-wrap gap-2 items-end">
    <div>
      <label class="block text-xs text-gray-500 mb-1">Name</label>
      <input
        type="text"
        bind:value={newName}
        placeholder="Competitor name"
        class="px-2 py-1.5 border border-gray-300 rounded text-sm w-32"
      />
    </div>
    <div>
      <label class="block text-xs text-gray-500 mb-1">Price (Rp)</label>
      <input
        type="number"
        min="0"
        step="1000"
        bind:value={newPrice}
        class="px-2 py-1.5 border border-gray-300 rounded text-sm w-28"
      />
    </div>
    <div>
      <label class="block text-xs text-gray-500 mb-1">Quality (1-10)</label>
      <input
        type="number"
        min="1"
        max="10"
        bind:value={newQuality}
        class="px-2 py-1.5 border border-gray-300 rounded text-sm w-20"
      />
    </div>
    <button
      onclick={addCompetitor}
      class="px-3 py-1.5 text-sm bg-blue-600 text-white rounded-md hover:bg-blue-700"
    >
      Add
    </button>
  </div>

  <!-- Competitor List -->
  {#if $competitors.length > 0}
    <div class="table-scroll">
      <table class="min-w-full border-collapse border border-gray-200 text-sm">
        <thead>
          <tr class="bg-gray-50">
            <th class="border px-3 py-2">Name</th>
            <th class="border px-3 py-2">Price</th>
            <th class="border px-3 py-2">Quality</th>
            <th class="border px-3 py-2"></th>
          </tr>
        </thead>
        <tbody>
          {#each $competitors as comp, i}
            <tr>
              <td class="border px-3 py-1">
                <input
                  type="text"
                  value={comp.name}
                  oninput={(e) => updateName(i, e.currentTarget.value)}
                  class="w-full px-1 py-0.5 border-0 text-sm focus:ring-1 focus:ring-blue-300"
                />
              </td>
              <td class="border px-3 py-1">
                <input
                  type="number"
                  min="0"
                  step="1000"
                  value={comp.price}
                  oninput={(e) => updatePrice(i, parseInt(e.currentTarget.value))}
                  class="w-24 px-1 py-0.5 border border-gray-200 rounded text-sm text-right"
                />
              </td>
              <td class="border px-3 py-1">
                <input
                  type="number"
                  min="1"
                  max="10"
                  value={comp.qualityEst}
                  oninput={(e) => updateQuality(i, parseInt(e.currentTarget.value))}
                  class="w-16 px-1 py-0.5 border border-gray-200 rounded text-sm text-center"
                />
              </td>
              <td class="border px-3 py-1">
                <button
                  onclick={() => removeCompetitor(i)}
                  class="text-red-500 hover:text-red-700 text-xs"
                >&times;</button>
              </td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>

    <!-- Market Stats -->
    <CompetitorChart />
  {:else}
    <p class="text-sm text-gray-400 italic">
      No competitors entered yet. Add competitors for market benchmarking.
    </p>
  {/if}
</div>

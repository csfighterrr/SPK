<script lang="ts">
  import { demandData, pricingModel, costData, autoSync } from '../lib/store';
  import { formatRp } from '../lib/currency';
  import { computeTierDemand } from '../lib/demand';
  import DemandChart from './DemandChart.svelte';

  let elasticity = -1.5;
  let refPrice = 120000;
  let refVolume = 600;

  $: {
    elasticity = $demandData.elasticity;
    refPrice = $demandData.referencePrice;
    refVolume = $demandData.referenceVolume;
  }

  function updateElasticity(e: Event) {
    const val = parseFloat((e.target as HTMLInputElement).value);
    if (!isNaN(val)) {
      demandData.update((dd) => ({ ...dd, elasticity: val }));
      autoSync();
    }
  }

  function updateRefPrice(e: Event) {
    const val = parseInt((e.target as HTMLInputElement).value);
    if (!isNaN(val) && val > 0) {
      demandData.update((dd) => ({ ...dd, referencePrice: val }));
      autoSync();
    }
  }

  function updateRefVolume(e: Event) {
    const val = parseInt((e.target as HTMLInputElement).value);
    if (!isNaN(val) && val >= 0) {
      demandData.update((dd) => ({ ...dd, referenceVolume: val }));
      autoSync();
    }
  }

  $: tiers = $pricingModel?.tiers ?? [];
  $: tierDemands = computeTierDemand(tiers, $demandData, $costData.unitCost, $costData.fixedCostMonthly);

  $: defaultElasticity = elasticity === -1.5;
</script>

<div class="bg-white rounded-lg shadow border border-gray-200 p-6 space-y-6">
  <h3 class="text-lg font-semibold text-gray-700">Demand Estimation</h3>

  <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
    <div>
      <label class="block text-sm font-medium text-gray-600 mb-1">
        Price Elasticity (PED)
        <span class="text-xs text-gray-400" title="PED < -1 = elastic, PED > -1 = inelastic">ⓘ</span>
      </label>
      <input
        type="number"
        step="0.1"
        value={elasticity}
        oninput={updateElasticity}
        class="w-full px-3 py-2 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-blue-500"
      />
      <p class="text-xs text-gray-400 mt-1">
        {elasticity < -1 ? 'Elastic market' : 'Inelastic market'}
        {#if defaultElasticity}
          <span class="text-amber-500 ml-1">(default)</span>
        {/if}
      </p>
    </div>
    <div>
      <label class="block text-sm font-medium text-gray-600 mb-1">Reference Price (Rp)</label>
      <input
        type="number"
        min="0"
        step="1000"
        value={refPrice}
        oninput={updateRefPrice}
        class="w-full px-3 py-2 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-blue-500"
      />
    </div>
    <div>
      <label class="block text-sm font-medium text-gray-600 mb-1">Ref. Volume (units/mo)</label>
      <input
        type="number"
        min="0"
        value={refVolume}
        oninput={updateRefVolume}
        class="w-full px-3 py-2 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-blue-500"
      />
    </div>
  </div>

  <!-- Demand Estimates Table -->
  {#if tierDemands.length > 0}
    <div class="table-scroll">
      <table class="min-w-full border-collapse border border-gray-200 text-sm">
        <thead>
          <tr class="bg-gray-100">
            <th class="border px-3 py-2">Tier</th>
            <th class="border px-3 py-2 text-right">Price (midpoint)</th>
            <th class="border px-3 py-2 text-right">Est. Volume</th>
            <th class="border px-3 py-2 text-right">Est. Revenue</th>
            <th class="border px-3 py-2 text-right">Est. Gross Profit</th>
          </tr>
        </thead>
        <tbody>
          {#each tierDemands as td}
            <tr>
              <td class="border px-3 py-2 font-medium">{td.tierName}</td>
              <td class="border px-3 py-2 text-right font-mono">{formatRp(td.midpoint)}</td>
              <td class="border px-3 py-2 text-right font-mono">{td.estimatedVolume.toLocaleString('id-ID')}</td>
              <td class="border px-3 py-2 text-right font-mono">{formatRp(td.estimatedRevenue)}</td>
              <td class="border px-3 py-2 text-right font-mono
                {td.estimatedGrossProfit >= 0 ? 'text-green-700' : 'text-red-700'}">
                {formatRp(td.estimatedGrossProfit)}
              </td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>

    <DemandChart {tierDemands} {tiers} />
  {/if}
</div>

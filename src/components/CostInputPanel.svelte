<script lang="ts">
  import { costData, pricingModel, pricingModel as pm, autoSync } from '../lib/store';
  import { formatRp } from '../lib/currency';
  import TierTable from './TierTable.svelte';

  let unitCost = 80000;
  let fixedCost = 25000000;
  let minVolume = 500;
  let margins: number[] = [0.20, 0.35, 0.55];

  $: {
    unitCost = $costData.unitCost;
    fixedCost = $costData.fixedCostMonthly;
    minVolume = $costData.minVolumeEst;
    margins = [...$costData.targetMargins];
  }

  function updateUnitCost(e: Event) {
    const val = parseFloat((e.target as HTMLInputElement).value);
    if (!isNaN(val) && val >= 0) {
      costData.update((cd) => ({ ...cd, unitCost: val }));
      autoSync();
    }
  }

  function updateFixedCost(e: Event) {
    const val = parseFloat((e.target as HTMLInputElement).value);
    if (!isNaN(val) && val >= 0) {
      costData.update((cd) => ({ ...cd, fixedCostMonthly: val }));
      autoSync();
    }
  }

  function updateMinVolume(e: Event) {
    const val = parseInt((e.target as HTMLInputElement).value);
    if (!isNaN(val) && val >= 1) {
      costData.update((cd) => ({ ...cd, minVolumeEst: val }));
      autoSync();
    }
  }

  function updateMargin(index: number, pctStr: string) {
    const pct = parseFloat(pctStr) / 100;
    if (!isNaN(pct) && pct >= 0 && pct < 1) {
      costData.update((cd) => {
        const newMargins = [...cd.targetMargins];
        newMargins[index] = pct;
        return { ...cd, targetMargins: newMargins };
      });
      autoSync();
    }
  }

  $: breakeven = $pricingModel?.breakeven ?? 0;
  $: tiers = $pricingModel?.tiers ?? [];
  $: warnings = $pricingModel?.warnings ?? [];
</script>

<div class="bg-white rounded-lg shadow border border-gray-200 p-6 space-y-6">
  <h3 class="text-lg font-semibold text-gray-700">Cost Input Panel</h3>

  <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
    <div>
      <label class="block text-sm font-medium text-gray-600 mb-1">
        Unit Variable Cost (Rp)
      </label>
      <input
        type="number"
        min="0"
        step="1000"
        value={unitCost}
        oninput={updateUnitCost}
        class="w-full px-3 py-2 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-blue-500"
      />
    </div>
    <div>
      <label class="block text-sm font-medium text-gray-600 mb-1">
        Fixed Costs / Month (Rp)
      </label>
      <input
        type="number"
        min="0"
        step="100000"
        value={fixedCost}
        oninput={updateFixedCost}
        class="w-full px-3 py-2 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-blue-500"
      />
    </div>
    <div>
      <label class="block text-sm font-medium text-gray-600 mb-1">
        Min Volume Est. (units)
      </label>
      <input
        type="number"
        min="1"
        value={minVolume}
        oninput={updateMinVolume}
        class="w-full px-3 py-2 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-blue-500"
      />
    </div>
  </div>

  <!-- Breakeven -->
  <div class="p-3 bg-gray-50 rounded-md">
    <span class="text-sm font-medium text-gray-700">Breakeven Price:</span>
    <span class="text-sm font-bold text-gray-900 ml-2">
      {formatRp(breakeven)}
    </span>
    <span class="text-xs text-gray-400 ml-2">
      = {formatRp(unitCost)} + {formatRp(fixedCost)} / {minVolume}
    </span>
  </div>

  <!-- Target Margins per Tier -->
  <div>
    <h4 class="font-medium text-gray-700 mb-2">Target Gross Margins per Tier</h4>
    <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
      {#each tiers as tier, i}
        <div class="flex items-center gap-2">
          <span class="text-sm text-gray-600 w-28">{tier.tierName}</span>
          <input
            type="number"
            min="0"
            max="99"
            value={((margins[i] ?? 0) * 100).toFixed(0)}
            oninput={(e) => updateMargin(i, e.currentTarget.value)}
            class="w-16 px-2 py-1.5 border border-gray-300 rounded text-sm text-center"
          />
          <span class="text-sm text-gray-500">%</span>
        </div>
      {/each}
    </div>
  </div>

  <!-- Warnings -->
  {#each warnings as w}
    <div class="p-2 bg-yellow-50 border border-yellow-200 rounded text-yellow-700 text-sm">
      {w}
    </div>
  {/each}

  <!-- Tier Table -->
  {#if tiers.length > 0}
    <TierTable {tiers} unitCost={$costData.unitCost} />
  {/if}
</div>

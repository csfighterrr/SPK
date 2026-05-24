<script lang="ts">
  import type { SensitivityRow } from '../lib/types';
  import { formatRp } from '../lib/currency';

  export let rows: SensitivityRow[] = [];
  export let unitCost: number = 0;

  function formatPercent(v: number): string {
    return (v >= 0 ? '+' : '') + v.toFixed(1) + '%';
  }

  function marginPercent(price: number): string {
    if (unitCost <= 0) return '0.0%';
    const margin = ((price - unitCost) / price) * 100;
    return margin.toFixed(1) + '%';
  }
</script>

<div class="overflow-x-auto">
  <table class="w-full text-sm border-collapse">
    <thead>
      <tr class="bg-gray-100 border-b border-gray-300">
        <th class="px-3 py-2 text-left font-semibold text-gray-700">Price Change</th>
        <th class="px-3 py-2 text-right font-semibold text-gray-700">Price</th>
        <th class="px-3 py-2 text-right font-semibold text-gray-700">Margin %</th>
        <th class="px-3 py-2 text-right font-semibold text-gray-700">Est. Volume</th>
        <th class="px-3 py-2 text-right font-semibold text-gray-700">Revenue</th>
        <th class="px-3 py-2 text-right font-semibold text-gray-700">Gross Profit</th>
      </tr>
    </thead>
    <tbody>
      {#each rows as row, idx}
        <tr
          class="border-b border-gray-200 {row.pctChange === 0 ? 'bg-blue-50 font-semibold' : idx % 2 === 0 ? 'bg-white' : 'bg-gray-50'}"
        >
          <td class="px-3 py-2 text-left text-gray-700">
            {formatPercent(row.pctChange)}
          </td>
          <td class="px-3 py-2 text-right text-gray-700">
            {formatRp(row.price)}
          </td>
          <td class="px-3 py-2 text-right text-gray-700">
            {marginPercent(row.price)}
          </td>
          <td class="px-3 py-2 text-right text-gray-700">
            {row.volume.toLocaleString('id-ID')} units
          </td>
          <td class="px-3 py-2 text-right text-gray-700">
            {formatRp(row.revenue)}
          </td>
          <td class="px-3 py-2 text-right {row.grossProfit >= 0 ? 'text-green-700 font-semibold' : 'text-red-700 font-semibold'}">
            {formatRp(row.grossProfit)}
          </td>
        </tr>
      {/each}
    </tbody>
  </table>
</div>

<div class="mt-3 text-xs text-gray-500">
  <p>Baseline (0%) highlighted in blue. Negative gross profit shown in red.</p>
</div>

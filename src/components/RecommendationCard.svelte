<script lang="ts">
  import { formatRp } from '../lib/currency';

  export let price: number = 0;
  export let volume: number = 0;
  export let revenue: number = 0;
  export let grossProfit: number = 0;
  export let unitCost: number = 0;
  export let fixedCost: number = 0;

  function marginPercent(p: number): string {
    if (p <= 0) return '0.0%';
    const margin = ((p - unitCost) / p) * 100;
    return margin.toFixed(1) + '%';
  }

  function profitMargin(p: number): string {
    if (revenue <= 0) return '0.0%';
    const margin = (grossProfit / revenue) * 100;
    return margin.toFixed(1) + '%';
  }
</script>

<div class="bg-gradient-to-r from-green-50 to-emerald-50 border-2 border-green-300 rounded-lg p-6 space-y-4">
  <h3 class="text-lg font-bold text-green-800">Recommended Price Point</h3>

  <div class="grid grid-cols-2 gap-4 md:grid-cols-4">
    <!-- Price -->
    <div class="flex flex-col">
      <span class="text-xs font-semibold text-green-600 uppercase tracking-wide">Recommended Price</span>
      <span class="text-2xl font-bold text-gray-800">{formatRp(price)}</span>
      <span class="text-xs text-gray-500 mt-1">Unit margin: {marginPercent(price)}</span>
    </div>

    <!-- Volume -->
    <div class="flex flex-col">
      <span class="text-xs font-semibold text-green-600 uppercase tracking-wide">Est. Monthly Volume</span>
      <span class="text-2xl font-bold text-gray-800">{volume.toLocaleString('id-ID')}</span>
      <span class="text-xs text-gray-500 mt-1">units/month</span>
    </div>

    <!-- Revenue -->
    <div class="flex flex-col">
      <span class="text-xs font-semibold text-green-600 uppercase tracking-wide">Estimated Revenue</span>
      <span class="text-2xl font-bold text-blue-700">{formatRp(revenue)}</span>
      <span class="text-xs text-gray-500 mt-1">/month</span>
    </div>

    <!-- Gross Profit -->
    <div class="flex flex-col">
      <span class="text-xs font-semibold text-green-600 uppercase tracking-wide">Gross Profit</span>
      <span class="text-2xl font-bold {grossProfit >= 0 ? 'text-green-700' : 'text-red-700'}">
        {formatRp(grossProfit)}
      </span>
      <span class="text-xs text-gray-500 mt-1">
        {profitMargin(price)} margin
      </span>
    </div>
  </div>

  <div class="pt-4 border-t border-green-200">
    <p class="text-sm text-gray-600">
      <strong>Summary:</strong> At {formatRp(price)} per unit, you can sell ~{volume.toLocaleString('id-ID')} units monthly, yielding {formatRp(grossProfit)} gross profit
      {fixedCost > 0 ? `(after ${formatRp(fixedCost)} fixed costs)` : ''}.
    </p>
  </div>
</div>

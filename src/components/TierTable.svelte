<script lang="ts">
  import type { TierBoundary } from '../lib/types';
  import { formatRp } from '../lib/currency';

  export let tiers: TierBoundary[] = [];
  export let unitCost: number = 0;
</script>

<div class="table-scroll mt-4">
  <table class="min-w-full border-collapse border border-gray-200 text-sm">
    <thead>
      <tr class="bg-gray-100">
        <th class="border px-3 py-2 text-left">Tier</th>
        <th class="border px-3 py-2 text-right">Floor Price</th>
        <th class="border px-3 py-2 text-right">Ceiling Price</th>
        <th class="border px-3 py-2 text-right">Midpoint</th>
        <th class="border px-3 py-2 text-right">Implied Margin</th>
        <th class="border px-3 py-2 text-center">Status</th>
      </tr>
    </thead>
    <tbody>
      {#each tiers as tier}
        <tr class="{tier.isLossMaking ? 'bg-red-50' : ''}">
          <td class="border px-3 py-2 font-medium">{tier.tierName}</td>
          <td class="border px-3 py-2 text-right font-mono">{formatRp(tier.floor)}</td>
          <td class="border px-3 py-2 text-right font-mono">{formatRp(tier.ceiling)}</td>
          <td class="border px-3 py-2 text-right font-mono">{formatRp(tier.midpoint)}</td>
          <td class="border px-3 py-2 text-right font-mono">{(tier.impliedMargin * 100).toFixed(1)}%</td>
          <td class="border px-3 py-2 text-center">
            {#if tier.isLossMaking}
              <span class="text-red-600 font-semibold text-xs">LOSS-MAKING</span>
            {:else}
              <span class="text-green-600 text-xs">Viable</span>
            {/if}
          </td>
        </tr>
      {/each}
    </tbody>
  </table>
</div>

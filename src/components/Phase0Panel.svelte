<script lang="ts">
  import {
    activeStep,
    phase0Tab,
    pricingModel,
    costData,
    demandData,
    derivedScores,
    competitors
  } from '../lib/store';
  import CostInputPanel from './CostInputPanel.svelte';
  import CompetitorPanel from './CompetitorPanel.svelte';
  import DemandPanel from './DemandPanel.svelte';
  import DerivedScoresPanel from './DerivedScoresPanel.svelte';

  const subTabs = ['Cost & Margins', 'Competitors', 'Demand', 'Derived Scores'];

  function goToSetup() {
    activeStep.set(1);
  }

  $: lossMaking = $pricingModel?.tiers.filter((t: any) => t.isLossMaking).length ?? 0;
  $: fewerCompetitors = ($competitors?.length ?? 0) < 3;
  $: usingDefaultElasticity = $demandData.elasticity === -1.5;
  $: hasOverrides = ($derivedScores?.length ?? 0) > 0;
</script>

<div class="space-y-6">
  <div class="flex items-center justify-between">
    <h2 class="text-xl font-semibold text-gray-800">Step 1: Data-Driven Pricing Model</h2>
    <button
      onclick={goToSetup}
      class="px-4 py-2 text-sm bg-blue-600 text-white rounded-md font-medium hover:bg-blue-700"
    >
      Next: Setup →
    </button>
  </div>

  <!-- Status Warnings -->
  <div class="space-y-2">
    {#if lossMaking > 0}
      <div class="p-3 bg-red-50 border border-red-200 rounded-md text-red-700 text-sm">
        <strong>Warning:</strong> {lossMaking} tier(s) are loss-making at current costs. Review your cost inputs.
      </div>
    {/if}
    {#if usingDefaultElasticity}
      <div class="p-3 bg-amber-50 border border-amber-200 rounded-md text-amber-800 text-sm">
        <strong>Note:</strong> Using default elasticity estimate (-1.5). Adjust in the Demand tab for better accuracy.
      </div>
    {/if}
    {#if fewerCompetitors}
      <div class="p-3 bg-amber-50 border border-amber-200 rounded-md text-amber-800 text-sm">
        <strong>Warning:</strong> Fewer than 3 competitors entered. Benchmarking may be unreliable.
      </div>
    {/if}
  </div>

  <!-- Sub-tab Navigation -->
  <div class="flex flex-wrap border-b border-gray-200">
    {#each subTabs as tab, i}
      <button
        onclick={() => phase0Tab.set(i)}
        class="px-4 py-2.5 text-sm font-medium border-b-2 transition-colors
          {i === $phase0Tab
            ? 'border-blue-600 text-blue-600'
            : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}"
      >
        {tab}
      </button>
    {/each}
  </div>

  <!-- Tab Content -->
  <div>
    {#if $phase0Tab === 0}
      <CostInputPanel />
    {:else if $phase0Tab === 1}
      <CompetitorPanel />
    {:else if $phase0Tab === 2}
      <DemandPanel />
    {:else if $phase0Tab === 3}
      <DerivedScoresPanel />
    {/if}
  </div>

  <!-- Bottom Nav -->
  <div class="flex justify-end">
    <button
      onclick={goToSetup}
      class="px-6 py-2.5 bg-blue-600 text-white rounded-md font-medium hover:bg-blue-700"
    >
      Next: Setup →
    </button>
  </div>
</div>

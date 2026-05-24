<script lang="ts">
  import { activeStep, configError } from '../lib/store';

  const steps = ['Pricing Model', 'Setup', 'Weights & Scores', 'TOPSIS Results', 'Price Optimizer'];

  function goToStep(index: number) {
    if (index >= 0 && index <= 4) {
      activeStep.set(index);
    }
  }
</script>

<div class="bg-white rounded-lg shadow border border-gray-200 p-1">
  <nav class="flex flex-wrap" aria-label="Progress">
    {#each steps as step, i}
      <button
        onclick={() => goToStep(i)}
        class="flex-1 min-w-[100px] flex items-center justify-center py-2 px-2 text-xs sm:text-sm font-medium rounded-md transition-colors
          {$activeStep === i
            ? 'bg-blue-600 text-white shadow-sm'
            : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'}"
      >
        <span class="hidden sm:inline mr-1.5 w-5 h-5 flex items-center justify-center rounded-full text-xs border
          {$activeStep === i
            ? 'border-blue-400 bg-blue-500 text-white'
            : 'border-gray-300 text-gray-500'}">
          {i + 1}
        </span>
        {step}
      </button>
    {/each}
  </nav>
</div>

{#if $configError}
  <div class="mt-4 p-3 bg-red-50 border border-red-200 rounded-md text-red-700 text-sm">
    <strong>Configuration Error:</strong> {$configError}
  </div>
{/if}

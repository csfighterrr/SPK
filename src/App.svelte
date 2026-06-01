<script lang="ts">
  import { onMount } from 'svelte';
  import { activeStep, resetToDefaults, projectId, isCalculating, loadProject, createNewProject, syncWithServer } from './lib/store';
  import Stepper from './components/Stepper.svelte';
  import Phase0Panel from './components/Phase0Panel.svelte';
  import SetupPanel from './components/SetupPanel.svelte';
  import InputPanel from './components/InputPanel.svelte';
  import ResultsPanel from './components/ResultsPanel.svelte';
  import Phase4Panel from './components/Phase4Panel.svelte';
  import AssumptionsPanel from './components/AssumptionsPanel.svelte';

  let showAssumptions = false;

  onMount(async () => {
    const params = new URLSearchParams(window.location.search);
    const pid = params.get('projectId');
    let loaded = false;
    if (pid) {
      loaded = await loadProject(pid);
    }
    
    if (!loaded) {
      const newId = await createNewProject();
      if (newId) {
        window.history.replaceState({}, '', `?projectId=${newId}`);
      }
    }
  });
</script>

<div class="min-h-screen bg-gray-50">
  <header class="bg-white border-b border-gray-200 shadow-sm">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
      <div class="flex items-center justify-between">
        <div>
          <h1 class="text-2xl font-bold text-gray-900">
            GDSS — Product Pricing Strategy
          </h1>
          <p class="text-sm text-gray-500 mt-1">
            TOPSIS & Borda Count Group Decision Support System
            {#if $projectId}
              <span class="ml-2 px-2 py-0.5 bg-gray-100 rounded text-xs font-mono">ID: {$projectId.substring(0,8)}...</span>
            {/if}
          </p>
        </div>
        <div class="flex items-center gap-2">

          <button
            onclick={() => (showAssumptions = !showAssumptions)}
            class="px-3 py-1.5 text-sm border border-blue-300 rounded-md text-blue-600 hover:bg-blue-50"
          >
            {showAssumptions ? 'Hide' : 'Show'} Asumsi
          </button>
          <button
            onclick={resetToDefaults}
            class="px-3 py-1.5 text-sm border border-gray-300 rounded-md text-gray-600 hover:bg-gray-100"
          >
            Reset
          </button>
        </div>
      </div>
    </div>
  </header>

  <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
    <Stepper />

    <div class="mt-6 flex gap-6">
      <!-- Main Content -->
      <div class="flex-1 min-w-0">
        {#if $activeStep === 0}
          <Phase0Panel />
        {:else if $activeStep === 1}
          <SetupPanel />
        {:else if $activeStep === 2}
          <InputPanel />
        {:else if $activeStep === 3}
          <ResultsPanel />
        {:else if $activeStep === 4}
          <Phase4Panel />
        {/if}
      </div>

      <!-- Assumptions Sidebar -->
      {#if showAssumptions}
        <div class="hidden lg:block w-72 flex-shrink-0">
          <AssumptionsPanel />
        </div>
      {/if}
    </div>

    {#if showAssumptions}
      <div class="mt-4 lg:hidden">
        <AssumptionsPanel />
      </div>
    {/if}
  </div>
</div>

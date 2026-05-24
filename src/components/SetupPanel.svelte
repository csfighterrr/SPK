<script lang="ts">
  import {
    alternatives,
    criteria,
    decisionMakers,
    scores,
    weights,
    nextAlternativeId,
    nextCriterionId,
    nextDMId,
    activeStep,
    configError
  } from '../lib/store';

  // ─── Alternative management ────────────────────────────────

  function addAlternative() {
    const id = nextAlternativeId();
    alternatives.update((alts) => [
      ...alts,
      { id, name: `Alternative ${id}`, description: '' }
    ]);
    // Add score row for each DM
    scores.update((scrs) => {
      const updated = { ...scrs };
      for (const dmId of Object.keys(updated)) {
        updated[dmId] = [...updated[dmId], new Array(getCurrentCriterionCount()).fill(5)];
      }
      return updated;
    });
  }

  function removeAlternative(index: number) {
    // Don't allow fewer than 2
    let currentAlts = $alternatives;
    if (currentAlts.length <= 2) return;
    alternatives.update((alts) => alts.filter((_, i) => i !== index));
    scores.update((scrs) => {
      const updated = { ...scrs };
      for (const dmId of Object.keys(updated)) {
        updated[dmId] = updated[dmId].filter((_, i) => i !== index);
      }
      return updated;
    });
  }

  function updateAlternativeName(index: number, name: string) {
    alternatives.update((alts) =>
      alts.map((a, i) => (i === index ? { ...a, name } : a))
    );
  }

  function updateAlternativeDesc(index: number, desc: string) {
    alternatives.update((alts) =>
      alts.map((a, i) => (i === index ? { ...a, description: desc } : a))
    );
  }

  // ─── Criterion management ──────────────────────────────────

  function getCurrentCriterionCount(): number {
    let count = 0;
    criteria.subscribe((c) => (count = c.length))();
    return count;
  }

  function addCriterion() {
    const id = nextCriterionId();
    criteria.update((crits) => [
      ...crits,
      { id, name: `Criterion ${id}`, type: 'benefit' }
    ]);
    // Add weight and score column for each DM
    weights.update((wts) => {
      const updated = { ...wts };
      for (const dmId of Object.keys(updated)) {
        updated[dmId] = [...updated[dmId], 0.1];
      }
      return updated;
    });
    scores.update((scrs) => {
      const updated = { ...scrs };
      for (const dmId of Object.keys(updated)) {
        updated[dmId] = updated[dmId].map((row) => [...row, 5]);
      }
      return updated;
    });
  }

  function removeCriterion(index: number) {
    if ($criteria.length <= 1) return;
    criteria.update((crits) => crits.filter((_, i) => i !== index));
    weights.update((wts) => {
      const updated = { ...wts };
      for (const dmId of Object.keys(updated)) {
        updated[dmId] = updated[dmId].filter((_, i) => i !== index);
      }
      return updated;
    });
    scores.update((scrs) => {
      const updated = { ...scrs };
      for (const dmId of Object.keys(updated)) {
        updated[dmId] = updated[dmId].map((row) =>
          row.filter((_, i) => i !== index)
        );
      }
      return updated;
    });
  }

  function updateCriterionName(index: number, name: string) {
    criteria.update((crits) =>
      crits.map((c, i) => (i === index ? { ...c, name } : c))
    );
  }

  function toggleCriterionType(index: number) {
    criteria.update((crits) =>
      crits.map((c, i) =>
        i === index
          ? { ...c, type: c.type === 'benefit' ? 'cost' : 'benefit' }
          : c
      )
    );
  }

  // ─── Decision-maker management ─────────────────────────────

  function addDM() {
    const id = nextDMId();
    const displayName = `Decision Maker ${id}`;
    decisionMakers.update((dms) => [
      ...dms,
      { id, name: displayName, role: '' }
    ]);
    // Initialize equal weights
    const critCount = $criteria.length;
    const equalW = critCount > 0 ? 1.0 / critCount : 0;
    weights.update((wts) => ({
      ...wts,
      [id]: new Array(Math.max(critCount, 1)).fill(equalW)
    }));
    // Initialize mid scores
    const altCount = $alternatives.length;
    scores.update((scrs) => ({
      ...scrs,
      [id]: Array.from({ length: altCount }, () =>
        new Array(Math.max(critCount, 1)).fill(5)
      )
    }));
  }

  function removeDM(index: number) {
    if ($decisionMakers.length <= 1) return;
    decisionMakers.update((dms) => {
      const dm = dms[index];
      // Clean up weights and scores for this DM
      weights.update((wts) => {
        const updated = { ...wts };
        delete updated[dm.id];
        return updated;
      });
      scores.update((scrs) => {
        const updated = { ...scrs };
        delete updated[dm.id];
        return updated;
      });
      return dms.filter((_, i) => i !== index);
    });
  }

  function updateDMName(index: number, name: string) {
    decisionMakers.update((dms) =>
      dms.map((d, i) => (i === index ? { ...d, name } : d))
    );
  }

  function updateDMRole(index: number, role: string) {
    decisionMakers.update((dms) =>
      dms.map((d, i) => (i === index ? { ...d, role } : d))
    );
  }

  // ─── Navigation ────────────────────────────────────────────

  function goToInput() {
    if (!$configError) {
      activeStep.set(2);
    }
  }
</script>

<div class="space-y-6">
  <h2 class="text-xl font-semibold text-gray-800">Step 1: Define Decision Problem</h2>

  <!-- Alternatives Section -->
  <div class="bg-white rounded-lg shadow border border-gray-200">
    <div class="px-4 py-3 border-b border-gray-200 flex items-center justify-between">
      <h3 class="font-semibold text-gray-700">
        Alternatives <span class="text-gray-400 text-sm ml-1">({$alternatives.length})</span>
      </h3>
      <button
        onclick={addAlternative}
        class="px-3 py-1 text-sm bg-blue-600 text-white rounded-md hover:bg-blue-700"
      >
        + Add Alternative
      </button>
    </div>
    <div class="p-4 space-y-3">
      {#each $alternatives as alt, i}
        <div class="flex items-start gap-3">
          <span class="mt-2 text-xs font-mono font-bold text-gray-400 w-8">{alt.id}</span>
          <input
            type="text"
            value={alt.name}
            oninput={(e) => updateAlternativeName(i, e.currentTarget.value)}
            class="flex-1 px-2 py-1.5 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            placeholder="Alternative name"
          />
          <input
            type="text"
            value={alt.description}
            oninput={(e) => updateAlternativeDesc(i, e.currentTarget.value)}
            class="flex-1 px-2 py-1.5 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            placeholder="Description (optional)"
          />
          <button
            onclick={() => removeAlternative(i)}
            disabled={$alternatives.length <= 2}
            class="px-2 py-1 text-sm text-red-600 hover:bg-red-50 rounded disabled:opacity-30 disabled:cursor-not-allowed"
          >
            &times;
          </button>
        </div>
      {/each}
      {#if $alternatives.length <= 2}
        <p class="text-xs text-gray-400">Minimum 2 alternatives required.</p>
      {/if}
    </div>
  </div>

  <!-- Criteria Section -->
  <div class="bg-white rounded-lg shadow border border-gray-200">
    <div class="px-4 py-3 border-b border-gray-200 flex items-center justify-between">
      <h3 class="font-semibold text-gray-700">
        Criteria <span class="text-gray-400 text-sm ml-1">({$criteria.length})</span>
      </h3>
      <button
        onclick={addCriterion}
        class="px-3 py-1 text-sm bg-blue-600 text-white rounded-md hover:bg-blue-700"
      >
        + Add Criterion
      </button>
    </div>
    <div class="p-4 space-y-3">
      {#each $criteria as crit, i}
        <div class="flex items-center gap-3">
          <span class="text-xs font-mono font-bold text-gray-400 w-8">{crit.id}</span>
          <input
            type="text"
            value={crit.name}
            oninput={(e) => updateCriterionName(i, e.currentTarget.value)}
            class="flex-1 px-2 py-1.5 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            placeholder="Criterion name"
          />
          <button
            onclick={() => toggleCriterionType(i)}
            class="px-3 py-1 text-xs font-semibold rounded-full border cursor-pointer transition-colors
              {crit.type === 'benefit'
                ? 'bg-green-50 border-green-300 text-green-700'
                : 'bg-red-50 border-red-300 text-red-700'}"
          >
            {crit.type === 'benefit' ? 'Benefit ↑' : 'Cost ↓'}
          </button>
          <button
            onclick={() => removeCriterion(i)}
            disabled={$criteria.length <= 1}
            class="px-2 py-1 text-sm text-red-600 hover:bg-red-50 rounded disabled:opacity-30 disabled:cursor-not-allowed"
          >
            &times;
          </button>
        </div>
      {/each}
      {#if $criteria.length <= 1}
        <p class="text-xs text-gray-400">Minimum 1 criterion required.</p>
      {/if}
    </div>
  </div>

  <!-- Decision-Makers Section -->
  <div class="bg-white rounded-lg shadow border border-gray-200">
    <div class="px-4 py-3 border-b border-gray-200 flex items-center justify-between">
      <h3 class="font-semibold text-gray-700">
        Decision-Makers <span class="text-gray-400 text-sm ml-1">({$decisionMakers.length})</span>
      </h3>
      <button
        onclick={addDM}
        class="px-3 py-1 text-sm bg-blue-600 text-white rounded-md hover:bg-blue-700"
      >
        + Add Decision-Maker
      </button>
    </div>
    <div class="p-4 space-y-3">
      {#each $decisionMakers as dm, i}
        <div class="flex items-center gap-3">
          <span class="text-xs font-mono font-bold text-gray-400 w-8">{dm.id}</span>
          <input
            type="text"
            value={dm.name}
            oninput={(e) => updateDMName(i, e.currentTarget.value)}
            class="flex-1 px-2 py-1.5 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            placeholder="Decision-maker name"
          />
          <input
            type="text"
            value={dm.role}
            oninput={(e) => updateDMRole(i, e.currentTarget.value)}
            class="w-40 px-2 py-1.5 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            placeholder="Role (optional)"
          />
          <button
            onclick={() => removeDM(i)}
            disabled={$decisionMakers.length <= 1}
            class="px-2 py-1 text-sm text-red-600 hover:bg-red-50 rounded disabled:opacity-30 disabled:cursor-not-allowed"
          >
            &times;
          </button>
        </div>
      {/each}
      {#if $decisionMakers.length <= 1}
        <p class="text-xs text-gray-400">Minimum 1 decision-maker required.</p>
      {/if}
    </div>
  </div>

  <!-- Navigation -->
  <div class="flex justify-end">
    <button
      onclick={goToInput}
      disabled={!!$configError}
      class="px-6 py-2.5 bg-blue-600 text-white rounded-md font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
    >
      Next: Step 3 →
    </button>
  </div>
</div>

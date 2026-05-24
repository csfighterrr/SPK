<script lang="ts">
  import type { Criterion, Alternative, DerivedScore } from '../lib/types';
  import { scores, scoreOverrides } from '../lib/store';
  import { fmt4 } from '../lib/debug';

  export let dmId: string;
  export let crits: Criterion[];
  export let alts: Alternative[];
  export let derived: DerivedScore[] | null = null;

  $: matrix = $scores[dmId] ?? [];
  $: overrides = $scoreOverrides[dmId] ?? [];

  function updateScore(altIdx: number, critIdx: number, val: number) {
    if (isNaN(val) || val < 1) val = 1;
    if (val > 10) val = 10;
    scores.update((scrs) => {
      const updated = (scrs[dmId] ?? []).map((row) => [...row]);
      if (!updated[altIdx]) {
        while (updated.length <= altIdx) {
          updated.push(new Array(crits.length).fill(5));
        }
      }
      updated[altIdx][critIdx] = val;
      return { ...scrs, [dmId]: updated };
    });
  }

  function isOverridden(altIdx: number, critIdx: number): boolean {
    return overrides[altIdx]?.[critIdx] ?? false;
  }

  function toggleOverride(altIdx: number, critIdx: number) {
    scoreOverrides.update((ov) => {
      const dmOverrides = (ov[dmId] ?? []).map((row) => [...(row ?? [])]);
      while (dmOverrides.length <= altIdx) {
        dmOverrides.push(new Array(crits.length).fill(false));
      }
      if (!dmOverrides[altIdx]) dmOverrides[altIdx] = new Array(crits.length).fill(false);
      dmOverrides[altIdx][critIdx] = !dmOverrides[altIdx][critIdx];
      return { ...ov, [dmId]: dmOverrides };
    });
  }

  function getDerivedScore(altIdx: number, critIdx: number): number | null {
    if (!derived || critIdx >= derived.length) return null;
    const ds = derived[critIdx];
    if (!ds || altIdx >= ds.derivedScores.length) return null;
    return ds.derivedScores[altIdx];
  }

  function resetToDerived(altIdx: number, critIdx: number) {
    const ds = getDerivedScore(altIdx, critIdx);
    if (ds !== null) {
      updateScore(altIdx, critIdx, Math.round(ds));
    }
  }
</script>

<div class="table-scroll">
  <table class="w-full border-collapse text-sm">
    <thead>
      <tr class="bg-gray-50">
        <th class="border border-gray-200 px-3 py-2 text-left font-medium text-gray-600">
          Alternative
        </th>
        {#each crits as crit}
          <th class="border border-gray-200 px-3 py-2 text-center font-medium text-gray-600 min-w-[100px]">
            <div>{crit.name}</div>
            <div class="text-xs font-normal text-gray-400">
              {crit.type === 'benefit' ? '(↑ benefit)' : '(↓ cost)'}
            </div>
          </th>
        {/each}
      </tr>
    </thead>
    <tbody>
      {#each alts as alt, i}
        <tr class="hover:bg-gray-50">
          <td class="border border-gray-200 px-3 py-1.5 font-medium text-gray-700">
            {alt.name}
          </td>
          {#each crits as _, j}
            {@const derivedVal = getDerivedScore(i, j)}
            {@const overridden = isOverridden(i, j)}
            <td class="border border-gray-200 px-1 py-1">
              <div class="flex items-center gap-1">
                <input
                  type="number"
                  min="1"
                  max="10"
                  step="1"
                  value={matrix[i]?.[j] ?? 5}
                  oninput={(e) => updateScore(i, j, parseInt(e.currentTarget.value))}
                  class="w-16 px-2 py-1.5 border rounded text-center text-sm
                    focus:ring-2 focus:ring-blue-500 focus:border-blue-500 hover:border-blue-300
                    {overridden ? 'bg-amber-50 border-amber-300' : 'border-gray-200'}"
                />
                <div class="flex flex-col items-center">
                  {#if derivedVal !== null}
                    <span class="text-[10px] text-gray-400 leading-tight">
                      auto:{fmt4(derivedVal)}
                    </span>
                    {#if overridden}
                      <button
                        onclick={() => {
                          toggleOverride(i, j);
                          resetToDerived(i, j);
                        }}
                        class="text-[10px] text-blue-500 hover:text-blue-700"
                      >
                        reset
                      </button>
                    {:else}
                      <button
                        onclick={() => toggleOverride(i, j)}
                        class="text-[10px] text-amber-500 hover:text-amber-700"
                      >
                        lock
                      </button>
                    {/if}
                  {/if}
                </div>
              </div>
            </td>
          {/each}
        </tr>
      {/each}
    </tbody>
  </table>
</div>

{#if derived}
  <p class="mt-2 text-xs text-gray-400">
    auto: derived score from pricing model | lock: freeze cell (amber = manual override) | reset: restore derived value
  </p>
{/if}
